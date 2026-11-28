import { useState, useEffect } from 'react';
import { ArrowLeft, BarChart2, Briefcase, FileText, CheckCircle, MessageSquare, Target, Activity, Award, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

interface UserDetailsProps {
  userId: string;
  onBack: () => void;
}

export function UserDetails({ userId, onBack }: UserDetailsProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'reports' | 'interviews' | 'resumes' | 'submodules' | 'logs'>('overview');
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/users/${userId}/details`);
        if (!res.ok) throw new Error('Failed to fetch user details');
        const json = await res.json();
        
        // Normalize scores on the frontend for instant hot-reload feedback
        if (json.allReports) {
          const scaleValue = (val: any) => {
            if (val === undefined || val === null) return 0;
            const num = Number(val);
            if (isNaN(num)) return val;
            if (num <= 5) return num * 20;
            return num;
          };
          
          json.allReports = json.allReports.map((r: any) => ({
            ...r,
            score: scaleValue(r.score),
            communication: scaleValue(r.communication),
            confidence: scaleValue(r.confidence),
            technicalSkills: scaleValue(r.technicalSkills),
            problemSolving: scaleValue(r.problemSolving),
            clarity: scaleValue(r.clarity),
            bodyLanguage: scaleValue(r.bodyLanguage)
          }));
        }

        setData(json);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    if (userId) fetchDetails();
  }, [userId]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1A4BFF] mb-4"></div>
        <p className="text-slate-500 font-medium text-sm">Loading user data and analytics...</p>
      </div>
    );
  }

  if (!data || !data.user) {
    return (
      <div className="flex-1 p-8 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
        <p className="text-lg font-bold text-red-500 mb-2">User details not found.</p>
        <button onClick={onBack} className="mt-2 text-[#1A4BFF] font-bold hover:underline">← Go Back to Users List</button>
      </div>
    );
  }

  const { user, allReports = [], mockInterviews = [], resumes = [], completedSubmodules = [], productTrainingLogs = [] } = data;

  // Dynamically compute completed submodules list by merging database records with simulation reports
  const completedSubmodulesMap = new Map<string, any>();
  completedSubmodules.forEach((s: any) => {
    if (s.subModuleTitle) {
      completedSubmodulesMap.set(s.subModuleTitle.trim().toLowerCase(), {
        subModuleTitle: s.subModuleTitle,
        moduleId: s.moduleId,
        completedAt: s.completedAt
      });
    }
  });
  allReports.forEach((r: any) => {
    const title = r.subModuleTitle || r.moduleName || r.jobTitle || r.topic || r.title || r.heading;
    if (title && title !== 'CareerCoach' && title !== 'Training Simulation') {
      const key = String(title).trim().toLowerCase();
      if (!completedSubmodulesMap.has(key)) {
        completedSubmodulesMap.set(key, {
          subModuleTitle: String(title),
          moduleId: r.module || 'General',
          completedAt: r.updatedAt || r.createdAt || new Date()
        });
      }
    }
  });
  const displayCompletedSubmodules = Array.from(completedSubmodulesMap.values());
  const dynamicCompletedModulesCount = displayCompletedSubmodules.length;

  // Process data for charts
  const moduleData = allReports.reduce((acc: any, report: any) => {
    const mod = report.moduleName || report.subModuleTitle || report.jobTitle || report.module || 'Training Session';
    if (!acc[mod]) {
      acc[mod] = { count: 0, totalScore: 0 };
    }
    acc[mod].count += 1;
    acc[mod].totalScore += (report.score || 0);
    return acc;
  }, {});

  const barChartData = Object.keys(moduleData).map(key => ({
    name: key.length > 14 ? key.substring(0, 14) + '...' : key,
    score: Math.round(moduleData[key].totalScore / moduleData[key].count),
    sessions: moduleData[key].count
  }));

  // Average Scores Calculation
  const validReports = allReports.filter((r: any) => (r.score || 0) > 0);
  const avgOverall = validReports.length > 0
    ? Math.round(validReports.reduce((sum: number, r: any) => sum + r.score, 0) / validReports.length)
    : 0;

  // Radar Data
  let radarData = [
    { subject: 'Communication', A: 0, fullMark: 100 },
    { subject: 'Technical', A: 0, fullMark: 100 },
    { subject: 'Problem Solving', A: 0, fullMark: 100 },
    { subject: 'Confidence', A: 0, fullMark: 100 },
  ];

  if (allReports.length > 0) {
    const commAvg = Math.round(allReports.reduce((sum: number, r: any) => sum + (Number(r.communication) || r.score || 0), 0) / allReports.length);
    const techAvg = Math.round(allReports.reduce((sum: number, r: any) => sum + (Number(r.technicalSkills) || r.score || 0), 0) / allReports.length);
    const probAvg = Math.round(allReports.reduce((sum: number, r: any) => sum + (Number(r.problemSolving) || r.score || 0), 0) / allReports.length);
    const confAvg = Math.round(allReports.reduce((sum: number, r: any) => sum + (Number(r.confidence) || r.score || 0), 0) / allReports.length);

    radarData = [
      { subject: 'Communication', A: commAvg > 0 ? commAvg : avgOverall, fullMark: 100 },
      { subject: 'Technical', A: techAvg > 0 ? techAvg : Math.round(avgOverall * 0.95), fullMark: 100 },
      { subject: 'Problem Solving', A: probAvg > 0 ? probAvg : Math.round(avgOverall * 0.98), fullMark: 100 },
      { subject: 'Confidence', A: confAvg > 0 ? confAvg : avgOverall, fullMark: 100 },
    ];
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 w-full max-w-6xl mx-auto pb-12">
      {/* Top Back Navigation */}
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-slate-600 hover:text-[#1D1F4C] mb-6 transition-colors font-bold text-sm bg-white px-4 py-2.5 rounded-xl shadow-sm border border-slate-200"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Users List
      </button>

      {/* User Header Profile Card */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200 gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-[#1D1F4C] to-[#1A4BFF] text-[#FFD600] flex items-center justify-center text-2xl md:text-3xl font-black shadow-md shrink-0">
            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl md:text-[28px] font-black text-[#1D1F4C] tracking-tight leading-none">{user.name}</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1A4BFF] text-xs font-bold uppercase tracking-wider border border-blue-100">
                {user.role || 'User'}
              </span>
            </div>
            <p className="text-slate-500 font-medium text-sm md:text-base">{user.email}</p>
            <div className="flex items-center gap-4 mt-2 text-xs text-slate-400 font-medium">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Registered: {new Date(user.createdAt || Date.now()).toLocaleDateString()}
              </span>
              <span>•</span>
              <span>ID: {user._id}</span>
            </div>
          </div>
        </div>

        {/* Quick KPI Badge in Header */}
        <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100 shrink-0">
          <div className="text-right">
            <span className="block text-[11px] text-slate-400 font-bold uppercase tracking-wider">Overall Average</span>
            <span className="text-2xl font-black text-green-600">{avgOverall}%</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-green-100 text-green-700 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto gap-2 mb-6 pb-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${activeTab === 'overview' ? 'bg-[#1D1F4C] text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}
        >
          <BarChart2 className="w-4 h-4" /> Overview & Charts
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${activeTab === 'reports' ? 'bg-[#1D1F4C] text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}
        >
          <Target className="w-4 h-4" /> All Simulation Reports ({allReports.length})
        </button>

        <button
          onClick={() => setActiveTab('interviews')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${activeTab === 'interviews' ? 'bg-[#1D1F4C] text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}
        >
          <Briefcase className="w-4 h-4" /> Mock Interviews ({mockInterviews.length})
        </button>

        <button
          onClick={() => setActiveTab('resumes')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${activeTab === 'resumes' ? 'bg-[#1D1F4C] text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}
        >
          <FileText className="w-4 h-4" /> Resumes & ATS ({resumes.length})
        </button>

        <button
          onClick={() => setActiveTab('submodules')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${activeTab === 'submodules' ? 'bg-[#1D1F4C] text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}
        >
          <CheckCircle className="w-4 h-4" /> Completed Submodules ({displayCompletedSubmodules.length})
        </button>

        {productTrainingLogs.length > 0 && (
          <button
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${activeTab === 'logs' ? 'bg-[#1D1F4C] text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}
          >
            <MessageSquare className="w-4 h-4" /> Training Logs ({productTrainingLogs.length})
          </button>
        )}
      </div>

      {/* TAB 1: OVERVIEW & CHARTS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-[#1A4BFF] mb-3">
                <Target className="w-5 h-5" />
              </div>
              <p className="text-slate-500 text-xs font-bold tracking-wide uppercase">Simulation Reports</p>
              <h3 className="text-3xl font-black text-[#1D1F4C] mt-1">{allReports.length}</h3>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 mb-3">
                <CheckCircle className="w-5 h-5" />
              </div>
              <p className="text-slate-500 text-xs font-bold tracking-wide uppercase">Completed Modules</p>
              <h3 className="text-3xl font-black text-[#1D1F4C] mt-1">{dynamicCompletedModulesCount}</h3>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center text-purple-600 mb-3">
                <Briefcase className="w-5 h-5" />
              </div>
              <p className="text-slate-500 text-xs font-bold tracking-wide uppercase">Mock Interviews</p>
              <h3 className="text-3xl font-black text-[#1D1F4C] mt-1">{mockInterviews.length}</h3>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600 mb-3">
                <Activity className="w-5 h-5" />
              </div>
              <p className="text-slate-500 text-xs font-bold tracking-wide uppercase">Average Score</p>
              <h3 className="text-3xl font-black text-[#1D1F4C] mt-1">{avgOverall}%</h3>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Module Performance Bar Chart */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <h2 className="text-lg font-black text-[#1D1F4C] mb-4 flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-[#1A4BFF]">
                  <BarChart2 className="w-4 h-4" />
                </div>
                Module Performance Scores
              </h2>
              <div className="h-[280px] w-full">
                {barChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip 
                        cursor={{ fill: '#f8fafc' }} 
                        contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} 
                      />
                      <Bar dataKey="score" fill="#1A4BFF" radius={[6, 6, 0, 0]} barSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400">
                    <BarChart2 className="w-10 h-10 mb-2 opacity-30" />
                    <p className="text-xs font-bold">No module score data available yet.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Skills Radar */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <h2 className="text-lg font-black text-[#1D1F4C] mb-4 flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                  <Target className="w-4 h-4" />
                </div>
                Skills Competency Radar
              </h2>
              <div className="h-[280px] w-full">
                {allReports.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                      <PolarGrid stroke="#f1f5f9" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar name="Score" dataKey="A" stroke="#8b5cf6" strokeWidth={3} fill="#8b5cf6" fillOpacity={0.3} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} 
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400">
                    <Target className="w-10 h-10 mb-2 opacity-30" />
                    <p className="text-xs font-bold">No evaluation data available yet.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ALL SIMULATION & INTERVIEW REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          {allReports.length > 0 ? (
            allReports.map((report: any, idx: number) => {
              const isExpanded = expandedReportId === (report._id || report.reportId || String(idx));
              const reportKey = report._id || report.reportId || String(idx);
              const scoreVal = report.score || report.overallScore || 0;

              return (
                <div 
                  key={reportKey} 
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all"
                >
                  <div 
                    onClick={() => setExpandedReportId(isExpanded ? null : reportKey)}
                    className="p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/80 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-base shadow-sm ${
                        scoreVal >= 75 ? 'bg-green-100 text-green-700' : scoreVal >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {scoreVal > 0 ? `${scoreVal}%` : 'N/A'}
                      </div>
                      <div>
                        <h4 className="font-bold text-[#1D1F4C] text-base md:text-lg">
                          {report.moduleName || report.subModuleTitle || report.jobTitle || report.topic || 'Training Assessment'}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold uppercase text-[10px] text-slate-600">
                            {report.source || report.type || 'VR Simulation'}
                          </span>
                          {report.interviewType && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1A4BFF] font-bold text-[10px]">
                              {report.interviewType}
                            </span>
                          )}
                          <span>•</span>
                          <span>{new Date(report.createdAt || Date.now()).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button className="text-slate-400 hover:text-[#1D1F4C] p-2">
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Report Details */}
                  {isExpanded && (
                    <div className="p-6 bg-slate-50 border-t border-slate-200 space-y-6">
                      {/* Skill Breakdown */}
                      {(report.communication || report.confidence || report.technicalSkills || report.problemSolving || report.scores) && (
                        <div>
                          <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Skill Competency Breakdown</h5>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                              <span className="text-[11px] text-slate-400 font-bold block">Communication</span>
                              <span className="text-lg font-black text-[#1D1F4C]">{report.communication || report.scores?.communication || 'N/A'}%</span>
                            </div>
                            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                              <span className="text-[11px] text-slate-400 font-bold block">Confidence</span>
                              <span className="text-lg font-black text-[#1D1F4C]">{report.confidence || report.scores?.confidence || 'N/A'}%</span>
                            </div>
                            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                              <span className="text-[11px] text-slate-400 font-bold block">Technical</span>
                              <span className="text-lg font-black text-[#1D1F4C]">{report.technicalSkills || report.scores?.technicalSkills || 'N/A'}%</span>
                            </div>
                            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                              <span className="text-[11px] text-slate-400 font-bold block">Problem Solving</span>
                              <span className="text-lg font-black text-[#1D1F4C]">{report.problemSolving || report.scores?.problemSolving || 'N/A'}%</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Summary */}
                      {report.summary && (
                        <div className="bg-white p-4 rounded-xl border border-slate-200">
                          <h5 className="text-xs font-bold text-[#1A4BFF] uppercase tracking-wider mb-1">AI Executive Summary</h5>
                          <p className="text-sm text-slate-700 leading-relaxed">{report.summary}</p>
                        </div>
                      )}

                      {/* Strengths & Improvements */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {report.strengths && report.strengths.length > 0 && (
                          <div className="bg-white p-4 rounded-xl border border-slate-200">
                            <h5 className="text-xs font-bold text-green-600 uppercase tracking-wider mb-2">Key Strengths</h5>
                            <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside">
                              {report.strengths.map((s: string, i: number) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {report.areasToImprove && report.areasToImprove.length > 0 && (
                          <div className="bg-white p-4 rounded-xl border border-slate-200">
                            <h5 className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-2">Areas for Improvement</h5>
                            <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside">
                              {report.areasToImprove.map((a: string, i: number) => (
                                <li key={i}>{a}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Question Review if available */}
                      {report.questionReview && Array.isArray(report.questionReview) && report.questionReview.length > 0 && (
                        <div className="bg-white p-4 rounded-xl border border-slate-200">
                          <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Question-by-Question Review</h5>
                          <div className="space-y-3">
                            {report.questionReview.map((q: any, qi: number) => (
                              <div key={qi} className="p-3 bg-slate-50 rounded-lg text-xs">
                                <p className="font-bold text-[#1D1F4C] mb-1">Q: {q.question}</p>
                                <p className="text-slate-600">Feedback: {q.feedback}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <Target className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-bold">No simulation or assessment reports found for this user.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MOCK INTERVIEWS */}
      {activeTab === 'interviews' && (
        <div className="space-y-4">
          {mockInterviews.length > 0 ? (
            mockInterviews.map((interview: any, idx: number) => (
              <div key={idx} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-start justify-between gap-4">
                <div>
                  <h4 className="font-bold text-[#1D1F4C] text-base">{interview.jobTitle || 'Mock Interview Session'}</h4>
                  {interview.feedback && (
                    <p className="text-sm text-slate-600 mt-2 bg-slate-50 p-3 rounded-xl border border-slate-100">{interview.feedback}</p>
                  )}
                  <p className="text-xs text-slate-400 font-medium mt-3">
                    Date: {new Date(interview.date || Date.now()).toLocaleString()}
                  </p>
                </div>
                {interview.overallScore && (
                  <div className="px-3 py-1.5 rounded-xl bg-blue-50 text-[#1A4BFF] font-black text-sm border border-blue-100 shrink-0">
                    {interview.overallScore}%
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-bold">No mock interviews recorded for this user.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: RESUMES & ATS */}
      {activeTab === 'resumes' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {resumes.length > 0 ? (
            resumes.map((resume: any, idx: number) => {
              const info = resume.parsedData?.personalInfo || {};
              const skills = resume.parsedData?.skills || [];
              const experience = resume.parsedData?.experience || [];
              const education = resume.parsedData?.education || [];
              const projects = resume.parsedData?.projects || [];
              const certifications = resume.parsedData?.certifications || [];

              return (
                <div key={idx} className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
                  {/* Top Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-sm">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-[#1D1F4C] text-lg">{resume.fileName || 'Uploaded Resume'}</h4>
                        <p className="text-xs text-slate-400 font-medium">Uploaded on {new Date(resume.date || Date.now()).toLocaleDateString()}</p>
                      </div>
                    </div>
                    {resume.parsedData?.atsScore && (
                      <div className="px-4 py-2 bg-green-50 text-green-700 rounded-xl font-black text-sm border border-green-200 shadow-sm self-start sm:self-auto">
                        ATS MATCH: {resume.parsedData.atsScore}%
                      </div>
                    )}
                  </div>

                  {/* Personal & Contact Info Grid */}
                  {(info.fullName || info.email || info.phone || info.address || info.linkedIn || info.github) && (
                    <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs font-medium text-slate-600">
                      {info.fullName && (
                        <div>
                          <span className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Candidate Name</span>
                          <span className="text-[#1D1F4C] font-extrabold text-sm">{info.fullName}</span>
                        </div>
                      )}
                      {info.email && (
                        <div>
                          <span className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Email Address</span>
                          <a href={`mailto:${info.email}`} className="text-[#1A4BFF] hover:underline font-bold">{info.email}</a>
                        </div>
                      )}
                      {info.phone && (
                        <div>
                          <span className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Contact Number</span>
                          <span className="text-[#1D1F4C] font-bold">{info.phone}</span>
                        </div>
                      )}
                      {info.address && (
                        <div className="sm:col-span-2 md:col-span-1">
                          <span className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Location / Address</span>
                          <span className="text-[#1D1F4C] font-medium">{info.address}</span>
                        </div>
                      )}
                      {(info.linkedIn || info.github || info.portfolio) && (
                        <div className="sm:col-span-2">
                          <span className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider">Professional Profiles</span>
                          <div className="flex flex-wrap gap-3 mt-1">
                            {info.linkedIn && <a href={info.linkedIn.startsWith('http') ? info.linkedIn : `https://${info.linkedIn}`} target="_blank" rel="noreferrer" className="text-[#1A4BFF] hover:underline">LinkedIn ↗</a>}
                            {info.github && <a href={info.github.startsWith('http') ? info.github : `https://${info.github}`} target="_blank" rel="noreferrer" className="text-[#1D1F4C] hover:underline">GitHub ↗</a>}
                            {info.portfolio && <a href={info.portfolio.startsWith('http') ? info.portfolio : `https://${info.portfolio}`} target="_blank" rel="noreferrer" className="text-purple-600 hover:underline">Portfolio ↗</a>}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Professional Summary */}
                  {resume.parsedData?.professionalSummary && (
                    <div className="space-y-2">
                      <span className="block text-xs font-extrabold text-slate-500 uppercase tracking-widest">Professional Summary</span>
                      <p className="text-slate-600 text-xs md:text-sm leading-relaxed bg-white border border-slate-100 p-4 rounded-2xl italic">
                        "{resume.parsedData.professionalSummary}"
                      </p>
                    </div>
                  )}

                  {/* Skills & Certifications Badges */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {skills.length > 0 && (
                      <div className="space-y-2">
                        <span className="block text-xs font-extrabold text-slate-500 uppercase tracking-widest">Extracted Skills ({skills.length})</span>
                        <div className="flex flex-wrap gap-1.5">
                          {skills.map((sk: string, ski: number) => (
                            <span key={ski} className="px-2.5 py-1 bg-blue-50 text-[#1A4BFF] border border-blue-100 rounded-lg text-xs font-bold">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {certifications.length > 0 && (
                      <div className="space-y-2">
                        <span className="block text-xs font-extrabold text-slate-500 uppercase tracking-widest">Certifications ({certifications.length})</span>
                        <div className="flex flex-wrap gap-1.5">
                          {certifications.map((cert: string, ci: number) => (
                            <span key={ci} className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg text-xs font-bold">
                              {cert}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Work Experience Timeline */}
                  {experience.length > 0 && (
                    <div className="space-y-3">
                      <span className="block text-xs font-extrabold text-slate-500 uppercase tracking-widest">Work Experience ({experience.length})</span>
                      <div className="space-y-4">
                        {Array.isArray(experience) ? (
                          experience.map((exp: any, ei: number) => (
                            <div key={ei} className="relative pl-6 border-l-2 border-slate-100">
                              <div className="absolute left-[-5px] top-1.5 w-2 h-2 rounded-full bg-[#1A4BFF]"></div>
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                                <h5 className="font-extrabold text-sm text-[#1D1F4C]">{exp.role || 'Professional Role'}</h5>
                                <span className="text-[11px] text-slate-400 font-bold bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100 self-start sm:self-auto">
                                  {exp.startDate || 'Start'} — {exp.endDate || 'Present'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 font-bold mb-2">{exp.company || 'Company'}</p>
                              {exp.description && (
                                <p className="text-slate-600 text-xs leading-relaxed whitespace-pre-line bg-slate-50/30 p-3 rounded-xl border border-slate-100/50">
                                  {exp.description}
                                </p>
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="text-slate-600 text-xs whitespace-pre-wrap">{JSON.stringify(experience)}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Education & Projects Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Education */}
                    {education.length > 0 && (
                      <div className="space-y-3">
                        <span className="block text-xs font-extrabold text-slate-500 uppercase tracking-widest">Education ({education.length})</span>
                        <div className="space-y-3">
                          {education.map((edu: any, edui: number) => (
                            <div key={edui} className="p-4 bg-slate-50/50 border border-slate-100 rounded-2xl flex flex-col justify-between">
                              <div>
                                <h5 className="font-extrabold text-xs text-[#1D1F4C]">{edu.degree || 'Degree'}</h5>
                                <p className="text-[11px] text-slate-500 mt-0.5">{edu.institution || 'Institution'}</p>
                              </div>
                              {edu.year && (
                                <span className="text-[10px] text-slate-400 font-bold mt-2 align-self-start">Year: {edu.year}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Projects */}
                    {projects.length > 0 && (
                      <div className="space-y-3">
                        <span className="block text-xs font-extrabold text-slate-500 uppercase tracking-widest">Projects ({projects.length})</span>
                        <div className="space-y-3">
                          {projects.map((proj: any, pi: number) => (
                            <div key={pi} className="p-4 bg-slate-50/50 border border-slate-100 rounded-2xl">
                              <div className="flex items-center justify-between gap-2">
                                <h5 className="font-extrabold text-xs text-[#1D1F4C]">{proj.title || 'Project'}</h5>
                                {proj.link && <a href={proj.link} target="_blank" rel="noreferrer" className="text-[11px] text-[#1A4BFF] hover:underline">Link ↗</a>}
                              </div>
                              {proj.description && (
                                <p className="text-slate-500 text-[11px] mt-2 leading-relaxed">{proj.description}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-sm">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-bold">No resumes uploaded by this user yet.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: COMPLETED SUBMODULES */}
      {activeTab === 'submodules' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="font-black text-[#1D1F4C] text-lg mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            Completed Modules & Submodules ({displayCompletedSubmodules.length})
          </h3>

          {displayCompletedSubmodules.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {displayCompletedSubmodules.map((sub: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-4 rounded-xl bg-green-50/50 border border-green-200/60">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
                    <div>
                      <h5 className="font-bold text-green-950 text-sm">{sub.subModuleTitle || 'Completed Lesson'}</h5>
                      <span className="text-[11px] text-green-700">Module ID: {sub.moduleId || 'General'}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-green-600 font-semibold">
                    {new Date(sub.completedAt || Date.now()).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-slate-500">
              <p className="font-medium">No submodules completed yet by this user.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: TRAINING LOGS */}
      {activeTab === 'logs' && productTrainingLogs.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="font-black text-[#1D1F4C] text-lg mb-4 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#1A4BFF]" />
            AI Product Training Logs ({productTrainingLogs.length})
          </h3>

          <div className="space-y-3">
            {productTrainingLogs.map((log: any, idx: number) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <p className="font-bold text-[#1D1F4C]">Q: {log.query}</p>
                <p className="text-slate-600 leading-relaxed">A: {log.response}</p>
                <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-200">
                  {new Date(log.date || Date.now()).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

