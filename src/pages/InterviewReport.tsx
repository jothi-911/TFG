import { useState, useEffect } from 'react';
import { Download, Loader2, AlertCircle, ArrowLeft, Briefcase, Calendar, Target, MessageSquare, Brain, Lightbulb, TrendingUp, CheckCircle2, XCircle } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '@/services/api';
import { useAuth } from '@/hooks/useAuth';

export function InterviewReport() {
  const navigate = useNavigate();
  const { reportId } = useParams();
  const { user } = useAuth();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchReport = async () => {
      try {
        if (reportId) {
          const response = await api.get(`/reports/${reportId}`);
          setReport(response.data);
        } else {
          const response = await api.get('/reports');
          if (response.data && response.data.length > 0) {
            const careerReports = response.data.filter((r: any) => r.module === 'CareerCoach' || r.source === 'Unity' || r.jobTitle);
            if (careerReports.length > 0) {
              setReport(careerReports[careerReports.length - 1]);
            } else {
              setError('No Career Coach reports found yet.');
            }
          } else {
            setError('No reports found yet. Please complete an interview first.');
          }
        }
      } catch (err: any) {
        setError('Failed to load report. Please try again.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchReport();
  }, [reportId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F4F6FB]">
        <Loader2 className="w-10 h-10 text-[#FFD600] animate-spin mb-4" />
        <p className="text-[#1D1F4C] font-medium">Loading your AI Interview Report...</p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F4F6FB] p-10">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-[#1D1F4C] mb-2">Report Unavailable</h2>
        <p className="text-slate-600 mb-6">{error}</p>
        <button 
          onClick={() => navigate('/dashboard/career-coach')}
          className="bg-[#1D1F4C] text-white px-6 py-3 rounded-xl font-bold"
        >
          Go Back to Career Coach
        </button>
      </div>
    );
  }

  // === Extract data flexibly from whatever Unity sends ===
  const jobTitle = report.jobTitle || report.appliedRole || report.JobTitle || 'Mock Interview';
  const interviewType = report.interviewType || report.InterviewType || 'AI Mock Interview';
  const dateStr = new Date(report.createdAt || report.updatedAt || report.generatedAt || Date.now()).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  const comm = report.scores?.communication || report.communication || report.Communication || 0;
  const conf = report.scores?.confidence || report.confidence || report.Confidence || 0;
  const tech = report.scores?.technicalSkills || report.technicalSkills || report.TechnicalSkills || 0;
  const ps = report.scores?.problemSolving || report.problemSolving || report.ProblemSolving || 0;

  // Scores - check multiple possible field structures
  const scores = {
    overall: report.overallScore || report.scores?.overall || report.overall || Math.round((comm + conf + tech + ps) / 4),
    communication: comm,
    confidence: conf,
    technicalSkills: tech,
    problemSolving: ps,
  };

  // Strengths & Areas to improve
  const strengths: string[] = report.strengths || report.Strengths || [];
  const areasToImprove: string[] = report.areasToImprove || report.AreasToImprove || report.areas_to_improve || [];
  
  // Summary
  const summary = report.summary || report.Summary || report.feedback || '';

  // Question Review
  const questionReview: any[] = report.questionReview || report.QuestionReview || [];

  // Score color helpers
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-500';
    if (score >= 60) return 'text-amber-500';
    return 'text-red-400';
  };

  const getScoreBgGradient = (score: number) => {
    if (score >= 80) return 'from-emerald-50 to-emerald-100/50 border-emerald-200';
    if (score >= 60) return 'from-amber-50 to-amber-100/50 border-amber-200';
    return 'from-red-50 to-red-100/50 border-red-200';
  };


  return (
    <div className="min-h-screen bg-[#F4F6FB] pb-10">
      {/* Top Bar */}
      <div className="px-10 py-6 flex items-center justify-between">
        <button
          onClick={() => navigate('/dashboard/career-coach/reports')}
          className="flex items-center gap-2 text-slate-500 hover:text-[#1D1F4C] transition-colors text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Reports
        </button>
        <button 
          onClick={() => window.print()}
          className="flex items-center gap-2 bg-[#1D1F4C] text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-[#2a2d62] transition-colors"
        >
          <Download className="w-4 h-4" /> Download PDF
        </button>
      </div>

      <div className="max-w-[1100px] mx-auto px-6">
        {/* Header Card */}
        <div className="bg-[#1D1F4C] rounded-2xl p-8 mb-6 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#FFD600]/10 rounded-full blur-[80px]" />
          <div className="relative z-10 flex items-center gap-6">
            <div className="w-20 h-20 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20">
              <Briefcase className="w-9 h-9 text-[#FFD600]" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold mb-1">{user?.name || 'Candidate'}</h1>
              <div className="flex items-center gap-4 text-white/70 text-sm">
                <span className="flex items-center gap-1.5">
                  <Target className="w-4 h-4" /> {jobTitle}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" /> {dateStr}
                </span>
              </div>
              <div className="mt-2">
                <span className="text-xs px-3 py-1 rounded-full bg-[#FFD600]/20 text-[#FFD600] font-semibold">
                  {interviewType}
                </span>
              </div>
            </div>
          </div>
        </div>


        {/* Score Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Communication', value: scores.communication, icon: MessageSquare },
            { label: 'Confidence', value: scores.confidence, icon: TrendingUp },
            { label: 'Technical Skills', value: scores.technicalSkills, icon: Brain },
            { label: 'Problem Solving', value: scores.problemSolving, icon: Lightbulb },
          ].map(item => (
            <div key={item.label} className={`bg-gradient-to-br ${getScoreBgGradient(item.value)} border rounded-2xl p-5 text-center`}>
              <item.icon className={`w-6 h-6 mx-auto mb-2 ${getScoreColor(item.value)}`} />
              <div className={`text-3xl font-bold mb-1 ${getScoreColor(item.value)}`}>{item.value}%</div>
              <div className="text-slate-500 text-xs font-semibold">{item.label}</div>
            </div>
          ))}
        </div>

        {/* Strengths & Areas to Improve */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Strengths */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
            <h3 className="font-bold text-[#1D1F4C] text-base mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" /> Strengths
            </h3>
            {strengths.length > 0 ? (
              <ul className="space-y-3">
                {strengths.map((s: string, i: number) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-700">
                    <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">{i+1}</span>
                    {s}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-400 text-sm">No strengths data available.</p>
            )}
          </div>

          {/* Areas to Improve */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
            <h3 className="font-bold text-[#1D1F4C] text-base mb-4 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-amber-500" /> Areas to Improve
            </h3>
            {areasToImprove.length > 0 ? (
              <ul className="space-y-3">
                {areasToImprove.map((a: string, i: number) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-700">
                    <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">{i+1}</span>
                    {a}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-400 text-sm">No improvement areas data available.</p>
            )}
          </div>
        </div>

        {/* Question Review */}
        {questionReview.length > 0 && (
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm mb-6">
            <h3 className="font-bold text-[#1D1F4C] text-base mb-5">Question-wise Feedback</h3>
            <div className="space-y-4">
              {questionReview.map((qr: any, i: number) => (
                <div key={i} className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <p className="text-sm font-semibold text-[#1D1F4C] mb-1">Q{i+1}: {qr.question}</p>
                  <p className="text-sm text-slate-600">{qr.feedback}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Summary */}
        {summary && (
          <div className="bg-[#1D1F4C] rounded-2xl p-6 text-white mb-6">
            <h3 className="font-bold text-[#FFD600] text-base mb-3">Overall Summary</h3>
            <p className="text-white/80 text-sm leading-relaxed">{summary}</p>
          </div>
        )}
      </div>
    </div>
  );
}
