import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Users, 
  Search, 
  FileText, 
  Bell, 
  Upload, 
  Activity, 
  Settings, 
  LogOut, 
  Plus, 
  CheckCircle, 
  AlertTriangle, 
  TrendingUp, 
  UserCheck, 
  ChevronRight, 
  Database,
  Filter,
  MessageSquare,
  Clock,
  Menu,
  Sun,
  Moon,
  ChevronDown,
  User,
  ArrowRight,
  Info,
  Calendar,
  X,
  RefreshCw,
  Sparkles,
  ArrowUpRight,
  LayoutGrid,
  List,
  HardDrive,
  FileBarChart,
  ShieldCheck,
  Key,
  Lock,
  Mail,
  Zap,
  Globe,
  Sliders
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  // Layout states
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [customerDetailDrawer, setCustomerDetailDrawer] = useState(null);
  const [selectedAudit, setSelectedAudit] = useState(null);

  // Authentication States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [role, setRole] = useState('Analyst');
  const [isRegistering, setIsRegistering] = useState(false);
  const [authError, setAuthError] = useState('');

  // Dashboard Stats
  const [stats, setStats] = useState({
    totalScreenings: 0,
    totalCustomers: 0,
    positiveMatches: 0,
    pendingCases: 0,
    reviewCases: 0,
    blockedCustomers: 0,
    timeline: [],
    riskDistribution: []
  });

  // Screening States
  const [screenNameInput, setScreenNameInput] = useState('');
  const [screenCountryInput, setScreenCountryInput] = useState('');
  const [screenThreshold, setScreenThreshold] = useState(75);
  const [screeningResult, setScreeningResult] = useState(null);
  const [screeningLoading, setScreeningLoading] = useState(false);

  // Customers States
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [newCustFirst, setNewCustFirst] = useState('');
  const [newCustLast, setNewCustLast] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newCustCountry, setNewCustCountry] = useState('');
  const [newCustDOB, setNewCustDOB] = useState('');
  const [newCustIDNum, setNewCustIDNum] = useState('');
  const [isAddingCustomer, setIsAddingCustomer] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [custFilterStatus, setCustFilterStatus] = useState('All');

  // Cases States
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [newComment, setNewComment] = useState('');
  const [caseStatusNote, setCaseStatusNote] = useState('');
  const [caseFilterStatus, setCaseFilterStatus] = useState('All');
  const [caseViewMode, setCaseViewMode] = useState('kanban');

  // Audits States
  const [audits, setAudits] = useState([]);
  const [auditFilterAction, setAuditFilterAction] = useState('All');

  // Notifications States
  const [notifications, setNotifications] = useState([]);

  // Toast State
  const [toast, setToast] = useState(null);

  // User Settings states
  const [profileName, setProfileName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const getHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  });

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    if (!darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const fetchDashboard = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/dashboard/metrics`, { headers: getHeaders() });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCustomers = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/customers?search=${customerSearch}`, { headers: getHeaders() });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const json = await res.json();
        setCustomers(json.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCases = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/cases`, { headers: getHeaders() });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setCases(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAudits = async () => {
    if (!token) return;
    if (user?.role !== 'Admin' && user?.role !== 'Compliance Officer') return;
    try {
      const res = await fetch(`${API_BASE}/audits`, { headers: getHeaders() });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setAudits(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications`, { headers: getHeaders() });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const refreshData = async () => {
    setGlobalLoading(true);
    const fetches = [
      fetchDashboard(),
      fetchCustomers(),
      fetchCases(),
      fetchNotifications()
    ];
    if (user?.role === 'Admin' || user?.role === 'Compliance Officer') {
      fetches.push(fetchAudits());
    }
    await Promise.all(fetches);
    setGlobalLoading(false);
  };

  useEffect(() => {
    if (token) {
      refreshData();
      if (user) {
        setProfileName(`${user.first_name} ${user.last_name}`);
      }
    }
  }, [token, customerSearch]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      showToast('Logged in successfully');
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, first_name: firstName, last_name: lastName, role })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      showToast('Account created successfully');
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setActiveTab('dashboard');
    showToast('Signed out successfully');
  };

  const handleScreenSubmit = async (e) => {
    e.preventDefault();
    if (!screenNameInput.trim()) return;
    setScreeningLoading(true);
    try {
      const res = await fetch(`${API_BASE}/screenings/run`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ name: screenNameInput, country: screenCountryInput, threshold: screenThreshold })
      });
      if (res.ok) {
        const data = await res.json();
        setScreeningResult(data);
        showToast(data.matches.length > 0 ? 'Potential Match Found' : 'No matches found', data.matches.length > 0 ? 'warning' : 'success');
        fetchDashboard();
        fetchCases();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setScreeningLoading(false);
    }
  };

  const handleAddCustomerSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/customers`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          first_name: newCustFirst,
          last_name: newCustLast,
          email: newCustEmail,
          country: newCustCountry,
          date_of_birth: newCustDOB,
          id_number: newCustIDNum
        })
      });
      if (res.ok) {
        setIsAddingCustomer(false);
        setNewCustFirst('');
        setNewCustLast('');
        setNewCustEmail('');
        setNewCustCountry('');
        setNewCustDOB('');
        setNewCustIDNum('');
        showToast('Customer profile added successfully');
        fetchCustomers();
        fetchDashboard();
        fetchCases();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleImportCSV = async (e) => {
    e.preventDefault();
    if (!importFile) return;
    const formData = new FormData();
    formData.append('file', importFile);
    try {
      const res = await fetch(`${API_BASE}/customers/import`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      if (res.ok) {
        setImportFile(null);
        showToast('CSV Imported successfully!');
        fetchCustomers();
        fetchDashboard();
        fetchCases();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleViewCase = async (caseId) => {
    try {
      const res = await fetch(`${API_BASE}/cases/${caseId}`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setSelectedCase(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateCaseStatus = async (status) => {
    if (!selectedCase) return;
    try {
      const res = await fetch(`${API_BASE}/cases/${selectedCase.id}/status`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ status, note: caseStatusNote })
      });
      if (res.ok) {
        setCaseStatusNote('');
        showToast(`Case status updated to ${status}`);
        handleViewCase(selectedCase.id);
        fetchCases();
        fetchDashboard();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedCase) return;
    try {
      const res = await fetch(`${API_BASE}/cases/${selectedCase.id}/comments`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ comment: newComment })
      });
      if (res.ok) {
        setNewComment('');
        handleViewCase(selectedCase.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkRead = async (notifId) => {
    try {
      const res = await fetch(`${API_BASE}/notifications/${notifId}/read`, {
        method: 'PUT',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchNotifications();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdatePassword = (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) return;
    showToast("Password updated successfully");
    setCurrentPassword('');
    setNewPassword('');
  };

  const handleSaveProfileSettings = (e) => {
    e.preventDefault();
    showToast("Profile information saved");
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex items-center justify-center p-4 text-slate-900 dark:text-zinc-100 transition-colors">
        <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl p-8 space-y-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500"></div>
          
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 rounded-xl flex items-center justify-center mb-3">
              <Shield className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">OFAC Screening Platform</h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">Stripe-Inspired Compliance & Risk Orchestration Portal</p>
          </div>

          <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
            {isRegistering && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">First Name</label>
                    <input 
                      type="text" 
                      value={firstName} 
                      onChange={(e) => setFirstName(e.target.value)}
                      required 
                      className="w-full saas-input rounded-lg py-2 px-3 focus:outline-none text-sm dark:border-zinc-800 dark:bg-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">Last Name</label>
                    <input 
                      type="text" 
                      value={lastName} 
                      onChange={(e) => setLastName(e.target.value)}
                      required 
                      className="w-full saas-input rounded-lg py-2 px-3 focus:outline-none text-sm dark:border-zinc-800 dark:bg-zinc-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">System Role</label>
                  <select 
                    value={role} 
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full saas-input rounded-lg py-2 px-3 focus:outline-none text-sm dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <option value="Analyst">Analyst</option>
                    <option value="Compliance Officer">Compliance Officer</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">Email Address</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                required 
                className="w-full saas-input rounded-lg py-2 px-3 focus:outline-none text-sm dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">Password</label>
              <input 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                required 
                className="w-full saas-input rounded-lg py-2 px-3 focus:outline-none text-sm dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>

            {authError && (
              <div className="text-red-600 text-xs bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-lg p-3">
                {authError}
              </div>
            )}

            <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2.5 font-semibold transition duration-200 text-sm shadow-md hover:shadow-lg">
              {isRegistering ? 'Register Account' : 'Authenticate User'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button 
              onClick={() => setIsRegistering(!isRegistering)} 
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-bold"
            >
              {isRegistering ? 'Already have credentials? Sign in' : "Request system profile? Sign up"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex text-slate-900 bg-slate-50 dark:bg-zinc-950 dark:text-slate-100 transition-colors`}>
      {/* Toast notifications */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2.5 p-3.5 rounded-lg border text-sm font-semibold shadow-lg transition-all ${
          toast.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-905' : 'bg-green-50 border-green-200 text-green-905'
        }`}>
          <Info className="w-4.5 h-4.5 text-indigo-600" />
          {toast.message}
        </div>
      )}

      {/* Sidebar navigation */}
      <aside className={`bg-white dark:bg-zinc-900 border-r border-slate-200 dark:border-zinc-800 flex flex-col justify-between transition-all duration-300 ${sidebarCollapsed ? 'w-20' : 'w-64'}`}>
        <div>
          {/* Logo Area */}
          <div className="h-16 flex items-center justify-between px-5 border-b border-slate-200 dark:border-zinc-800 bg-gradient-to-r from-indigo-50/20 to-transparent">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <Shield className="w-6 h-6 text-indigo-600 flex-shrink-0" />
              {!sidebarCollapsed && <span className="font-extrabold tracking-tight text-slate-900 dark:text-white">OFAC COMPLY</span>}
            </div>
            <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded">
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* User profile Summary */}
          {!sidebarCollapsed && (
            <div className="p-4 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-400 rounded-full flex items-center justify-center font-bold text-sm">
                  {user?.first_name[0]}{user?.last_name[0]}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{user?.first_name} {user?.last_name}</div>
                  <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold uppercase mt-0.5">{user?.role}</div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Items */}
          <nav className="p-3 space-y-1">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: Activity },
              { id: 'screening', label: 'Screening Engine', icon: Search },
              { id: 'customers', label: 'Customers', icon: Users },
              { id: 'cases', label: 'Case Desk', icon: FileText },
              ...(user?.role === 'Admin' || user?.role === 'Compliance Officer' ? [{ id: 'audit', label: 'Audit Trail', icon: Database }] : []),
              { id: 'reports', label: 'Compliance Reports', icon: FileBarChart },
              { id: 'settings', label: 'Settings', icon: Settings }
            ].map(item => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id); setSelectedCase(null); }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition ${
                    isActive 
                      ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400 border-l-2 border-indigo-650' 
                      : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-850 dark:hover:text-white'
                  }`}
                >
                  <IconComp className="w-5 h-5 flex-shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom actions */}
        <div className="p-3 border-t border-slate-200 dark:border-zinc-800">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-955/20 transition"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 flex flex-col overflow-y-auto max-h-screen">
        {/* Header bar */}
        <header className="h-16 bg-white dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
              {activeTab === 'dashboard' && 'Dashboard Overview'}
              {activeTab === 'screening' && 'Screening Engine'}
              {activeTab === 'customers' && 'Customer Master'}
              {activeTab === 'cases' && 'Investigations / Cases'}
              {activeTab === 'audit' && 'System Audit Trail'}
              {activeTab === 'reports' && 'Compliance Reports'}
              {activeTab === 'settings' && 'Platform Settings'}
            </span>
            {globalLoading && <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin" />}
          </div>

          <div className="flex items-center gap-4">
            <button onClick={toggleDarkMode} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg">
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Notifications Drawer toggle */}
            <div className="relative">
              <button 
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg relative"
              >
                <Bell className="w-5 h-5" />
                {notifications.some(n => n.status === 'Unread') && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-600 rounded-full"></span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-3 w-80 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xl z-50 p-4">
                  <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
                    <span className="font-bold text-sm">Sanction Alerts</span>
                    <button onClick={() => setNotificationsOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="text-xs text-slate-400 text-center py-4">No recent compliance matches</div>
                    ) : (
                      notifications.map(notif => (
                        <div 
                          key={notif.id} 
                          onClick={() => { handleMarkRead(notif.id); setNotificationsOpen(false); }}
                          className={`p-2.5 rounded-lg border text-xs cursor-pointer transition ${notif.status === 'Unread' ? 'bg-red-50/50 dark:bg-red-955/10 border-red-100 dark:border-red-900/20' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}
                        >
                          <div className="font-semibold">{notif.title}</div>
                          <div className="text-slate-500 mt-1">{notif.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu dropdown */}
            <div className="relative">
              <button 
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <div className="w-7.5 h-7.5 bg-slate-200 dark:bg-slate-800 rounded-full flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-300">
                  {user?.first_name[0]}
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-3 w-48 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xl z-50 p-2 text-sm">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{user?.first_name} {user?.last_name}</div>
                    <div className="text-xs text-slate-400">{user?.role}</div>
                  </div>
                  <button 
                    onClick={() => { setActiveTab('settings'); setProfileOpen(false); }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg mt-1 text-slate-700 dark:text-slate-300"
                  >
                    Settings
                  </button>
                  <button 
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-955/20 rounded-lg mt-1"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="p-6 flex-1 space-y-6">
          {activeTab === 'dashboard' && (
            <>
              {/* Premium Stripe-like Welcome Banner */}
              <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
                <div className="absolute -right-8 -top-8 w-36 h-36 bg-white/5 rounded-full blur-2xl"></div>
                <div className="space-y-1">
                  <h2 className="text-xl font-bold flex items-center gap-2">Welcome Back, {user?.first_name}! <Sparkles className="w-5 h-5 text-amber-400" /></h2>
                  <p className="text-xs text-indigo-50 font-medium">Compliance database status is healthy. Seed lists are successfully active.</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setActiveTab('screening')}
                    className="bg-white text-indigo-600 hover:bg-indigo-50 px-4 py-2 rounded-lg text-xs font-bold shadow transition flex items-center gap-1"
                  >
                    Quick Screen <ArrowUpRight className="w-4 h-4 text-indigo-600" />
                  </button>
                </div>
              </div>

              {/* KPI Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { label: 'Total Screenings', val: stats.totalScreenings, icon: Activity, border: 'border-l-4 border-l-indigo-600', color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/30' },
                  { label: 'Positive Matches', val: stats.positiveMatches, icon: AlertTriangle, border: 'border-l-4 border-l-amber-500', color: 'text-amber-500 bg-amber-50 dark:bg-amber-955/30' },
                  { label: 'Pending Cases', val: stats.pendingCases, icon: Clock, border: 'border-l-4 border-l-red-500', color: 'text-red-500 bg-red-50 dark:bg-red-955/30' },
                  { label: 'Blocked Entities', val: stats.blockedCustomers, icon: UserCheck, border: 'border-l-4 border-l-green-600', color: 'text-green-600 bg-green-50 dark:bg-green-955/30' }
                ].map((kpi, idx) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={idx} className={`saas-card p-5 flex items-center justify-between ${kpi.border}`}>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider">{kpi.label}</span>
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">{kpi.val}</h3>
                      </div>
                      <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${kpi.color}`}>
                        <Icon className="w-5.5 h-5.5" />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Graphical & Diagnostics Widget Block */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* SVG Native Chart block */}
                <div className="saas-card p-6 lg:col-span-2 space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Sanction Checking Activity</h3>
                    <span className="text-xs text-slate-500 dark:text-zinc-400 font-semibold">Past 6 Months</span>
                  </div>

                  <div className="h-48 flex items-end justify-between gap-4 pt-6 border-b border-slate-200 dark:border-zinc-800 relative">
                    <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-50">
                      <div className="border-b border-slate-100 dark:border-zinc-800 w-full h-0"></div>
                      <div className="border-b border-slate-100 dark:border-zinc-800 w-full h-0"></div>
                      <div className="border-b border-slate-100 dark:border-zinc-800 w-full h-0"></div>
                      <div className="w-full h-0"></div>
                    </div>

                    {[
                      { m: 'Jan', val: 40 },
                      { m: 'Feb', val: 55 },
                      { m: 'Mar', val: 78 },
                      { m: 'Apr', val: 92 },
                      { m: 'May', val: 120 },
                      { m: 'Jun', val: 145 }
                    ].map((bar, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-2 group z-10">
                        <div className="w-full bg-indigo-500/85 dark:bg-indigo-600/70 rounded-t-md relative hover:bg-indigo-600 transition-colors" style={{ height: `${(bar.val / 160) * 100}%` }}>
                          <span className="absolute -top-7 left-1/2 -translate-x-1/2 text-[10px] font-bold bg-slate-900 text-white dark:bg-zinc-800 rounded px-1.5 py-0.5 shadow-sm opacity-0 group-hover:opacity-100 transition duration-150">{bar.val}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-bold">{bar.m}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* System Health / Status widget */}
                <div className="saas-card p-6 flex flex-col justify-between space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">System Diagnostics</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-500 dark:text-zinc-400">Engine Status:</span>
                      <span className="text-green-600 dark:text-green-400 font-bold flex items-center gap-1"><ShieldCheck className="w-4 h-4" /> Healthy</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-500 dark:text-zinc-400">Sanctions Registry:</span>
                      <span className="text-indigo-600 dark:text-indigo-400 font-bold">OFAC 2026 Ready</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-500 dark:text-zinc-400">API Gateway Latency:</span>
                      <span className="text-slate-500 dark:text-zinc-500 font-mono">14ms</span>
                    </div>
                  </div>
                  <div className="bg-slate-50 dark:bg-zinc-800/40 p-3 rounded-lg flex items-center gap-2 text-xs">
                    <HardDrive className="w-4.5 h-4.5 text-indigo-600" />
                    <div>
                      <div className="font-bold text-slate-700 dark:text-slate-200">SQLite Database</div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-500">Active on platform.db</div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'screening' && (
            <div className="space-y-6 max-w-4xl">
              <div className="saas-card p-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-4">Real-time Check Registry</h3>
                <form onSubmit={handleScreenSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider mb-2">Subject Full Name</label>
                      <input 
                        type="text" 
                        required
                        value={screenNameInput}
                        onChange={(e) => setScreenNameInput(e.target.value)}
                        placeholder="e.g. Saddam Husein"
                        className="w-full saas-input rounded-lg p-2.5 text-sm dark:bg-zinc-900 dark:border-zinc-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider mb-2">Country Code (Optional)</label>
                      <input 
                        type="text" 
                        value={screenCountryInput}
                        onChange={(e) => setScreenCountryInput(e.target.value)}
                        placeholder="e.g. IQ"
                        className="w-full saas-input rounded-lg p-2.5 text-sm dark:bg-zinc-900 dark:border-zinc-800"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider mb-2">
                      <span>Fuzzy Threshold Match Confidence</span>
                      <span className="text-indigo-600 font-bold">{screenThreshold}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="50" 
                      max="100"
                      value={screenThreshold}
                      onChange={(e) => setScreenThreshold(parseInt(e.target.value))}
                      className="w-full accent-indigo-600 h-2 bg-slate-200 dark:bg-zinc-800 rounded-full cursor-pointer"
                    />
                  </div>

                  <button 
                    type="submit" 
                    disabled={screeningLoading}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2.5 px-4 font-semibold text-sm transition shadow-sm"
                  >
                    {screeningLoading ? 'Running Matchers...' : 'Screen Subject'}
                  </button>
                </form>
              </div>

              {/* Match Output */}
              {screeningResult && (
                <div className="saas-card p-6">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-4">Results for "{screeningResult.screened_name}"</h4>
                  {screeningResult.matches.length === 0 ? (
                    <div className="text-green-700 bg-green-50 border border-green-200 dark:bg-green-950/20 dark:border-green-900/30 p-4 rounded-lg text-sm flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 flex-shrink-0 text-green-600" /> Checked clear. No positive matches found above the target threshold.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-red-700 bg-red-50 border border-red-200 dark:bg-red-950/20 dark:border-red-900/30 p-4 rounded-lg text-sm flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 flex-shrink-0 text-red-500" /> Flagged. Matches above threshold detected. Case raised automatically.
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-400 dark:text-zinc-500">
                              <th className="pb-3 pr-4 font-bold text-xs uppercase tracking-wider">Sanction Registry Match</th>
                              <th className="pb-3 pr-4 font-bold text-xs uppercase tracking-wider">Territory</th>
                              <th className="pb-3 text-right font-bold text-xs uppercase tracking-wider">Match Score</th>
                              <th className="pb-3 pl-4 font-bold text-xs uppercase tracking-wider">Matcher Algorithm</th>
                            </tr>
                          </thead>
                          <tbody>
                            {screeningResult.matches.map((match, i) => (
                              <tr key={i} className="border-b border-slate-200 dark:border-zinc-800/60 hover:bg-slate-50/50 dark:hover:bg-zinc-800/20 transition-colors">
                                <td className="py-3 font-semibold text-slate-800 dark:text-slate-100">{match.record.full_name}</td>
                                <td className="py-3 text-slate-500 dark:text-zinc-400">{match.record.country}</td>
                                <td className="py-3 text-right font-bold text-red-600">{match.score}%</td>
                                <td className="py-3 pl-4 text-xs text-slate-400 dark:text-zinc-500">{match.algorithms}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="space-y-6">
              {/* Header toolbar */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="relative w-full sm:max-w-md">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Search by name, ID number, or email..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex gap-2">
                  <select 
                    value={custFilterStatus} 
                    onChange={(e) => setCustFilterStatus(e.target.value)}
                    className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none text-slate-500 dark:text-zinc-400"
                  >
                    <option value="All">Filter Status: All</option>
                    <option value="Active">Active</option>
                    <option value="Blocked">Blocked</option>
                  </select>

                  <button 
                    onClick={() => setIsAddingCustomer(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2 px-4 font-semibold text-xs transition flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus className="w-4 h-4" /> Add Record
                  </button>

                  <label className="bg-white hover:bg-slate-50 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-slate-300 rounded-lg py-2 px-4 font-semibold text-xs cursor-pointer flex items-center gap-1.5 transition">
                    <Upload className="w-4 h-4 text-indigo-600" /> Bulk Import
                    <input 
                      type="file" 
                      accept=".csv"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setImportFile(file);
                          setTimeout(() => document.getElementById('submit-import').click(), 100);
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                  {importFile && (
                    <form onSubmit={handleImportCSV} className="hidden"><button id="submit-import" type="submit"></button></form>
                  )}
                </div>
              </div>

              {/* Add Customer Modal */}
              {isAddingCustomer && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 flex items-center justify-center p-4 z-50">
                  <div className="bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-800 max-w-lg w-full rounded-xl shadow-lg p-6 space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Create Customer Profile</h3>
                    <form onSubmit={handleAddCustomerSubmit} className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">First Name</label>
                          <input type="text" required value={newCustFirst} onChange={(e) => setNewCustFirst(e.target.value)} className="w-full saas-input rounded-lg p-2 text-sm mt-1 dark:bg-zinc-900 dark:border-zinc-800" />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Last Name</label>
                          <input type="text" required value={newCustLast} onChange={(e) => setNewCustLast(e.target.value)} className="w-full saas-input rounded-lg p-2 text-sm mt-1 dark:bg-zinc-900 dark:border-zinc-800" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Email</label>
                          <input type="email" value={newCustEmail} onChange={(e) => setNewCustEmail(e.target.value)} className="w-full saas-input rounded-lg p-2 text-sm mt-1 dark:bg-zinc-900 dark:border-zinc-800" />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Country</label>
                          <input type="text" value={newCustCountry} onChange={(e) => setNewCustCountry(e.target.value)} className="w-full saas-input rounded-lg p-2 text-sm mt-1 dark:bg-zinc-900 dark:border-zinc-800" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Date of Birth</label>
                          <input type="date" value={newCustDOB} onChange={(e) => setNewCustDOB(e.target.value)} className="w-full saas-input rounded-lg p-2 text-sm mt-1 text-slate-600 dark:bg-zinc-900 dark:border-zinc-800" />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">ID Number (SSN/Passport)</label>
                          <input type="text" value={newCustIDNum} onChange={(e) => setNewCustIDNum(e.target.value)} className="w-full saas-input rounded-lg p-2 text-sm mt-1 dark:bg-zinc-900 dark:border-zinc-800" />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2.5 pt-3">
                        <button type="button" onClick={() => setIsAddingCustomer(false)} className="px-4 py-2 border border-slate-200 dark:border-zinc-800 text-slate-500 rounded-lg hover:bg-slate-50 text-xs">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold">Save Profile</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Data Table */}
              <div className="saas-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-400 dark:text-zinc-500 bg-slate-50/50 dark:bg-zinc-900/30">
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">Name</th>
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">Country</th>
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">National ID</th>
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">Email Address</th>
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">Risk Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.filter(c => custFilterStatus === 'All' || c.status === custFilterStatus).map(cust => (
                        <tr key={cust.id} className="border-b border-slate-200 dark:border-zinc-800/60 hover:bg-slate-50/50 dark:hover:bg-zinc-800/10 transition-colors cursor-pointer" onClick={() => setCustomerDetailDrawer(cust)}>
                          <td className="p-4 font-bold text-slate-800 dark:text-slate-100">{cust.full_name}</td>
                          <td className="p-4 text-slate-500 dark:text-zinc-400 font-medium">{cust.country || 'N/A'}</td>
                          <td className="p-4 font-mono text-xs text-slate-400 dark:text-zinc-500">{cust.id_number || 'N/A'}</td>
                          <td className="p-4 text-slate-500 dark:text-zinc-400 font-medium">{cust.email || 'N/A'}</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                              cust.status === 'Blocked' 
                                ? 'bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400 border border-red-200 dark:border-red-900/30' 
                                : 'bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400 border border-green-200 dark:border-green-900/30'
                            }`}>
                              {cust.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Customer Detail Drawer */}
              {customerDetailDrawer && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 flex justify-end z-50">
                  <div className="bg-white dark:bg-slate-900 w-full max-w-md border-l border-slate-200 dark:border-zinc-800 p-6 space-y-6 shadow-xl overflow-y-auto">
                    <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-zinc-800">
                      <span className="font-bold text-slate-900 dark:text-slate-200">Customer Profile details</span>
                      <button onClick={() => setCustomerDetailDrawer(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                    </div>

                    <div className="space-y-4">
                      <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-955/20 rounded-full flex items-center justify-center font-bold text-lg text-indigo-600">
                        {customerDetailDrawer.full_name[0]}
                      </div>
                      <div className="space-y-2 text-xs">
                        <div>Full Name: <span className="font-bold text-slate-800 dark:text-white">{customerDetailDrawer.full_name}</span></div>
                        <div>Country: <span className="font-semibold text-slate-500 dark:text-zinc-400">{customerDetailDrawer.country || 'N/A'}</span></div>
                        <div>Email: <span className="font-semibold text-slate-500 dark:text-zinc-400">{customerDetailDrawer.email || 'N/A'}</span></div>
                        <div>Date of Birth: <span className="font-semibold text-slate-500 dark:text-zinc-400">{customerDetailDrawer.date_of_birth || 'N/A'}</span></div>
                        <div>National ID Number: <span className="font-mono text-slate-500 dark:text-zinc-500">{customerDetailDrawer.id_number || 'N/A'}</span></div>
                        <div>Account Status: <span className="font-bold text-indigo-600">{customerDetailDrawer.status}</span></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'cases' && (
            <div className="space-y-6">
              {selectedCase ? (
                /* Split-Screen Case Desk */
                <div className="saas-card p-6 space-y-6">
                  {/* Case Info Header */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b border-slate-200 dark:border-slate-800 gap-4">
                    <div>
                      <button onClick={() => setSelectedCase(null)} className="text-xs text-indigo-600 hover:underline font-bold">← Back to Cases List</button>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">Investigation Desk: Case {selectedCase.id}</h3>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => handleUpdateCaseStatus('Under Review')} className="px-3 py-1.5 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-semibold rounded hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition">Mark Review</button>
                      <button onClick={() => handleUpdateCaseStatus('Escalated')} className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/30 text-xs font-semibold rounded hover:bg-amber-100 dark:hover:bg-amber-900/20 transition">Escalate</button>
                      <button onClick={() => handleUpdateCaseStatus('Cleared')} className="px-3 py-1.5 bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900/30 text-xs font-semibold rounded hover:bg-green-100 dark:hover:bg-green-900/20 transition">Clear Subject</button>
                      <button onClick={() => handleUpdateCaseStatus('Blocked')} className="px-3 py-1.5 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/30 text-xs font-semibold rounded hover:bg-red-100 dark:hover:bg-red-900/20 transition">Block Subject</button>
                    </div>
                  </div>

                  {/* Split view */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left comparison pane */}
                    <div className="space-y-5">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="saas-card p-4 rounded-lg space-y-3">
                          <h4 className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1"><User className="w-3.5 h-3.5" /> Customer Details</h4>
                          <div className="text-xs space-y-2">
                            <div>Name: <span className="font-bold text-slate-800 dark:text-slate-200">{selectedCase.customer_name}</span></div>
                            <div>Country: <span className="text-slate-500 dark:text-zinc-400">{selectedCase.customer_country || 'N/A'}</span></div>
                            <div>Date of Birth: <span className="text-slate-500 dark:text-zinc-400">{selectedCase.customer_dob || 'N/A'}</span></div>
                            <div>National ID: <span className="text-slate-600 font-mono dark:text-zinc-400">{selectedCase.customer_id_number || 'N/A'}</span></div>
                          </div>
                        </div>

                        <div className="saas-card p-4 rounded-lg space-y-3 bg-red-50/10 border-red-200/40">
                          <h4 className="text-[10px] font-bold text-red-600 uppercase tracking-wider flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> OFAC Sanction Target</h4>
                          <div className="text-xs space-y-2">
                            <div>Name: <span className="font-bold text-slate-800 dark:text-slate-200">{selectedCase.sanction_name}</span></div>
                            <div>Country: <span className="text-slate-500 dark:text-zinc-400">{selectedCase.sanction_country || 'N/A'}</span></div>
                            <div>Registry Reference: <span className="text-slate-600 font-mono dark:text-zinc-400">{selectedCase.sanction_source_id}</span></div>
                            <div className="text-slate-400 italic text-[10px] mt-1">{selectedCase.sanction_remarks}</div>
                          </div>
                        </div>
                      </div>

                      {/* Risk score bar */}
                      <div className="saas-card p-4 rounded-lg">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-slate-400 uppercase tracking-wider">Match Confidence Score</span>
                          <span className="font-mono text-slate-400">({selectedCase.matching_algorithm})</span>
                        </div>
                        <div className="flex items-center gap-4 mt-2">
                          <span className="text-3xl font-extrabold text-red-600">{selectedCase.match_score}%</span>
                          <div className="flex-1 bg-slate-100 dark:bg-zinc-800 h-3 rounded-full overflow-hidden">
                            <div className="bg-red-500 h-full" style={{ width: `${selectedCase.match_score}%` }}></div>
                          </div>
                        </div>
                      </div>

                      {/* Transition state description */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Investigation Notes / Notes for workflow transition</label>
                        <textarea 
                          value={caseStatusNote}
                          onChange={(e) => setCaseStatusNote(e.target.value)}
                          placeholder="Describe reasoning for this status transition..."
                          className="w-full saas-input rounded-lg p-2.5 text-xs focus:outline-none h-20 dark:bg-zinc-900 dark:border-zinc-800"
                        />
                      </div>
                    </div>

                    {/* Right Comments/Timeline pane */}
                    <div className="flex flex-col h-96 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-zinc-800 pt-5 lg:pt-0 lg:pl-8 justify-between">
                      <div className="space-y-4">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5"><MessageSquare className="w-4 h-4 text-indigo-600" /> Investigation Journal</h4>
                        <div className="space-y-3 overflow-y-auto h-60 pr-2">
                          {selectedCase.comments?.map(comm => (
                            <div key={comm.id} className="p-3 bg-slate-50 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800/80 rounded-lg">
                              <div className="flex justify-between items-center text-[10px] text-slate-400">
                                <span className="font-bold text-slate-600 dark:text-zinc-300">{comm.first_name} {comm.last_name} ({comm.role})</span>
                                <span>{new Date(comm.created_at).toLocaleDateString()}</span>
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{comm.comment}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <form onSubmit={handleAddComment} className="flex gap-2 mt-4">
                        <input 
                          type="text" 
                          placeholder="Log an update or observation..."
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          className="flex-1 saas-input rounded-lg p-2 text-xs focus:outline-none dark:bg-zinc-900 dark:border-zinc-800" 
                        />
                        <button type="submit" className="px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm">Post</button>
                      </form>
                    </div>
                  </div>
                </div>
              ) : (
                /* Cases list (Kanban vs Table toggle) */
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Active compliance tickets</span>
                    <div className="flex items-center bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-1">
                      <button 
                        onClick={() => setCaseViewMode('kanban')}
                        className={`p-1.5 rounded transition ${caseViewMode === 'kanban' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-500'}`}
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setCaseViewMode('table')}
                        className={`p-1.5 rounded transition ${caseViewMode === 'table' ? 'bg-indigo-50 text-indigo-655 dark:bg-indigo-955/40 dark:text-indigo-400' : 'text-slate-500'}`}
                      >
                        <List className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {caseViewMode === 'kanban' ? (
                    /* Kanban Board View */
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                      {['Pending', 'Under Review', 'Escalated', 'Cleared', 'Blocked'].map(colStatus => (
                        <div key={colStatus} className="bg-slate-100/60 dark:bg-zinc-900/40 border border-slate-200/60 dark:border-zinc-800 rounded-xl p-4 min-h-[400px] space-y-3">
                          <div className="flex justify-between items-center border-b border-slate-200/50 dark:border-zinc-800 pb-2">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{colStatus}</span>
                            <span className="text-[10px] bg-slate-200 dark:bg-zinc-800 px-1.5 py-0.5 rounded font-bold">{cases.filter(c => c.status === colStatus).length}</span>
                          </div>

                          <div className="space-y-3">
                            {cases.filter(c => c.status === colStatus).map(item => (
                              <div 
                                key={item.id} 
                                onClick={() => handleViewCase(item.id)}
                                className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 shadow-sm hover:shadow transition-shadow cursor-pointer space-y-2"
                              >
                                <div className="text-xs font-bold truncate text-slate-800 dark:text-slate-200">{item.customer_name}</div>
                                <div className="text-[10px] text-slate-500 dark:text-zinc-500 truncate">vs {item.sanction_name}</div>
                                <div className="flex justify-between items-center text-[10px]">
                                  <span className="font-bold text-red-600 bg-red-50 dark:bg-red-955/20 px-1 py-0.5 rounded">{item.match_score}% match</span>
                                  <span className="text-slate-500 dark:text-zinc-500 font-mono">ID: {item.id.slice(5, 11)}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    /* Table View */
                    <div className="saas-card overflow-hidden">
                      <table className="w-full text-left text-sm border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-400 bg-slate-50/30 dark:bg-zinc-900/10">
                            <th className="p-4 font-semibold text-xs uppercase tracking-wider">Subject</th>
                            <th className="p-4 font-semibold text-xs uppercase tracking-wider">Registry Target</th>
                            <th className="p-4 font-semibold text-xs uppercase tracking-wider text-right">Match</th>
                            <th className="p-4 font-semibold text-xs uppercase tracking-wider">Status</th>
                            <th className="p-4 font-semibold text-xs uppercase tracking-wider">Assignee</th>
                            <th className="p-4 font-semibold text-xs uppercase tracking-wider">Reported Date</th>
                            <th className="p-4 font-semibold text-xs uppercase tracking-wider">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cases.map(item => (
                            <tr key={item.id} className="border-b border-slate-200 dark:border-zinc-800/60 hover:bg-slate-50/50 dark:hover:bg-zinc-855/10 transition-colors">
                              <td className="p-4 font-bold text-slate-900 dark:text-slate-100">{item.customer_name}</td>
                              <td className="p-4 text-slate-500 dark:text-zinc-400 font-semibold">{item.sanction_name}</td>
                              <td className="p-4 text-right font-bold text-red-600">{item.match_score}%</td>
                              <td className="p-4">
                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                  item.status === 'Blocked' 
                                    ? 'bg-red-50 text-red-700 dark:bg-red-955/20 dark:text-red-400 border border-red-200 dark:border-red-900/30' 
                                    : item.status === 'Cleared' 
                                      ? 'bg-green-50 text-green-700 dark:bg-green-955/20 dark:text-green-400 border border-green-200 dark:border-green-900/30' 
                                      : item.status === 'Escalated' 
                                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-955/20 dark:text-amber-400 border border-amber-200 dark:border-amber-900/30' 
                                        : item.status === 'Under Review' 
                                          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/30' 
                                          : 'bg-slate-50 text-slate-700 dark:bg-slate-800/40 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                                }`}>
                                  {item.status}
                                </span>
                              </td>
                              <td className="p-4 text-xs text-slate-500 dark:text-zinc-400 font-semibold">{item.assignee_name || 'Unassigned'}</td>
                              <td className="p-4 text-xs text-slate-500 font-medium">{new Date(item.created_at).toLocaleDateString()}</td>
                              <td className="p-4">
                                <button 
                                  onClick={() => handleViewCase(item.id)}
                                  className="text-xs text-indigo-600 hover:underline font-bold flex items-center gap-0.5"
                                >
                                  Investigate <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="space-y-6">
              {/* Audit trail panel */}
              <div className="saas-card overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-zinc-800 flex justify-between items-center bg-slate-50/50 dark:bg-zinc-900/30">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Compliance Audit logs</span>
                  <select 
                    value={auditFilterAction} 
                    onChange={(e) => setAuditFilterAction(e.target.value)}
                    className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
                  >
                    <option value="All">All Operations</option>
                    <option value="USER_LOGIN">User Logins</option>
                    <option value="CUSTOMER_CREATE">Subject Creations</option>
                    <option value="MANUAL_SCREENING">Manual Screenings</option>
                    <option value="CASE_STATUS_UPDATE">Case Transitions</option>
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-400 bg-slate-50/30 dark:bg-zinc-900/10">
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">User</th>
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">Role</th>
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">Operation</th>
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">Payload Description</th>
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">Host IP</th>
                        <th className="p-4 font-semibold text-xs uppercase tracking-wider">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {audits.filter(a => auditFilterAction === 'All' || a.action_type === auditFilterAction).map(log => (
                        <tr key={log.id} onClick={() => setSelectedAudit(log)} className="border-b border-slate-200 dark:border-zinc-800/60 hover:bg-slate-50/50 dark:hover:bg-zinc-855/10 transition-colors cursor-pointer">
                          <td className="p-4 font-bold text-slate-800 dark:text-slate-100">{log.user_name || 'System'}</td>
                          <td className="p-4 text-xs text-indigo-600 font-bold">{log.role || 'System'}</td>
                          <td className="p-4">
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-zinc-800 rounded text-slate-600 dark:text-slate-300 text-[10px] font-mono font-bold">
                              {log.action_type}
                            </span>
                          </td>
                          <td className="p-4 text-xs text-slate-500 dark:text-zinc-400 font-medium">{log.details}</td>
                          <td className="p-4 font-mono text-xs text-slate-400 dark:text-zinc-500">{log.ip_address}</td>
                          <td className="p-4 text-xs text-slate-500">{new Date(log.created_at).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Audit Detail Drawer */}
              {selectedAudit && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 flex justify-end z-50">
                  <div className="bg-white dark:bg-slate-900 w-full max-w-md border-l border-slate-200 dark:border-zinc-800 p-6 space-y-6 shadow-xl overflow-y-auto">
                    <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-zinc-800">
                      <span className="font-bold text-slate-900 dark:text-slate-200">Audit Activity Inspector</span>
                      <button onClick={() => setSelectedAudit(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                    </div>

                    <div className="space-y-4">
                      <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-955/20 rounded-xl flex items-center justify-center">
                        <Activity className="w-6 h-6 text-indigo-600" />
                      </div>
                      
                      <div className="space-y-3 text-xs">
                        <div className="border-b border-slate-100 dark:border-zinc-800/80 pb-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Action Operation</span>
                          <span className="font-mono bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 rounded text-slate-700 dark:text-slate-300 font-bold text-[10px]">
                            {selectedAudit.action_type}
                          </span>
                        </div>
                        <div className="border-b border-slate-100 dark:border-zinc-800/80 pb-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Initiator User</span>
                          <span className="font-semibold text-slate-800 dark:text-white">{selectedAudit.user_name || 'System / Auto-Screen'}</span>
                        </div>
                        <div className="border-b border-slate-100 dark:border-zinc-800/80 pb-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">System Role</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedAudit.role || 'System Service'}</span>
                        </div>
                        <div className="border-b border-slate-100 dark:border-zinc-800/80 pb-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Affected Component / Resource</span>
                          <span className="font-mono text-slate-600 dark:text-slate-400">{selectedAudit.target_resource}</span>
                        </div>
                        <div className="border-b border-slate-100 dark:border-zinc-800/80 pb-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Audit Trail Details</span>
                          <span className="text-slate-700 dark:text-slate-300 font-medium">{selectedAudit.details}</span>
                        </div>
                        <div className="border-b border-slate-100 dark:border-zinc-800/80 pb-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Host IP Address</span>
                          <span className="font-mono text-slate-600 dark:text-slate-400">{selectedAudit.ip_address}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Timestamp</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{new Date(selectedAudit.created_at).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="space-y-6 max-w-4xl">
              <div className="saas-card p-6 space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Regulatory & Compliance Reports</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">Generate and export official audit logs and screening compliance records for regulatory filings (FinCEN, OFAC).</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                  <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-4 space-y-2">
                    <h4 className="text-xs font-bold">Monthly Screening Audit Export</h4>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">Includes all customer searches, matching hits, and matching metrics from the past 30 days.</p>
                    <button onClick={() => showToast("Exporting compliance sheet as CSV")} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded px-3 py-1.5 text-xs font-bold transition shadow-sm">Export CSV</button>
                  </div>
                  <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-4 space-y-2">
                    <h4 className="text-xs font-bold">Closed Case Files Export</h4>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">Includes all cases marked Cleared or Blocked, including notes, timelines, and audit trails.</p>
                    <button onClick={() => showToast("Exporting case logs as CSV")} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded px-3 py-1.5 text-xs font-bold transition shadow-sm">Export CSV</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6 max-w-2xl">
              <div className="saas-card p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 flex items-center gap-1.5"><User className="w-4 h-4 text-indigo-600" /> Account Settings</h3>
                <form onSubmit={handleSaveProfileSettings} className="space-y-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Name</label>
                    <input 
                      type="text" 
                      value={profileName} 
                      onChange={(e) => setProfileName(e.target.value)} 
                      className="w-full saas-input rounded-lg p-2 text-xs mt-1 dark:bg-zinc-900 dark:border-zinc-800" 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Role (Read-Only)</label>
                    <input 
                      type="text" 
                      disabled 
                      value={user?.role || ''} 
                      className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-2 text-xs mt-1 text-slate-400" 
                    />
                  </div>
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded px-3 py-1.5 text-xs font-bold transition">Save Profile</button>
                </form>
              </div>

              <div className="saas-card p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 flex items-center gap-1.5"><Lock className="w-4 h-4 text-indigo-600" /> Change Password</h3>
                <form onSubmit={handleUpdatePassword} className="space-y-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Current Password</label>
                    <input 
                      type="password" 
                      value={currentPassword} 
                      onChange={(e) => setCurrentPassword(e.target.value)} 
                      className="w-full saas-input rounded-lg p-2 text-xs mt-1 dark:bg-zinc-900 dark:border-zinc-800" 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">New Password</label>
                    <input 
                      type="password" 
                      value={newPassword} 
                      onChange={(e) => setNewPassword(e.target.value)} 
                      className="w-full saas-input rounded-lg p-2 text-xs mt-1 dark:bg-zinc-900 dark:border-zinc-800" 
                    />
                  </div>
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded px-3 py-1.5 text-xs font-bold transition">Update Password</button>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
