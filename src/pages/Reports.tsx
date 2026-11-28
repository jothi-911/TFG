import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '@/services/api';
import { Briefcase, Calendar, Eye, BarChart3, Loader2, FileText } from 'lucide-react';

import module1Img from '@/assets/images/modules/Rectangle 2758.png';
import module2Img from '@/assets/images/modules/Rectangle 2758 (1).png';
import module3Img from '@/assets/images/modules/Rectangle 2758 (2).png';
import module4Img from '@/assets/images/modules/Rectangle 2758 (3).png';
import module5Img from '@/assets/images/modules/Rectangle 2758 (4).png';
import module6Img from '@/assets/images/modules/Rectangle 2758 (5).png';
import module7Img from '@/assets/images/modules/Rectangle 2758 (6).png';
import module8Img from '@/assets/images/modules/Rectangle 2758 (7).png';

const IMAGE_MAP: Record<string, string> = {
  'Leadership & Management Skills': module1Img,
  'Innovation': module5Img,
  'Sales Excellence': module3Img,
  'Customer Experience': module4Img,
  'Workplace Skills': module2Img,
  'Employability': module6Img,
  'Coaching': module7Img,
  'Functional Mentoring': module8Img
};

export function Reports() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  const isCareerCoach = location.pathname.includes('career-coach');
  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await api.get('/reports');
        const filtered = response.data.filter((r: any) => {
          const isCareerCoachReport = r.module === 'CareerCoach' || !!r.jobTitle || !!r.appliedRole;
          
          if (isCareerCoach) {
            // Career Coach Page: Show only mock interview reports
            return isCareerCoachReport;
          } else {
            // Training Page: Show only training module reports
            return !isCareerCoachReport;
          }
        });
        setReports(filtered);
      } catch (error) {
        console.error('Error fetching reports:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, [isCareerCoach]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#F4F6FB]">
        <Loader2 className="w-8 h-8 text-[#1A4BFF] animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#F4F6FB]">
      {/* Header */}
      <div className="px-10 py-8">
        <div className="flex items-center gap-3 mb-1">
          {isCareerCoach ? (
            <Briefcase className="w-7 h-7 text-[#FFD600]" />
          ) : (
            <BarChart3 className="w-7 h-7 text-[#1A4BFF]" />
          )}
          <h1 className="text-[28px] font-bold text-[#1D1F4C]">
            {isCareerCoach ? 'Interview Reports' : 'Training Reports'}
          </h1>
        </div>
        <p className="text-slate-500 text-[15px] ml-10">
          {isCareerCoach
            ? 'Review your AI Mock Interview performance and feedback'
            : 'Review your VR and Web training session analytics'}
        </p>
      </div>

      {/* Content */}
      <div className="px-10 pb-10 flex-1">
        {reports.length > 0 ? (
          isCareerCoach ? (
            <div className="space-y-4">
              {reports.map((report, index) => (
                <InterviewReportCard key={report._id || report.reportId || index} report={report} navigate={navigate} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reports.map((report: any, index: number) => (
                <TrainingReportCard key={report._id || index} report={report} navigate={navigate} />
              ))}
            </div>
          )
        ) : (
          <div className="flex flex-col items-center justify-center h-80 border-2 border-dashed border-slate-200 rounded-2xl bg-white">
            <FileText className="w-16 h-16 text-slate-300 mb-4" />
            <h3 className="text-[#1D1F4C] font-bold text-lg mb-2">No Reports Yet</h3>
            <p className="text-slate-400 text-sm max-w-sm text-center">
              {isCareerCoach
                ? 'Complete a mock interview to see your performance report here.'
                : 'Complete a training module to see your analytics here.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Career Coach Interview Report Card ─── */
function InterviewReportCard({ report, navigate }: { report: any; navigate: any }) {
  const jobTitle = report.jobTitle || report.appliedRole || 'Mock Interview';
  const date = new Date(report.createdAt || report.updatedAt || Date.now()).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
  const communication = report.scores?.communication || report.communication || 0;
  const confidence = report.scores?.confidence || report.confidence || 0;
  const technicalSkills = report.scores?.technicalSkills || report.technicalSkills || 0;
  const problemSolving = report.scores?.problemSolving || report.problemSolving || 0;
  const overallScore = report.overallScore || report.scores?.overall || Math.round((communication + confidence + technicalSkills + problemSolving) / 4);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-500';
    if (score >= 60) return 'text-amber-500';
    return 'text-red-500';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-emerald-50 border-emerald-200';
    if (score >= 60) return 'bg-amber-50 border-amber-200';
    return 'bg-red-50 border-red-200';
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
      <div className="flex items-stretch">
        {/* Left Accent */}
        <div className="w-1.5 bg-gradient-to-b from-[#FFD600] to-[#FF9500] shrink-0" />

        {/* Content */}
        <div className="flex-1 p-6 flex items-center gap-6">
          {/* Icon */}
          <div className="w-14 h-14 rounded-xl bg-[#1D1F4C] flex items-center justify-center shrink-0">
            <Briefcase className="w-6 h-6 text-[#FFD600]" />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h3 className="text-[#1D1F4C] font-bold text-base truncate">{jobTitle}</h3>
            <div className="flex items-center gap-3 mt-1">
              <span className="flex items-center gap-1 text-slate-400 text-xs">
                <Calendar className="w-3.5 h-3.5" /> {date}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#1D1F4C]/10 text-[#1D1F4C] font-semibold">
                AI Interview
              </span>
            </div>
          </div>

          {/* Score Chips */}
          <div className="hidden lg:flex items-center gap-2">
            {[
              { label: 'Comm', value: communication },
              { label: 'Conf', value: confidence },
              { label: 'Tech', value: technicalSkills },
              { label: 'PS', value: problemSolving },
            ].map(chip => (
              <div key={chip.label} className={`text-center px-3 py-1.5 rounded-lg border ${getScoreBg(chip.value)}`}>
                <div className={`text-sm font-bold ${getScoreColor(chip.value)}`}>{chip.value}%</div>
                <div className="text-[10px] text-slate-400 font-medium">{chip.label}</div>
              </div>
            ))}
          </div>

          {/* Overall Score */}
          <div className={`w-16 h-16 rounded-full border-[3px] flex flex-col items-center justify-center shrink-0 ${getScoreBg(overallScore)}`}>
            <span className={`text-lg font-bold leading-none ${getScoreColor(overallScore)}`}>{overallScore}%</span>
          </div>

          {/* View Button */}
          <button
            onClick={() => navigate(`/dashboard/career-coach/reports/${report._id || report.reportId}`)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1D1F4C] text-white text-sm font-semibold hover:bg-[#2a2d62] transition-colors shrink-0"
          >
            <Eye className="w-4 h-4" /> View
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Training Module Report Card ─── */
function TrainingReportCard({ report, navigate }: { report: any; navigate: any }) {
  const isVR = report.source === 'VR';
  const moduleName = report.module?.title || report.moduleTitle || 'Training Module';
  const subModuleName = report.subModuleTitle || report.topic || report.heading || '';
  // Card title: show submodule name if available, otherwise module name
  const title = subModuleName || moduleName;
  // Image: always use the parent module title for lookup
  const imageUrl = IMAGE_MAP[moduleName] || module1Img;

  const getScoreColor = (score: string | number | undefined | null) => {
    if (score === undefined || score === null) return 'text-slate-500';
    const val = Number(score);
    if (!isNaN(val)) {
      const percentage = val <= 5 ? (val * 20) : val;
      if (percentage >= 75) return 'text-green-500';
      if (percentage >= 60) return 'text-yellow-500';
      return 'text-red-500';
    }
    const s = String(score).toLowerCase();
    if (s.includes('good') || s.includes('excellent')) return 'text-green-500';
    if (s.includes('average')) return 'text-yellow-500';
    if (s.includes('poor')) return 'text-red-500';
    return 'text-[#1A4BFF]';
  };

  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.06)] border border-slate-100 flex flex-col hover:shadow-lg transition-shadow">
      <div className="h-[200px] bg-[#3B5BFF] relative flex items-center justify-center shrink-0">
        <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
        <div className={`absolute top-4 right-4 text-[11px] font-extrabold px-3 py-1.5 rounded-full shadow-md uppercase tracking-wider ${
          isVR 
            ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white' 
            : 'bg-white text-slate-800'
        }`}>
          {isVR ? 'VR' : 'WEB'}
        </div>
      </div>
      <div className="p-6 flex flex-col flex-1">
        <h3 className="font-bold text-[#1D1F4C] text-[15px] mb-1 line-clamp-1">{title}</h3>
        {subModuleName && moduleName !== subModuleName && (
          <p className="text-slate-400 text-[11px] font-medium mb-3 line-clamp-1">{moduleName}</p>
        )}
        {(!subModuleName || moduleName === subModuleName) && <div className="mb-3" />}
        <div className="space-y-2 flex-1">
          <div className="flex justify-between text-[12px] font-medium">
            <span className="text-slate-500">Lesson Completed</span>
            <span className="text-amber-500 font-bold">{Math.round(((report.lessonCompleted || 0) / (report.module?.totalLessons || 1)) * 100) || 100}%</span>
          </div>
          <div className="flex justify-between text-[12px] font-medium">
            <span className="text-slate-500">Overall Score</span>
            <span className={`font-bold ${getScoreColor(report.overallScore)}`}>
              {(() => {
                if (report.overallScore === undefined || report.overallScore === null) return '—';
                const val = Number(report.overallScore);
                if (!isNaN(val)) {
                  return val <= 5 ? `${val}/5` : `${val}%`;
                }
                return String(report.overallScore);
              })()}
            </span>
          </div>
          <div className="text-slate-400 text-[11px] pt-2">
            {new Date(report.updatedAt || Date.now()).toLocaleDateString()}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-4">
          <button
            onClick={() => navigate(`/dashboard/training/${report.module?._id}`)}
            className="py-2 text-[12px] bg-[#1A4BFF] hover:bg-blue-700 text-white rounded-full font-semibold transition-colors"
          >
            Continue
          </button>
          <button
            onClick={() => navigate(`/dashboard/training/reports/${report._id || report.reportId}`)}
            className="py-2 text-[12px] bg-[#FFC107] hover:bg-yellow-500 text-slate-900 rounded-full font-semibold transition-colors"
          >
            View Result
          </button>
        </div>
      </div>
    </div>
  );
}
