import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Briefcase, LogOut, PlusCircle, MessageSquare, CheckCircle, BarChart2, Menu, X, Trash2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import logoImg from '@/assets/images/logo.png';
import { UserDetails } from './UserDetails';
import { cn } from '@/utils/cn';

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'users' | 'jobs' | 'contact' | 'config'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [contactRequests, setContactRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const filteredUsers = users.filter(u => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (u.name && u.name.toLowerCase().includes(q)) || (u.email && u.email.toLowerCase().includes(q));
  });

  // Config form state
  const [configForm, setConfigForm] = useState({
    resume: { groqApiKey: '', model: 'llama-3.3-70b-versatile' },
    vguard: { openaiApiKey: '', geminiApiKey: '', ttsApiKey: '', groqSttApiKey: '', activeAi: 'groq', model: 'llama-3.3-70b-versatile' },
    webgl: { groqApiKey: '', model: 'llama-3.3-70b-versatile' },
    careerCoach: { groqApiKey: '', model: 'llama-3.3-70b-versatile' }
  });
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [testResult, setTestResult] = useState<{[key: string]: {loading: boolean, message: string, success: boolean}}>({});

  const testKey = async (key: string, type: string, label: string) => {
    if (!key || !key.trim()) {
      setTestResult(prev => ({...prev, [label]: {loading: false, message: '⚠️ Key is empty!', success: false}}));
      return;
    }
    setTestResult(prev => ({...prev, [label]: {loading: true, message: 'Testing...', success: false}}));
    try {
      const res = await fetch('/api/config/test-key', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({apiKey: key, type})
      });
      const data = await res.json();
      setTestResult(prev => ({...prev, [label]: {loading: false, message: data.message, success: data.success}}));
    } catch {
      setTestResult(prev => ({...prev, [label]: {loading: false, message: '❌ Connection failed', success: false}}));
    }
  };

  // Job form state
  const [jobForm, setJobForm] = useState({
    title: '', company: '', location: '', employmentType: 'Full-time',
    experienceRequired: '', salaryRange: '', shortDescription: '', skills: ''
  });

  useEffect(() => {
    // Check auth
    if (localStorage.getItem('isAdminAuthenticated') !== 'true') {
      navigate('/admin');
      return;
    }

    // Fetch users
    fetchUsers();
  }, [navigate]);

  useEffect(() => {
    if (activeTab === 'contact') {
      fetchContacts();
    } else if (activeTab === 'config') {
      fetchConfig();
    }
  }, [activeTab]);

  const fetchConfig = async () => {
    try {
      setLoadingConfig(true);
      const res = await fetch('/api/config');
      const data = await res.json();
      if (res.ok) {
        setConfigForm({
          resume: {
            groqApiKey: data.resume?.groqApiKey || '',
            model: data.resume?.model || 'llama-3.3-70b-versatile'
          },
          vguard: {
            openaiApiKey: data.vguard?.openaiApiKey || '',
            geminiApiKey: data.vguard?.geminiApiKey || '',
            ttsApiKey: data.vguard?.ttsApiKey || '',
            groqSttApiKey: data.vguard?.groqSttApiKey || '',
            activeAi: data.vguard?.activeAi || 'groq',
            model: data.vguard?.model || 'llama-3.3-70b-versatile'
          },
          webgl: {
            groqApiKey: data.webgl?.groqApiKey || '',
            model: data.webgl?.model || 'llama-3.3-70b-versatile'
          },
          careerCoach: {
            groqApiKey: data.careerCoach?.groqApiKey || '',
            model: data.careerCoach?.model || 'llama-3.3-70b-versatile'
          }
        });
      }
    } catch (error) {
      console.error('Failed to fetch config', error);
    } finally {
      setLoadingConfig(false);
    }
  };

  const handleConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configForm)
      });
      if (res.ok) {
        alert('Configuration saved successfully! Changes apply immediately across all modules.');
      } else {
        alert('Failed to save config');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving config');
    }
  };

  const fetchContacts = async () => {
    try {
      setLoadingContacts(true);
      const res = await fetch('/api/contact');
      const data = await res.json();
      setContactRequests(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch contact requests', error);
    } finally {
      setLoadingContacts(false);
    }
  };

  const resolveContact = async (id: string) => {
    try {
      await fetch(`/api/contact/${id}`, { method: 'PUT' });
      fetchContacts();
    } catch (error) {
      console.error('Failed to resolve request', error);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/users');
      const data = await res.json();
      
      const normalized = (Array.isArray(data) ? data : []).map((u: any) => {
        // 1. Scale averageScore if it's on a 5-point scale (<= 5)
        const avg = Number(u.averageScore || 0);
        const finalAverage = (avg > 0 && avg <= 5) ? Math.round(avg * 20) : avg;

        return {
          ...u,
          averageScore: finalAverage,
          completedSubmodulesCount: u.completedSubmodulesCount || 0
        };
      });

      setUsers(normalized);
    } catch (error) {
      console.error('Failed to fetch users', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (e: React.MouseEvent, userId: string, userName: string) => {
    e.stopPropagation(); // Don't open user details
    if (!confirm(`Are you sure you want to delete "${userName}"?\n\nThis will permanently remove all their data including reports, interviews, and resumes!`)) {
      return;
    }
    try {
      const res = await fetch(`/api/users/${userId}`, { method: 'DELETE' });
      if (res.ok) {
        alert('User successfully deleted!');
        fetchUsers(); // Refresh list
      } else {
        const data = await res.json();
        alert('Delete failed: ' + (data.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Delete failed', error);
      alert('Failed to delete user');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('isAdminAuthenticated');
    navigate('/admin');
  };

  const handleJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const skillsArray = jobForm.skills.split(',').map(s => s.trim());
      const payload = { ...jobForm, skills: skillsArray };

      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        alert('Job successfully posted!');
        setJobForm({ title: '', company: '', location: '', employmentType: 'Full-time', experienceRequired: '', salaryRange: '', shortDescription: '', skills: '' });
      } else {
        alert('Failed to post job');
      }
    } catch (error) {
      console.error(error);
      alert('Error posting job');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1D1F4C] flex flex-col md:flex-row relative overflow-hidden">
      {/* Premium Background Pattern */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-[#FFD600]/5 rounded-full blur-[100px]" /> 
        <div className="absolute bottom-[-10%] left-[20%] w-[500px] h-[500px] bg-[#1D1F4C]/5 rounded-full blur-[100px]" /> 
        <div className="absolute inset-0 bg-[linear-gradient(rgba(29,31,76,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(29,31,76,0.03)_1px,transparent_1px)] bg-[size:30px_30px]" />
      </div>

      {/* Mobile Top Navigation */}
      <div className="md:hidden h-16 bg-[#1D1F4C] flex items-center justify-between px-4 sticky top-0 z-20 shadow-md w-full">
        <img src={logoImg} alt="TFG Logo" className="h-7 w-auto object-contain" />
        <button 
          onClick={() => setSidebarOpen(true)}
          className="text-white p-2 rounded-lg hover:bg-white/10 transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black/60 z-40 backdrop-blur-sm transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "w-[260px] bg-[#1D1F4C] shadow-2xl flex flex-col h-screen fixed left-0 top-0 z-50 overflow-hidden transition-transform duration-300 ease-in-out",
        sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <div className="absolute top-[-10%] left-[-10%] w-[300px] h-[300px] bg-[#FFD600] rounded-full blur-[100px]" />
        </div>

        <div className="h-16 md:h-24 flex items-center justify-between px-6 border-b border-white/10 relative z-10 shrink-0">
          <img src={logoImg} alt="TFG" className="h-8 md:h-9 w-auto object-contain" />
          <button 
            onClick={() => setSidebarOpen(false)} 
            className="md:hidden text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <nav className="flex-1 px-4 py-6 md:py-8 space-y-2 relative z-10 overflow-y-auto">
          <button 
            onClick={() => { setActiveTab('users'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 md:py-3.5 rounded-xl text-[14px] md:text-[15px] font-semibold transition-all duration-300 ${activeTab === 'users' ? 'bg-[#FFD600]/15 text-[#FFD600]' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <Users className="w-5 h-5" />
            User Management
          </button>
          
          <button 
            onClick={() => { setActiveTab('jobs'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 md:py-3.5 rounded-xl text-[14px] md:text-[15px] font-semibold transition-all duration-300 ${activeTab === 'jobs' ? 'bg-[#FFD600]/15 text-[#FFD600]' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <Briefcase className="w-5 h-5" />
            Post New Job
          </button>

          <button 
            onClick={() => { setActiveTab('contact'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 md:py-3.5 rounded-xl text-[14px] md:text-[15px] font-semibold transition-all duration-300 ${activeTab === 'contact' ? 'bg-[#FFD600]/15 text-[#FFD600]' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <MessageSquare className="w-5 h-5" />
            Contact Requests
          </button>

          <button 
            onClick={() => { setActiveTab('config'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 md:py-3.5 rounded-xl text-[14px] md:text-[15px] font-semibold transition-all duration-300 ${activeTab === 'config' ? 'bg-[#FFD600]/15 text-[#FFD600]' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}
          >
            <CheckCircle className="w-5 h-5" />
            API Config
          </button>
        </nav>

        <div className="p-4 md:p-6 border-t border-white/10 bg-black/10 relative z-10 shrink-0">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 md:py-3.5 text-[14px] md:text-[15px] font-semibold text-red-400 hover:bg-red-400/10 rounded-xl transition-colors text-left"
          >
            <LogOut className="w-5 h-5" />
            Secure Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-4 md:p-10 min-h-[calc(100vh-4rem)] md:min-h-screen md:ml-[260px] relative z-10 overflow-x-hidden">
        <div className="max-w-6xl mx-auto">
          {activeTab === 'users' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
              {selectedUserId ? (
                <UserDetails userId={selectedUserId} onBack={() => setSelectedUserId(null)} />
              ) : (
                <>
                  <div className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl md:text-[32px] font-extrabold text-[#1D1F4C] tracking-tight">Registered Users ({users.length})</h1>
                      <p className="text-sm md:text-base text-slate-500 font-medium mt-1">Manage and view detailed real-time activity for all platform users.</p>
                    </div>
                    <div className="w-full sm:w-72">
                      <input 
                        type="text"
                        placeholder="Search by name or email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#FFD600] outline-none shadow-sm text-[#1D1F4C]"
                      />
                    </div>
                  </div>
                  
                  {loading ? (
                    <div className="flex items-center justify-center h-40">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1D1F4C]"></div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                      {filteredUsers.map(user => (
                        <div 
                          key={user._id} 
                          onClick={() => setSelectedUserId(user._id)}
                          className="bg-white/90 backdrop-blur-xl border border-slate-200/80 shadow-[0_8px_30px_rgba(0,0,0,0.04)] rounded-2xl md:rounded-3xl p-5 md:p-6 hover:shadow-xl hover:border-[#1A4BFF]/50 transition-all duration-300 cursor-pointer group relative overflow-hidden flex flex-col justify-between"
                        >
                          <div className="absolute top-0 right-0 w-24 h-24 bg-[#FFD600]/10 rounded-bl-full -z-10 group-hover:scale-110 transition-transform duration-500"></div>
                          
                          <div>
                            <div className="flex justify-between items-start mb-4">
                              <div className="w-12 h-12 md:w-14 md:h-14 bg-[#1D1F4C] text-[#FFD600] rounded-xl md:rounded-2xl flex items-center justify-center text-xl md:text-2xl font-black group-hover:scale-105 transition-transform duration-300 shadow-sm">
                                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                              </div>
                              <div className="flex items-center gap-2">
                                {user.averageScore > 0 && (
                                  <span className="px-2.5 py-1 rounded-lg bg-green-50 text-green-700 border border-green-200 text-xs font-bold shadow-sm">
                                    {user.averageScore}% avg
                                  </span>
                                )}
                                <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-[#1A4BFF] group-hover:text-white transition-all shadow-sm">
                                  <BarChart2 className="w-4 h-4" />
                                </div>
                              </div>
                            </div>
                            
                            <h3 className="text-base md:text-lg font-extrabold text-[#1D1F4C] mb-0.5 truncate">{user.name || 'Unnamed User'}</h3>
                            <p className="text-xs text-slate-500 mb-4 truncate">{user.email}</p>
                            
                            {/* Stats Chips */}
                            <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                                <span className="block text-xs font-black text-[#1D1F4C]">{user.totalReports || 0}</span>
                                <span className="text-[10px] text-slate-400 font-bold uppercase">Reports</span>
                              </div>
                              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                                <span className="block text-xs font-black text-[#1D1F4C]">{user.completedSubmodulesCount || 0}</span>
                                <span className="text-[10px] text-slate-400 font-bold uppercase">Completed</span>
                              </div>
                              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                                <span className="block text-xs font-black text-[#1D1F4C]">{user.resumesCount || 0}</span>
                                <span className="text-[10px] text-slate-400 font-bold uppercase">Resumes</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                            <div className="text-[11px] text-slate-400 font-medium">
                              Joined {new Date(user.createdAt || Date.now()).toLocaleDateString()}
                            </div>
                            <button
                              onClick={(e) => handleDeleteUser(e, user._id, user.name || 'Unnamed User')}
                              className="w-8 h-8 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center text-red-400 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all duration-300 shadow-sm"
                              title="Delete User"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                      {filteredUsers.length === 0 && !loading && (
                         <div className="col-span-full py-12 text-center bg-white/70 backdrop-blur-xl rounded-3xl border border-white shadow-sm">
                            <p className="text-slate-500 font-medium">No users found matching your search.</p>
                         </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'jobs' && (
            <div className="max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="mb-6 md:mb-8">
                <h1 className="text-2xl md:text-[32px] font-extrabold text-[#1D1F4C] tracking-tight mb-1 md:mb-2">Post a New Job</h1>
                <p className="text-sm md:text-base text-slate-500 font-medium">Jobs posted here will instantly appear on the user's Career Coach page.</p>
              </div>
              
              <form onSubmit={handleJobSubmit} className="bg-white/70 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgba(0,0,0,0.04)] rounded-2xl md:rounded-3xl p-6 md:p-10 space-y-4 md:space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Job Title</label>
                    <input type="text" value={jobForm.title} onChange={e => setJobForm({...jobForm, title: e.target.value})} className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 focus:border-[#FFD600] outline-none text-[#1D1F4C] transition-all text-sm md:text-base" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Company Name</label>
                    <input type="text" value={jobForm.company} onChange={e => setJobForm({...jobForm, company: e.target.value})} className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 focus:border-[#FFD600] outline-none text-[#1D1F4C] transition-all text-sm md:text-base" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Location</label>
                    <input type="text" value={jobForm.location} onChange={e => setJobForm({...jobForm, location: e.target.value})} placeholder="e.g. Remote, Bangalore" className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 focus:border-[#FFD600] outline-none text-[#1D1F4C] transition-all text-sm md:text-base" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Salary Range</label>
                    <input type="text" value={jobForm.salaryRange} onChange={e => setJobForm({...jobForm, salaryRange: e.target.value})} placeholder="e.g. $50k - $80k" className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 focus:border-[#FFD600] outline-none text-[#1D1F4C] transition-all text-sm md:text-base" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Experience Required</label>
                    <input type="text" value={jobForm.experienceRequired} onChange={e => setJobForm({...jobForm, experienceRequired: e.target.value})} placeholder="e.g. 2-4 years" className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 focus:border-[#FFD600] outline-none text-[#1D1F4C] transition-all text-sm md:text-base" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Employment Type</label>
                    <select value={jobForm.employmentType} onChange={e => setJobForm({...jobForm, employmentType: e.target.value})} className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 focus:border-[#FFD600] outline-none text-[#1D1F4C] transition-all text-sm md:text-base">
                      <option>Full-time</option>
                      <option>Part-time</option>
                      <option>Contract</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Skills Required (comma separated)</label>
                  <input type="text" value={jobForm.skills} onChange={e => setJobForm({...jobForm, skills: e.target.value})} placeholder="React, Node, MongoDB" className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 focus:border-[#FFD600] outline-none text-[#1D1F4C] transition-all text-sm md:text-base" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Short Description</label>
                  <textarea rows={3} value={jobForm.shortDescription} onChange={e => setJobForm({...jobForm, shortDescription: e.target.value})} className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 focus:border-[#FFD600] outline-none text-[#1D1F4C] transition-all resize-none text-sm md:text-base" />
                </div>

                <Button type="submit" className="w-full bg-[#1D1F4C] hover:bg-[#2A2D6C] text-white font-bold py-3 md:py-4 text-base md:text-lg rounded-xl flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(29,31,76,0.2)]">
                  <PlusCircle size={24} />
                  Post Job
                </Button>
              </form>
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="mb-6 md:mb-8">
                <h1 className="text-2xl md:text-[32px] font-extrabold text-[#1D1F4C] tracking-tight">Contact Requests</h1>
                <p className="text-sm md:text-base text-slate-500 font-medium">Manage help center requests from users.</p>
              </div>
              
              {loadingContacts ? (
                <div className="flex items-center justify-center h-40">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1D1F4C]"></div>
                </div>
              ) : contactRequests.length === 0 ? (
                <div className="text-slate-500 py-12 text-center bg-white rounded-2xl border border-slate-100 shadow-sm font-medium">
                  No contact requests yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {contactRequests.map(req => (
                    <div key={req._id} className={`p-4 md:p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition-all ${req.status === 'resolved' ? 'bg-slate-50 border-slate-200' : 'bg-white border-[#1A4BFF]/20 hover:border-[#1A4BFF]/40 hover:shadow-md'}`}>
                      <div>
                        <div className="flex items-center gap-3 mb-1 md:mb-2">
                          <h3 className="font-bold text-base md:text-lg text-[#1D1F4C]">{req.userName}</h3>
                          {req.status === 'resolved' ? (
                            <span className="text-[10px] uppercase tracking-widest font-bold px-2 py-1 bg-green-100 text-green-700 rounded-md">Resolved</span>
                          ) : (
                            <span className="text-[10px] uppercase tracking-widest font-bold px-2 py-1 bg-amber-100 text-amber-700 rounded-md">Pending</span>
                          )}
                        </div>
                        <p className="text-xs md:text-sm text-slate-500">{req.userEmail}</p>
                        <p className="text-sm md:text-base text-slate-700 mt-2 md:mt-3 bg-white border rounded-xl p-3 md:p-4 shadow-sm italic">&quot;{req.message}&quot;</p>
                      </div>
                      
                      {req.status !== 'resolved' && (
                        <button 
                          onClick={() => resolveContact(req._id)}
                          className="w-full sm:w-auto shrink-0 bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 font-bold py-2 md:py-2.5 px-4 md:px-5 rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {activeTab === 'config' && (
            <div className="max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="mb-6 md:mb-8">
                <h1 className="text-2xl md:text-[32px] font-extrabold text-[#1D1F4C] tracking-tight mb-1 md:mb-2">API Configuration</h1>
                <p className="text-sm md:text-base text-slate-500 font-medium">Manage API keys and AI models globally without redeploying.</p>
              </div>

              {loadingConfig ? (
                <div className="flex items-center justify-center h-40">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1D1F4C]"></div>
                </div>
              ) : (
                <form onSubmit={handleConfigSubmit} className="space-y-6">
                  
                  {/* RESUME PARSER CARD */}
                  <div className="bg-white/70 backdrop-blur-xl border border-white shadow-xl shadow-black/5 rounded-3xl p-6 md:p-8">
                    <h3 className="text-xl font-bold text-[#1D1F4C] mb-4 flex items-center gap-2"><CheckCircle className="w-5 h-5 text-[#FFD600]"/> Resume Parser</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Groq API Key</label>
                        <div className="flex gap-2">
                          <input type="text" value={configForm.resume.groqApiKey} onChange={e => setConfigForm({...configForm, resume: {...configForm.resume, groqApiKey: e.target.value}})} placeholder="gsk_..." className="flex-1 px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 focus:border-[#FFD600] outline-none text-[#1D1F4C] transition-all" />
                          <button type="button" onClick={() => testKey(configForm.resume.groqApiKey, 'groq', 'resume')} className="px-4 py-3 bg-[#1D1F4C] text-white text-xs font-bold rounded-xl hover:bg-[#2A2D6C] transition-colors whitespace-nowrap">{testResult['resume']?.loading ? '⏳' : 'Test'}</button>
                        </div>
                        {testResult['resume'] && !testResult['resume'].loading && <p className={`text-xs mt-1 font-semibold ${testResult['resume'].success ? 'text-green-600' : 'text-red-500'}`}>{testResult['resume'].message}</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">LLM Model</label>
                        <select value={configForm.resume.model} onChange={e => setConfigForm({...configForm, resume: {...configForm.resume, model: e.target.value}})} className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 focus:border-[#FFD600] outline-none text-[#1D1F4C] transition-all">
                          <option value="llama-3.3-70b-versatile">Llama 3.3 70B Versatile (Recommended)</option>
                          <option value="llama-3.1-8b-instant">Llama 3.1 8B Instant</option>
                          <option value="mixtral-8x7b-32768">Mixtral 8x7b</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* V-GUARD CARD */}
                  <div className="bg-white/70 backdrop-blur-xl border border-white shadow-xl shadow-black/5 rounded-3xl p-6 md:p-8">
                    <h3 className="text-xl font-bold text-[#1D1F4C] mb-4 flex items-center gap-2"><CheckCircle className="w-5 h-5 text-[#FFD600]"/> V-Guard Avatar Config</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">OpenAI API Key (Text)</label>
                        <input type="text" value={configForm.vguard.openaiApiKey} onChange={e => setConfigForm({...configForm, vguard: {...configForm.vguard, openaiApiKey: e.target.value}})} placeholder="sk-..." className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 outline-none text-[#1D1F4C]" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Gemini API Key (Text)</label>
                        <div className="flex gap-2">
                          <input type="text" value={configForm.vguard.geminiApiKey} onChange={e => setConfigForm({...configForm, vguard: {...configForm.vguard, geminiApiKey: e.target.value}})} placeholder="AIza..." className="flex-1 px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 outline-none text-[#1D1F4C]" />
                          <button type="button" onClick={() => testKey(configForm.vguard.geminiApiKey, 'gemini', 'vguard-gemini')} className="px-4 py-3 bg-[#1D1F4C] text-white text-xs font-bold rounded-xl hover:bg-[#2A2D6C] transition-colors whitespace-nowrap">{testResult['vguard-gemini']?.loading ? '⏳' : 'Test'}</button>
                        </div>
                        {testResult['vguard-gemini'] && !testResult['vguard-gemini'].loading && <p className={`text-xs mt-1 font-semibold ${testResult['vguard-gemini'].success ? 'text-green-600' : 'text-red-500'}`}>{testResult['vguard-gemini'].message}</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Google TTS Key (Audio)</label>
                        <input type="text" value={configForm.vguard.ttsApiKey} onChange={e => setConfigForm({...configForm, vguard: {...configForm.vguard, ttsApiKey: e.target.value}})} placeholder="AIza..." className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 outline-none text-[#1D1F4C]" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Groq STT Key (Speech-To-Text)</label>
                        <div className="flex gap-2">
                          <input type="text" value={configForm.vguard.groqSttApiKey} onChange={e => setConfigForm({...configForm, vguard: {...configForm.vguard, groqSttApiKey: e.target.value}})} placeholder="gsk_..." className="flex-1 px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FFD600]/40 outline-none text-[#1D1F4C]" />
                          <button type="button" onClick={() => testKey(configForm.vguard.groqSttApiKey, 'groq', 'vguard-stt')} className="px-4 py-3 bg-[#1D1F4C] text-white text-xs font-bold rounded-xl hover:bg-[#2A2D6C] transition-colors whitespace-nowrap">{testResult['vguard-stt']?.loading ? '⏳' : 'Test'}</button>
                        </div>
                        {testResult['vguard-stt'] && !testResult['vguard-stt'].loading && <p className={`text-xs mt-1 font-semibold ${testResult['vguard-stt'].success ? 'text-green-600' : 'text-red-500'}`}>{testResult['vguard-stt'].message}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-6">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Active AI Brain</label>
                        <select value={configForm.vguard.activeAi} onChange={e => setConfigForm({...configForm, vguard: {...configForm.vguard, activeAi: e.target.value}})} className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 outline-none text-[#1D1F4C]">
                          <option value="groq">Groq (Default)</option>
                          <option value="gemini">Gemini</option>
                          <option value="openai">OpenAI</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Model for Active AI</label>
                        <input type="text" value={configForm.vguard.model} onChange={e => setConfigForm({...configForm, vguard: {...configForm.vguard, model: e.target.value}})} placeholder="e.g. gpt-4o-mini or gemini-2.0-flash" className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 outline-none text-[#1D1F4C]" />
                      </div>
                    </div>
                  </div>

                  {/* WEBGL CARD */}
                  <div className="bg-white/70 backdrop-blur-xl border border-white shadow-xl shadow-black/5 rounded-3xl p-6 md:p-8">
                    <h3 className="text-xl font-bold text-[#1D1F4C] mb-4 flex items-center gap-2"><CheckCircle className="w-5 h-5 text-[#FFD600]"/> Modules Config</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Groq API Key</label>
                        <div className="flex gap-2">
                          <input type="text" value={configForm.webgl.groqApiKey} onChange={e => setConfigForm({...configForm, webgl: {...configForm.webgl, groqApiKey: e.target.value}})} placeholder="gsk_..." className="flex-1 px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 outline-none text-[#1D1F4C]" />
                          <button type="button" onClick={() => testKey(configForm.webgl.groqApiKey, 'groq', 'webgl')} className="px-4 py-3 bg-[#1D1F4C] text-white text-xs font-bold rounded-xl hover:bg-[#2A2D6C] transition-colors whitespace-nowrap">{testResult['webgl']?.loading ? '⏳' : 'Test'}</button>
                        </div>
                        {testResult['webgl'] && !testResult['webgl'].loading && <p className={`text-xs mt-1 font-semibold ${testResult['webgl'].success ? 'text-green-600' : 'text-red-500'}`}>{testResult['webgl'].message}</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">LLM Model</label>
                        <select value={configForm.webgl.model} onChange={e => setConfigForm({...configForm, webgl: {...configForm.webgl, model: e.target.value}})} className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 outline-none text-[#1D1F4C]">
                          <option value="llama-3.3-70b-versatile">Llama 3.3 70B Versatile (Recommended)</option>
                          <option value="llama-3.1-8b-instant">Llama 3.1 8B Instant</option>
                          <option value="mixtral-8x7b-32768">Mixtral 8x7b</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* CAREER COACH CARD */}
                  <div className="bg-white/70 backdrop-blur-xl border border-white shadow-xl shadow-black/5 rounded-3xl p-6 md:p-8">
                    <h3 className="text-xl font-bold text-[#1D1F4C] mb-4 flex items-center gap-2"><CheckCircle className="w-5 h-5 text-[#FFD600]"/> Career Coach Config</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Groq API Key</label>
                        <div className="flex gap-2">
                          <input type="text" value={configForm.careerCoach.groqApiKey} onChange={e => setConfigForm({...configForm, careerCoach: {...configForm.careerCoach, groqApiKey: e.target.value}})} placeholder="gsk_..." className="flex-1 px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 outline-none text-[#1D1F4C]" />
                          <button type="button" onClick={() => testKey(configForm.careerCoach.groqApiKey, 'groq', 'careerCoach')} className="px-4 py-3 bg-[#1D1F4C] text-white text-xs font-bold rounded-xl hover:bg-[#2A2D6C] transition-colors whitespace-nowrap">{testResult['careerCoach']?.loading ? '⏳' : 'Test'}</button>
                        </div>
                        {testResult['careerCoach'] && !testResult['careerCoach'].loading && <p className={`text-xs mt-1 font-semibold ${testResult['careerCoach'].success ? 'text-green-600' : 'text-red-500'}`}>{testResult['careerCoach'].message}</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">LLM Model</label>
                        <select value={configForm.careerCoach.model} onChange={e => setConfigForm({...configForm, careerCoach: {...configForm.careerCoach, model: e.target.value}})} className="w-full px-4 py-3 bg-[#F8F9FA] border border-slate-200 rounded-xl focus:ring-2 outline-none text-[#1D1F4C]">
                          <option value="llama-3.3-70b-versatile">Llama 3.3 70B Versatile (Recommended)</option>
                          <option value="llama-3.1-8b-instant">Llama 3.1 8B Instant</option>
                          <option value="mixtral-8x7b-32768">Mixtral 8x7b</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 flex justify-end sticky bottom-4 z-20">
                    <Button type="submit" size="lg" className="px-10 py-6 text-lg font-bold shadow-2xl shadow-[#FFD600]/30 text-black border-2 border-white/50 backdrop-blur-lg rounded-2xl hover:scale-105 transition-transform duration-300">
                      Save All Configurations
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
