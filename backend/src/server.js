const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const multer = require('multer');
const { initDb, query, run, get } = require('./config/db');
const { authenticateToken, authorizeRoles, JWT_SECRET } = require('./middleware/auth');
const { screenName } = require('./services/screeningEngine');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Setup Multer for memory upload
const upload = multer({ storage: multer.memoryStorage() });

// --- UTILITY LOGGING FUNCTIONS ---
const logActivity = async (userId, actionType, targetResource, details, req) => {
  const ip = req ? (req.headers['x-forwarded-for'] || req.socket.remoteAddress) : 'System';
  await run(`INSERT INTO audit_logs (id, user_id, action_type, target_resource, details, ip_address) 
             VALUES (?, ?, ?, ?, ?, ?)`,
             [crypto.randomUUID(), userId, actionType, targetResource, details, ip]);
};

const createNotification = async (userId, title, message, priority) => {
  await run(`INSERT INTO notifications (id, user_id, title, message, priority) 
             VALUES (?, ?, ?, ?, ?)`,
             [crypto.randomUUID(), userId, title, message, priority]);
};

// --- AUTH ROUTES ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, first_name, last_name, role } = req.body;
    if (!email || !password || !first_name || !last_name || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const existingUser = await get(`SELECT id FROM users WHERE email = ?`, [email]);
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = `usr-${crypto.randomUUID()}`;

    await run(`INSERT INTO users (id, email, password_hash, first_name, last_name, role) 
               VALUES (?, ?, ?, ?, ?, ?)`, 
               [userId, email, passwordHash, first_name, last_name, role]);

    const token = jwt.sign({ id: userId, email, role }, JWT_SECRET, { expiresIn: '8h' });
    await logActivity(userId, 'USER_REGISTER', 'users', `Registered user account with role: ${role}`, req);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: userId, email, first_name, last_name, role }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await get(`SELECT * FROM users WHERE email = ?`, [email]);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
    await logActivity(user.id, 'USER_LOGIN', 'users', `Logged in successfully`, req);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await get(`SELECT id, email, first_name, last_name, role, created_at FROM users WHERE id = ?`, [req.user.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CUSTOMER CRUD ROUTES ---
app.get('/api/customers', authenticateToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const offset = (page - 1) * limit;

    let searchSql = '';
    const params = [];
    if (search) {
      searchSql = `WHERE first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR id_number LIKE ?`;
      const likeStr = `%${search}%`;
      params.push(likeStr, likeStr, likeStr, likeStr);
    }

    const countRes = await get(`SELECT COUNT(*) as count FROM customers ${searchSql}`, params);
    
    // Add sorting/limit params
    params.push(limit, offset);
    const data = await query(`SELECT * FROM customers ${searchSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`, params);

    res.json({
      data,
      pagination: {
        total: countRes.count,
        page,
        limit,
        pages: Math.ceil(countRes.count / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/customers', authenticateToken, async (req, res) => {
  try {
    const { first_name, last_name, country, date_of_birth, id_number, email } = req.body;
    if (!first_name || !last_name) {
      return res.status(400).json({ error: 'First name and Last name are required' });
    }

    const id = `cust-${crypto.randomUUID()}`;
    const full_name = `${first_name} ${last_name}`;

    await run(`INSERT INTO customers (id, first_name, last_name, full_name, country, date_of_birth, id_number, email) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
               [id, first_name, last_name, full_name, country, date_of_birth, id_number, email]);

    await logActivity(req.user.id, 'CUSTOMER_CREATE', 'customers', `Created customer ${full_name}`, req);

    // Auto trigger screening on creation
    const sanctions = await query(`SELECT * FROM sanctions_records`);
    const matches = screenName(full_name, sanctions, 75);

    if (matches.length > 0) {
      const match = matches[0];
      const matchId = `scr-${crypto.randomUUID()}`;
      await run(`INSERT INTO screening_results (id, customer_id, sanctions_record_id, match_score, matching_algorithm) 
                 VALUES (?, ?, ?, ?, ?)`,
                 [matchId, id, match.record.id, match.score, match.algorithms]);

      const caseId = `case-${crypto.randomUUID()}`;
      const risk_level = match.score >= 90 ? 'High' : (match.score >= 80 ? 'Medium' : 'Low');

      await run(`INSERT INTO compliance_cases (id, customer_id, screening_result_id, risk_level) 
                 VALUES (?, ?, ?, ?)`,
                 [caseId, id, matchId, risk_level]);

      // Notify Analysts and Compliance Officers
      const admins = await query(`SELECT id FROM users WHERE role IN ('Admin', 'Analyst', 'Compliance Officer')`);
      for (const adminUser of admins) {
        await createNotification(adminUser.id, 'High Risk Screening Match', `Potential match found for ${full_name} (${match.score}% score). Case ${caseId} created.`, risk_level);
      }
    }

    res.status(201).json({ message: 'Customer created successfully', id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk Import CSV Customers
app.post('/api/customers/import', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No CSV file uploaded' });

    const csvData = req.file.buffer.toString('utf8');
    const lines = csvData.split('\n');
    let imported = 0;

    const sanctions = await query(`SELECT * FROM sanctions_records`);

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const columns = line.split(',');
      if (columns.length < 2) continue;

      const first_name = columns[0]?.trim();
      const last_name = columns[1]?.trim();
      const email = columns[2]?.trim() || '';
      const country = columns[3]?.trim() || '';
      const date_of_birth = columns[4]?.trim() || '';
      const id_number = columns[5]?.trim() || '';

      const id = `cust-${crypto.randomUUID()}`;
      const full_name = `${first_name} ${last_name}`;

      await run(`INSERT INTO customers (id, first_name, last_name, full_name, country, date_of_birth, id_number, email) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                 [id, first_name, last_name, full_name, country, date_of_birth, id_number, email]);

      imported++;

      // Run screen
      const matches = screenName(full_name, sanctions, 75);
      if (matches.length > 0) {
        const match = matches[0];
        const matchId = `scr-${crypto.randomUUID()}`;
        await run(`INSERT INTO screening_results (id, customer_id, sanctions_record_id, match_score, matching_algorithm) 
                   VALUES (?, ?, ?, ?, ?)`,
                   [matchId, id, match.record.id, match.score, match.algorithms]);

        const caseId = `case-${crypto.randomUUID()}`;
        const risk_level = match.score >= 90 ? 'High' : (match.score >= 80 ? 'Medium' : 'Low');

        await run(`INSERT INTO compliance_cases (id, customer_id, screening_result_id, risk_level) 
                   VALUES (?, ?, ?, ?)`,
                   [caseId, id, matchId, risk_level]);
      }
    }

    await logActivity(req.user.id, 'CUSTOMER_IMPORT', 'customers', `Imported ${imported} customers via CSV`, req);
    res.json({ message: 'Customers successfully imported', imported_count: imported });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SANCTIONS CRUD AND UPLOAD ---
app.get('/api/sanctions', authenticateToken, async (req, res) => {
  try {
    const list = await query(`SELECT * FROM sanctions_records ORDER BY created_at DESC LIMIT 100`);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sanctions/upload', authenticateToken, authorizeRoles('Admin'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No CSV sanctions file uploaded' });

    const csvData = req.file.buffer.toString('utf8');
    const lines = csvData.split('\n');
    let inserted = 0;

    const listId = `lst-${crypto.randomUUID()}`;
    await run(`INSERT INTO sanctions_lists (id, source_name, file_name, record_count, uploaded_by) 
               VALUES (?, ?, ?, ?, ?)`,
               [listId, 'OFAC Manual Upload', req.file.originalname, 0, req.user.id]);

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const columns = line.split(',');
      if (columns.length < 2) continue;

      const full_name = columns[0]?.trim();
      const first_name = columns[1]?.trim() || '';
      const last_name = columns[2]?.trim() || '';
      const country = columns[3]?.trim() || '';
      const remarks = columns[4]?.trim() || '';
      const source_id = columns[5]?.trim() || `OFAC-${crypto.randomInt(10000, 99999)}`;

      const recId = `sanc-${crypto.randomUUID()}`;
      await run(`INSERT INTO sanctions_records (id, list_id, full_name, first_name, last_name, country, remarks, source_id) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                 [recId, listId, full_name, first_name, last_name, country, remarks, source_id]);
      
      inserted++;
    }

    await run(`UPDATE sanctions_lists SET record_count = ? WHERE id = ?`, [inserted, listId]);
    await logActivity(req.user.id, 'SANCTIONS_UPLOAD', 'sanctions_lists', `Uploaded OFAC file: ${req.file.originalname} (${inserted} records)`, req);

    res.json({ message: `Successfully parsed and stored ${inserted} sanctions records` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SCREENING ENGINE ROUTE ---
app.post('/api/screenings/run', authenticateToken, async (req, res) => {
  try {
    const { name, country, threshold } = req.body;
    if (!name) return res.status(400).json({ error: 'Customer name is required' });

    const matchThreshold = threshold || 75;
    const sanctions = await query(`SELECT * FROM sanctions_records`);
    const matches = screenName(name, sanctions, matchThreshold);

    // Save logs
    await logActivity(req.user.id, 'MANUAL_SCREENING', 'screening_results', `Screened name: "${name}" with threshold ${matchThreshold}%`, req);

    res.json({
      screened_name: name,
      threshold: matchThreshold,
      match_count: matches.length,
      matches
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CASE WORKFLOW ROUTES ---
app.get('/api/cases', authenticateToken, async (req, res) => {
  try {
    const cases = await query(`
      SELECT 
        c.id, c.status, c.risk_level, c.created_at, c.updated_at,
        cust.full_name as customer_name, cust.country as customer_country,
        sr.match_score, sr.matching_algorithm,
        sanc.full_name as sanction_name, sanc.remarks as sanction_remarks,
        u.first_name || ' ' || u.last_name as assignee_name
      FROM compliance_cases c
      JOIN customers cust ON c.customer_id = cust.id
      JOIN screening_results sr ON c.screening_result_id = sr.id
      JOIN sanctions_records sanc ON sr.sanctions_record_id = sanc.id
      LEFT JOIN users u ON c.assigned_to = u.id
      ORDER BY c.created_at DESC
    `);
    res.json(cases);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/cases/:id', authenticateToken, async (req, res) => {
  try {
    const caseData = await get(`
      SELECT 
        c.*, 
        cust.full_name as customer_name, cust.country as customer_country, cust.email as customer_email, cust.id_number as customer_id_number,
        sr.match_score, sr.matching_algorithm,
        sanc.full_name as sanction_name, sanc.country as sanction_country, sanc.remarks as sanction_remarks, sanc.source_id as sanction_source_id
      FROM compliance_cases c
      JOIN customers cust ON c.customer_id = cust.id
      JOIN screening_results sr ON c.screening_result_id = sr.id
      JOIN sanctions_records sanc ON sr.sanctions_record_id = sanc.id
      WHERE c.id = ?
    `, [req.params.id]);

    if (!caseData) return res.status(404).json({ error: 'Case not found' });

    const comments = await query(`
      SELECT cc.*, u.first_name, u.last_name, u.role
      FROM case_comments cc
      JOIN users u ON cc.author_id = u.id
      WHERE cc.case_id = ?
      ORDER BY cc.created_at ASC
    `, [req.params.id]);

    res.json({ ...caseData, comments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/cases/:id/status', authenticateToken, async (req, res) => {
  try {
    const { status, note } = req.body;
    if (!status) return res.status(400).json({ error: 'Status is required' });

    const existingCase = await get(`SELECT * FROM compliance_cases WHERE id = ?`, [req.params.id]);
    if (!existingCase) return res.status(404).json({ error: 'Case not found' });

    // Update case status
    await run(`UPDATE compliance_cases SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [status, req.params.id]);

    // Add automatic comment on status transition
    const commentId = `comm-${crypto.randomUUID()}`;
    const commentText = `Status updated to [${status}]. Note: ${note || 'No description provided.'}`;
    await run(`INSERT INTO case_comments (id, case_id, author_id, comment) VALUES (?, ?, ?, ?)`,
               [commentId, req.params.id, req.user.id, commentText]);

    // If case is blocked, we update the customer status
    if (status === 'Blocked') {
      await run(`UPDATE customers SET status = 'Blocked' WHERE id = ?`, [existingCase.customer_id]);
    } else if (status === 'Cleared') {
      await run(`UPDATE customers SET status = 'Active' WHERE id = ?`, [existingCase.customer_id]);
    }

    await logActivity(req.user.id, 'CASE_STATUS_UPDATE', 'compliance_cases', `Updated Case ${req.params.id} to ${status}`, req);

    res.json({ message: 'Case status updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/cases/:id/comments', authenticateToken, async (req, res) => {
  try {
    const { comment } = req.body;
    if (!comment) return res.status(400).json({ error: 'Comment content cannot be empty' });

    const commentId = `comm-${crypto.randomUUID()}`;
    await run(`INSERT INTO case_comments (id, case_id, author_id, comment) VALUES (?, ?, ?, ?)`,
               [commentId, req.params.id, req.user.id, comment]);

    res.status(201).json({ message: 'Comment added successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/cases/:id/assign', authenticateToken, async (req, res) => {
  try {
    const { assigned_to } = req.body;
    await run(`UPDATE compliance_cases SET assigned_to = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [assigned_to, req.params.id]);
    
    if (assigned_to) {
      const user = await get(`SELECT first_name, last_name FROM users WHERE id = ?`, [assigned_to]);
      const name = user ? `${user.first_name} ${user.last_name}` : assigned_to;
      const commentId = `comm-${crypto.randomUUID()}`;
      await run(`INSERT INTO case_comments (id, case_id, author_id, comment) VALUES (?, ?, ?, ?)`,
                 [commentId, req.params.id, req.user.id, `Case assigned to ${name}`]);

      await createNotification(assigned_to, 'New Case Assignment', `You have been assigned to investigate case ${req.params.id}.`, 'Medium');
    }

    res.json({ message: 'Case assigned successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- AUDIT AND COMPLIANCE REPORTS ---
app.get('/api/audits', authenticateToken, authorizeRoles('Admin', 'Compliance Officer'), async (req, res) => {
  try {
    const logs = await query(`
      SELECT a.*, u.email, u.role, u.first_name || ' ' || u.last_name as user_name
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
    `);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- NOTIFICATION ENDPOINTS ---
app.get('/api/notifications', authenticateToken, async (req, res) => {
  try {
    const notifs = await query(`SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`, [req.user.id]);
    res.json(notifs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/notifications/:id/read', authenticateToken, async (req, res) => {
  try {
    await run(`UPDATE notifications SET status = 'Read' WHERE id = ? AND user_id = ?`, [req.params.id, req.user.id]);
    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ANALYST DASHBOARD METRICS ---
app.get('/api/dashboard/metrics', authenticateToken, async (req, res) => {
  try {
    const totalScreenings = await get(`SELECT COUNT(*) as count FROM audit_logs WHERE action_type = 'MANUAL_SCREENING' OR action_type = 'CUSTOMER_CREATE'`);
    const totalCustomers = await get(`SELECT COUNT(*) as count FROM customers`);
    const positiveMatches = await get(`SELECT COUNT(*) as count FROM screening_results`);
    const pendingCases = await get(`SELECT COUNT(*) as count FROM compliance_cases WHERE status = 'Pending'`);
    const reviewCases = await get(`SELECT COUNT(*) as count FROM compliance_cases WHERE status = 'Under Review'`);
    const blockedCustomers = await get(`SELECT COUNT(*) as count FROM customers WHERE status = 'Blocked'`);

    // Fetch monthly match scores & actions for charting
    const casesTimeline = await query(`
      SELECT strftime('%Y-%m', created_at) as month, count(*) as count 
      FROM compliance_cases 
      GROUP BY month 
      ORDER BY month DESC 
      LIMIT 6
    `);

    const riskDistribution = await query(`
      SELECT risk_level, count(*) as count 
      FROM compliance_cases 
      GROUP BY risk_level
    `);

    res.json({
      totalScreenings: totalScreenings.count + totalCustomers.count,
      totalCustomers: totalCustomers.count,
      positiveMatches: positiveMatches.count,
      pendingCases: pendingCases.count,
      reviewCases: reviewCases.count,
      blockedCustomers: blockedCustomers.count,
      timeline: casesTimeline,
      riskDistribution
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- STARTUP LOGIC ---
const start = async () => {
  await initDb();
  app.listen(PORT, () => {
    console.log(`Backend server is running on http://localhost:${PORT}`);
  });
};

start();
