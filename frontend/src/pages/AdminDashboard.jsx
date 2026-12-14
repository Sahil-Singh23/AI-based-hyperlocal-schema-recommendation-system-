import { useState, useEffect, useRef } from 'react';
import { 
  Download, RefreshCw, AlertCircle, Database, 
  Server, CheckCircle2, MapPin, Users, Check, X, Shield, Clock,
  Terminal, Trash2, Activity, Filter, Search, UserCheck, UserX,
  Mail, ExternalLink, Send, Sparkles, Scale
} from 'lucide-react';
import { 
  fetchSchemesFromGov, getStoredSchemes, getExportCsvUrl, 
  getRegisteredFarmers, updateFarmerStatus, deleteFarmerAccount,
  getSyncLogs, sendTestNotificationEmail, getNotificationLogs
} from '../services/api';
import PortalHeader from '../components/PortalHeader';
import AIvsSQLBenchmark from '../components/AIvsSQLBenchmark';

const AdminDashboard = () => {
  const [schemes, setSchemes] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [syncLogs, setSyncLogs] = useState([]);
  const [showTerminal, setShowTerminal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(null);
  const [notificationLogs, setNotificationLogs] = useState([]);
  const [sendingEmailForId, setSendingEmailForId] = useState(null);

  const terminalEndRef = useRef(null);

  const fetchAuditLogs = async () => {
    try {
      const data = await getSyncLogs();
      if (data && data.logs) {
        setSyncLogs(data.logs);
      }
    } catch (err) {
      console.error('Failed to fetch sync audit logs:', err);
    }
  };

  const loadNotificationLogs = async () => {
    try {
      const data = await getNotificationLogs();
      if (data && data.logs) {
        setNotificationLogs(data.logs);
      }
    } catch (err) {
      console.error('Failed to fetch notification logs:', err);
    }
  };

  const loadDashboardData = async () => {
    try {
      const [schemesData, farmersData] = await Promise.all([
        getStoredSchemes(),
        getRegisteredFarmers()
      ]);
      setSchemes(schemesData || []);
      setFarmers(farmersData || []);
      await Promise.all([fetchAuditLogs(), loadNotificationLogs()]);
    } catch (err) {
      setError('Failed to load admin data. Ensure backend is running.');
    } finally {
      setInitialLoading(false);
    }
  };

  const handleSendTestEmail = async (farmerEmail, farmerName, farmerId) => {
    if (!farmerEmail) {
      alert("No email address registered for this farmer.");
      return;
    }
    setSendingEmailForId(farmerId);
    setError(null);
    setMessage('');

    try {
      const res = await sendTestNotificationEmail(farmerEmail, farmerName);
      setMessage(`Test notification email sent to ${farmerEmail}! ${res.previewUrl ? `(Demo preview: ${res.previewUrl})` : ''}`);
      await loadNotificationLogs();
    } catch (err) {
      setError(err.message || 'Failed to dispatch test notification email.');
    } finally {
      setSendingEmailForId(null);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Auto-scroll terminal when new logs arrive
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollTop = terminalEndRef.current.scrollHeight;
    }
  }, [syncLogs, showTerminal]);

  const handleFetchSchemes = async () => {
    setLoading(true);
    setMessage('');
    setError(null);
    setShowTerminal(true);

    const pollTimer = setInterval(() => {
      fetchAuditLogs();
    }, 1200);

    try {
      const res = await fetchSchemesFromGov();
      setMessage(`Sync successful: Added ${res.inserted || 0} new, Updated ${res.updated || 0} existing schemes.`);
      await loadDashboardData();
      await fetchAuditLogs();
    } catch (err) {
      setError(err.message || 'Failed to fetch schemes from government API.');
      await fetchAuditLogs();
    } finally {
      clearInterval(pollTimer);
      setLoading(false);
    }
  };

  const handleDownloadCSV = () => {
    if (schemes.length === 0) {
      alert("No data available to download.");
      return;
    }
    window.open(getExportCsvUrl(), '_blank');
  };

  // Admin approves or rejects a farmer account registration
  const handleFarmerStatus = async (farmerId, newStatus) => {
    try {
      await updateFarmerStatus(farmerId, newStatus);
      setFarmers(prev => prev.map(f => f.id === farmerId ? { ...f, status: newStatus } : f));
      setMessage(`Farmer account #${farmerId} status updated to: ${newStatus}`);
    } catch (err) {
      setError('Failed to update farmer status.');
    }
  };

  // Admin deletes a farmer account
  const handleDeleteFarmer = async (farmerId, farmerName) => {
    if (!window.confirm(`Are you sure you want to delete farmer account "${farmerName}"? This action will permanently remove their records.`)) {
      return;
    }
    try {
      await deleteFarmerAccount(farmerId);
      setFarmers(prev => prev.filter(f => f.id !== farmerId));
      setMessage(`Farmer account "${farmerName}" has been permanently deleted.`);
    } catch (err) {
      setError('Failed to delete farmer account.');
    }
  };

  // Farmer calculations (auto-approved default)
  const approvedCount = farmers.filter(f => (f.status || 'Approved') === 'Approved').length;

  const filteredFarmers = farmers.filter(f => {
    const term = searchQuery.toLowerCase();
    const matchesSearch = 
      (f.name || '').toLowerCase().includes(term) ||
      (f.email || '').toLowerCase().includes(term) ||
      (f.district || '').toLowerCase().includes(term) ||
      (f.state || '').toLowerCase().includes(term) ||
      (f.village || '').toLowerCase().includes(term) ||
      (f.crop_type || '').toLowerCase().includes(term);

    return matchesSearch;
  });

  return (
    <div className="space-y-6 pb-10">
      {/* Live Dynamic Portal Header with Good Morning, Time & Date */}
      <PortalHeader 
        portalType="admin"
        userName="Administrator"
        season="Rabi Operations Cycle 2026–27"
      />

      {/* Control Actions & Pipeline Triggers Bar */}
      <div id="sync-section" className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-2xl border border-[#e5dfd3] shadow-2xs scroll-mt-6">
        <div className="flex items-center space-x-2.5">
          <span className="w-2 h-2 rounded-full bg-[#d77435]"></span>
          <span className="font-mono text-[11px] font-medium text-[#1a1614] tracking-[0.1em] uppercase">
            01 · Administrative Pipeline Controls & Verification Hub
          </span>
        </div>

        {/* Global Operational Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowTerminal(!showTerminal)}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-full font-medium text-xs transition-colors border cursor-pointer ${
              showTerminal 
                ? 'bg-[#1a1614] text-[#f2a679] border-[#1a1614]' 
                : 'bg-[#faf8f3] text-[#1a1614] border-[#e5dfd3] hover:bg-[#f4f1ea]'
            }`}
          >
            <Terminal size={13} />
            <span>Audit Terminal {syncLogs.length > 0 ? `(${syncLogs.length})` : ''}</span>
          </button>

          <button 
            onClick={handleFetchSchemes}
            disabled={loading}
            className="flex items-center space-x-2 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] px-4 py-2 rounded-full font-medium text-xs transition-colors disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
          >
            <RefreshCw size={14} className={`${loading ? 'animate-spin' : ''} text-[#d77435]`} />
            <span>{loading ? 'Syncing...' : 'Sync Schemes'}</span>
          </button>

          <button 
            id="admin-export-csv-btn"
            onClick={handleDownloadCSV}
            disabled={schemes.length === 0}
            className="flex items-center space-x-1.5 bg-white border border-[#e5dfd3] hover:bg-[#faf8f3] text-[#1a1614] px-4 py-2 rounded-xl font-medium text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-[#1a1614] px-4 py-3 rounded-xl flex items-center space-x-3">
          <CheckCircle2 size={16} className="text-[#2d6a4f] shrink-0" />
          <div className="font-medium text-xs">{message}</div>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl flex items-center space-x-3">
          <AlertCircle size={16} className="text-rose-600 shrink-0" />
          <div className="font-medium text-xs">{error}</div>
        </div>
      )}

      {/* Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-[#e5dfd3] rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#66635f] mb-2">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em]">Approved Farmers</span>
            <CheckCircle2 size={16} className="text-[#2d6a4f]" />
          </div>
          <div className="font-display text-3xl font-medium text-[#1a1614]">{approvedCount}</div>
          <div className="text-[11px] text-[#66635f] mt-1">Verified active accounts</div>
        </div>

        <div className="bg-white border border-[#e5dfd3] rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#66635f] mb-2">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em]">Indexed Schemes</span>
            <Database size={16} className="text-[#d77435]" />
          </div>
          <div className="font-display text-3xl font-medium text-[#1a1614]">{schemes.length}</div>
          <div className="text-[11px] text-[#66635f] mt-1">Available for matching</div>
        </div>
      </div>

      {/* Live Scraper Ingestion Daemon & Audit Console */}
      {showTerminal && (
        <div id="terminal-section" className="bg-[#1a1614] text-[#fafbf7] rounded-2xl border border-white/10 shadow-xl overflow-hidden font-mono text-xs animate-in fade-in scroll-mt-6">
          <div className="bg-[#1f1b19] px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="flex space-x-1.5 mr-2">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-[#d77435]/90"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></div>
              </div>
              <Terminal size={14} className="text-[#d77435]" />
              <span className="font-medium text-[#fafbf7]">myscheme.gov.in Scraper Daemon · Real-Time Audit Console</span>
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#1a1614] text-[#f2a679] border border-[#d77435]/30">
                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${loading ? 'bg-[#d77435] animate-ping' : 'bg-emerald-400'}`}></span>
                {loading ? 'STREAMING...' : 'ONLINE'}
              </span>
            </div>
            <div className="flex items-center space-x-1.5">
              <button
                onClick={fetchAuditLogs}
                title="Refresh terminal logs"
                className="text-[#989693] hover:text-[#fafbf7] p-1.5 rounded-md hover:bg-[#26211e] transition cursor-pointer"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              </button>
              <button
                onClick={() => setSyncLogs([])}
                title="Clear console output"
                className="text-[#989693] hover:text-[#fafbf7] p-1.5 rounded-md hover:bg-[#26211e] transition cursor-pointer"
              >
                <Trash2 size={13} />
              </button>
              <button
                onClick={() => setShowTerminal(false)}
                title="Hide Console"
                className="text-[#989693] hover:text-[#fafbf7] p-1.5 rounded-md hover:bg-[#26211e] transition cursor-pointer"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* Log Window */}
          <div 
            ref={terminalEndRef} 
            className="p-4 space-y-1.5 max-h-56 overflow-y-auto font-mono text-[11px] leading-relaxed bg-[#141110] select-text"
          >
            {syncLogs.length === 0 ? (
              <div className="text-[#989693] italic py-3 text-center">
                Console ready. Trigger &quot;Sync Schemes&quot; above to inspect live multi-source scraper steps.
              </div>
            ) : (
              syncLogs.map((log, idx) => (
                <div key={idx} className="flex items-start space-x-2.5 hover:bg-[#1f1b19] px-1.5 py-0.5 rounded">
                  <span className="text-[#989693] shrink-0 select-none">[{log.timestamp}]</span>
                  <span className={`shrink-0 font-semibold px-1.5 py-0.2 rounded text-[10px] ${
                    log.level === 'STEP' ? 'bg-[#d77435]/15 text-[#f2a679] border border-[#d77435]/30' :
                    log.level === 'SUCCESS' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60' :
                    log.level === 'WARN' ? 'bg-amber-950 text-amber-400 border border-amber-800/60' :
                    log.level === 'ERROR' ? 'bg-rose-950 text-rose-400 border border-rose-800/60' :
                    'bg-[#26211e] text-[#fafbf7]'
                  }`}>
                    {log.level}
                  </span>
                  <span className="text-[#fafbf7]/85 break-words flex-1">{log.message}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Main Operations Queue: Registered Farmer Accounts & Verification */}
      <div id="verification-section" className="glass-panel p-6 space-y-6 scroll-mt-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-dashed border-[#e5dfd3] pb-4">
          <div className="flex items-center space-x-2">
            <Users size={17} className="text-[#d77435]" />
            <h2 className="font-mono text-xs font-medium text-[#1a1614] uppercase tracking-[0.1em]">
              02 · Farmer Accounts ({farmers.length})
            </h2>
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#989693]" size={14} />
            <input
              type="text"
              placeholder="Search farmer name, email, district, crop..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#faf8f3] border border-[#e5dfd3] rounded-full text-[#1a1614] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435] focus:bg-white transition-all"
            />
          </div>
        </div>

        {filteredFarmers.length === 0 ? (
              <div className="text-center py-16 text-[#66635f] space-y-3">
                <div className="w-16 h-16 bg-[#f4f1ea] border border-[#e5dfd3] rounded-full flex items-center justify-center mx-auto text-[#989693]">
                  <Users size={28} />
                </div>
                <p className="font-display text-lg font-medium text-[#1a1614]">No Farmer Accounts Found</p>
                <p className="text-xs text-[#66635f] max-w-sm mx-auto">
                  When farmers create accounts on the Farmer Portal, they will appear here for verification.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-[#66635f]">
                  <thead className="bg-[#faf8f3] text-[#1a1614] font-mono text-[10px] uppercase tracking-[0.1em]">
                    <tr>
                      <th className="px-4 py-3 font-medium border-b border-[#e5dfd3]">Farmer Name</th>
                      <th className="px-4 py-3 font-medium border-b border-[#e5dfd3]">Location</th>
                      <th className="px-4 py-3 font-medium border-b border-[#e5dfd3]">Crop & Landholding</th>
                      <th className="px-4 py-3 font-medium border-b border-[#e5dfd3]">Category & Income</th>
                      <th className="px-4 py-3 font-medium border-b border-[#e5dfd3]">Account Status</th>
                      <th className="px-4 py-3 font-medium border-b border-[#e5dfd3] text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5dfd3]">
                    {filteredFarmers.map((farmer) => {
                      const status = farmer.status || 'Approved';
                      return (
                        <tr key={farmer.id} className="hover:bg-[#faf8f3] transition-colors">
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[#1a1614]">{farmer.name}</div>
                            {farmer.email && (
                              <div className="text-[11px] font-medium text-[#d77435] font-mono tracking-tight">{farmer.email}</div>
                            )}
                            <div className="font-mono text-[10px] text-[#989693]">ID #{farmer.id}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center space-x-1 text-[#1a1614] text-xs font-medium">
                              <MapPin size={12} className="text-[#d77435]" />
                              <span>{farmer.district || 'N/A'}, {farmer.state}</span>
                            </div>
                            {farmer.village && (
                              <div className="text-[11px] text-[#66635f]">{farmer.village}</div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#1a1614]">
                            <span className="font-semibold">{farmer.crop_type}</span>
                            <span className="text-[#66635f]"> · {farmer.land_size} Acres</span>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <span className="px-2 py-0.5 rounded-full bg-[#f4f1ea] text-[#1a1614] border border-[#e5dfd3] text-[11px] font-medium mr-1.5">
                              {farmer.category || 'General'}
                            </span>
                            <span className="font-mono text-[#66635f] text-[11px]">₹{farmer.annual_income?.toLocaleString?.() || farmer.annual_income}/yr</span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full font-mono text-[11px] font-medium ${
                              status === 'Approved'
                                ? 'bg-emerald-50 text-[#2d6a4f] border border-emerald-200'
                                : 'bg-[#fdf4ee] text-[#d77435] border border-[#d77435]/30'
                            }`}>
                              {status === 'Approved' ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                              <span>{status}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right space-x-2">
                            {farmer.email && (
                              <button
                                onClick={() => handleSendTestEmail(farmer.email, farmer.name, farmer.id)}
                                disabled={sendingEmailForId === farmer.id}
                                className="text-xs bg-[#faf8f3] hover:bg-[#f4f1ea] text-[#1a1614] border border-[#e5dfd3] font-medium px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer inline-flex items-center space-x-1 disabled:opacity-50"
                                title="Dispatch test scheme alert email"
                              >
                                <Mail size={12} className={`text-[#d77435] ${sendingEmailForId === farmer.id ? 'animate-bounce' : ''}`} />
                                <span>{sendingEmailForId === farmer.id ? 'Sending...' : 'Email Alert'}</span>
                              </button>
                            )}
                            {status !== 'Approved' && (
                              <button
                                onClick={() => handleFarmerStatus(farmer.id, 'Approved')}
                                className="text-xs bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] font-medium px-2.5 py-1.5 rounded-full transition-colors cursor-pointer inline-flex items-center space-x-1"
                                title="Approve account"
                              >
                                <Check size={12} className="text-emerald-400" />
                                <span>Approve</span>
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteFarmer(farmer.id, farmer.name)}
                              className="text-xs bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 hover:border-rose-300 font-medium px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer inline-flex items-center space-x-1"
                              title="Delete farmer account"
                            >
                              <Trash2 size={12} />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
      </div>

      {/* Real Email Notification Dispatch Audit Log */}
      <div className="glass-panel p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-dashed border-[#e5dfd3] pb-3">
          <div className="flex items-center space-x-2">
            <Mail size={17} className="text-[#d77435]" />
            <h2 className="font-mono text-xs font-medium text-[#1a1614] uppercase tracking-[0.1em]">
              03 · Email Notification Dispatch Audit ({notificationLogs.length})
            </h2>
          </div>
          <button
            onClick={loadNotificationLogs}
            className="text-xs font-medium text-[#d77435] hover:underline flex items-center space-x-1 cursor-pointer"
          >
            <RefreshCw size={12} />
            <span>Refresh Mail Logs</span>
          </button>
        </div>

        {notificationLogs.length === 0 ? (
          <div className="text-center py-8 text-[#66635f] text-xs italic bg-[#faf8f3] rounded-xl border border-dashed border-[#e5dfd3]">
            No email notifications sent yet. Click "Email Alert" on any farmer above or "Email Dossier" in the Farmer Portal to test live dispatch.
          </div>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {notificationLogs.map((log) => (
              <div key={log.id} className="p-3 bg-[#faf8f3] rounded-xl border border-[#e5dfd3] text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-[#1a1614]">{log.recipientName}</span>
                    <span className="text-[#66635f] font-mono text-[11px]">&lt;{log.recipientEmail}&gt;</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#2d6a4f] border border-emerald-200 font-mono text-[10px] font-medium">
                      {log.status || 'Delivered'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#66635f]">{log.subject}</div>
                </div>

                <div className="flex items-center space-x-3 shrink-0">
                  <span className="font-mono text-[10px] text-[#989693]">{log.timeFormatted || log.timestamp}</span>
                  {log.previewUrl && (
                    <a
                      href={log.previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] rounded-full text-[11px] font-medium flex items-center space-x-1 transition-colors"
                      title="Open rendered HTML email in web browser"
                    >
                      <span>View Demo Email</span>
                      <ExternalLink size={11} className="text-[#d77435]" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live "AI vs Traditional Database Query" Comparative Demonstration Section */}
      <div id="ai-benchmark-section" className="scroll-mt-6">
        <AIvsSQLBenchmark />
      </div>

    </div>
  );
};

export default AdminDashboard;
