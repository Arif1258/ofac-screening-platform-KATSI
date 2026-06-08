const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '../../platform.db');
const db = new sqlite3.Database(dbPath);

// Helper function to run SQL queries in async/await fashion
const query = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

const get = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Initial setup of database tables and seeds
const initDb = async () => {
  // 1. Users
  await run(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    password_hash TEXT,
    first_name TEXT,
    last_name TEXT,
    role TEXT,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // 2. Customers
  await run(`CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    first_name TEXT,
    last_name TEXT,
    full_name TEXT,
    country TEXT,
    date_of_birth TEXT,
    id_number TEXT,
    email TEXT,
    status TEXT DEFAULT 'Active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // 3. Sanctions Lists
  await run(`CREATE TABLE IF NOT EXISTS sanctions_lists (
    id TEXT PRIMARY KEY,
    source_name TEXT,
    file_name TEXT,
    record_count INTEGER,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    uploaded_by TEXT
  )`);

  // 4. Sanctions Records
  await run(`CREATE TABLE IF NOT EXISTS sanctions_records (
    id TEXT PRIMARY KEY,
    list_id TEXT,
    full_name TEXT,
    first_name TEXT,
    last_name TEXT,
    country TEXT,
    remarks TEXT,
    source_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // 5. Screening Results
  await run(`CREATE TABLE IF NOT EXISTS screening_results (
    id TEXT PRIMARY KEY,
    customer_id TEXT,
    sanctions_record_id TEXT,
    match_score REAL,
    matching_algorithm TEXT,
    match_status TEXT DEFAULT 'Pending',
    screened_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // 6. Compliance Cases
  await run(`CREATE TABLE IF NOT EXISTS compliance_cases (
    id TEXT PRIMARY KEY,
    customer_id TEXT,
    screening_result_id TEXT,
    assigned_to TEXT,
    status TEXT DEFAULT 'Pending',
    risk_level TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // 7. Case Comments
  await run(`CREATE TABLE IF NOT EXISTS case_comments (
    id TEXT PRIMARY KEY,
    case_id TEXT,
    author_id TEXT,
    comment TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // 8. Audit Logs
  await run(`CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    action_type TEXT,
    target_resource TEXT,
    details TEXT,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // 9. Notifications
  await run(`CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    title TEXT,
    message TEXT,
    status TEXT DEFAULT 'Unread',
    priority TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Seed default users if they do not exist
  const existingUser = await get(`SELECT id FROM users LIMIT 1`);
  if (!existingUser) {
    const adminHash = await bcrypt.hash('admin123', 10);
    const analystHash = await bcrypt.hash('analyst123', 10);
    const officerHash = await bcrypt.hash('officer123', 10);

    await run(`INSERT INTO users (id, email, password_hash, first_name, last_name, role) VALUES 
      ('usr-admin-1', 'admin@bank.com', ?, 'System', 'Admin', 'Admin'),
      ('usr-analyst-1', 'analyst@bank.com', ?, 'Alice', 'Analyst', 'Analyst'),
      ('usr-officer-1', 'officer@bank.com', ?, 'Bob', 'Officer', 'Compliance Officer')`,
      [adminHash, analystHash, officerHash]
    );

    // Seed initial Mock Sanctions List
    await run(`INSERT INTO sanctions_lists (id, source_name, file_name, record_count, uploaded_by) VALUES
      ('lst-mock-1', 'OFAC Mock List', 'ofac_mock.csv', 5, 'usr-admin-1')`);

    // Seed mock Sanctions Records
    await run(`INSERT INTO sanctions_records (id, list_id, full_name, first_name, last_name, country, remarks, source_id) VALUES
      ('sanc-1', 'lst-mock-1', 'Saddam Hussein', 'Saddam', 'Hussein', 'Iraq', 'Former president, High Risk Specially Designated National', 'OFAC-1001'),
      ('sanc-2', 'lst-mock-1', 'Kim Jong Un', 'Kim', 'Jong Un', 'North Korea', 'Supreme Leader, High Risk SDN', 'OFAC-1002'),
      ('sanc-3', 'lst-mock-1', 'Vladimir Putin', 'Vladimir', 'Putin', 'Russia', 'President, Sanctioned individual', 'OFAC-1003'),
      ('sanc-4', 'lst-mock-1', 'Pablo Emilio Escobar Gaviria', 'Pablo', 'Escobar', 'Colombia', 'Deceased Cartel Boss (historical check)', 'OFAC-1004'),
      ('sanc-5', 'lst-mock-1', 'Al Capone', 'Al', 'Capone', 'USA', 'Historical Gangster', 'OFAC-1005')`);

    // Seed initial Customer
    await run(`INSERT INTO customers (id, first_name, last_name, full_name, country, date_of_birth, id_number, email) VALUES
      ('cust-1', 'Sadam', 'Husein', 'Sadam Husein', 'Iraq', '1937-04-28', 'ID-998811', 'sadam@iraq.com')`);

    console.log('Database successfully initialized and seeded with mock data!');
  }
};

module.exports = {
  db,
  query,
  run,
  get,
  initDb
};
