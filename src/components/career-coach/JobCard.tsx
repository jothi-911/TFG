import { useNavigate } from 'react-router-dom';
import { Mic, Briefcase, CheckCircle2 } from 'lucide-react';

export interface JobProps {
  _id: string;
  title: string;
  company: string;
  location: string;
  employmentType: string;
  experienceRequired: string;
  skills: string[];
  shortDescription: string;
  applyLink?: string;
  matchScore?: number;
  matchReason?: string;
  matchedSkills?: string[];
  missingSkills?: string[];
}

export function JobCard({ job }: { job: JobProps }) {
  const navigate = useNavigate();

  const hasScore = job.matchScore !== undefined && job.matchScore > 0;

  return (
    <div className={`bg-white rounded-2xl p-6 shadow-sm border flex flex-col h-full hover:shadow-md transition-all ${
      hasScore && job.matchScore! >= 70 
        ? 'border-emerald-200 ring-1 ring-emerald-400/20' 
        : 'border-slate-100'
    }`}>
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 bg-[#F8FAFC] rounded-lg flex items-center justify-center border border-slate-100">
          <Briefcase className="w-6 h-6 text-[#1A4BFF]" />
        </div>
        {hasScore && (
          <span className={`px-3 py-1 text-xs font-black rounded-full border flex items-center gap-1 shadow-sm ${
            job.matchScore! >= 70 
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
              : job.matchScore! >= 40 
              ? 'bg-amber-50 text-amber-700 border-amber-200' 
              : 'bg-slate-100 text-slate-600 border-slate-200'
          }`}>
            {job.matchScore! >= 70 ? '🎯' : '⚡'} {job.matchScore}% Match
          </span>
        )}
      </div>

      <h3 className="font-bold text-[#1D1F4C] text-[16px] mb-1">{job.title}</h3>
      <p className="text-[#1A74E3] font-medium text-[13px] mb-2">{job.company}</p>
      
      <div className="flex flex-wrap gap-2 mb-3 text-[12px] text-slate-500">
        <span className="bg-slate-50 px-2 py-1 rounded">{job.location}</span>
        <span className="bg-slate-50 px-2 py-1 rounded">{job.employmentType}</span>
        <span className="bg-slate-50 px-2 py-1 rounded">{job.experienceRequired}</span>
      </div>
      
      <p className="text-slate-500 text-[13px] mb-3 line-clamp-2">{job.shortDescription}</p>

      {job.matchReason && (
        <div className="bg-blue-50/80 border border-blue-100/90 rounded-xl p-2.5 mb-4">
          <p className="text-[12px] text-blue-950 font-medium leading-relaxed">
            <span className="font-bold text-blue-700">AI Match:</span> {job.matchReason}
          </p>
        </div>
      )}
      
      <div className="flex flex-wrap gap-1.5 mb-6">
        {(job.skills || []).map((skill, index) => {
          const isMatched = (job.matchedSkills || []).some(
            ms => ms.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(ms.toLowerCase())
          );
          return (
            <span 
              key={index} 
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-md transition-colors flex items-center gap-1 ${
                isMatched 
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold' 
                  : 'bg-slate-50 text-slate-500'
              }`}
            >
              {isMatched && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
              {skill}
            </span>
          );
        })}
      </div>
      
      <div className="mt-auto grid grid-cols-2 gap-3">
        {job.applyLink && (
          <a 
            href={job.applyLink}
            target="_blank"
            rel="noopener noreferrer"
            className="col-span-2 bg-[#1D1F4C] hover:bg-[#15173B] text-white text-xs font-bold py-2.5 px-4 rounded-full flex justify-center items-center transition-colors"
          >
            Apply Now
          </a>
        )}
        <button 
          onClick={() => navigate(`/dashboard/career-coach/interview?jobId=${job._id}`)}
          className="col-span-2 bg-[#FFCC00] hover:bg-[#F0C000] text-[#1D1F4C] text-xs font-bold py-2.5 px-4 rounded-full flex items-center justify-center transition-colors shadow-sm"
        >
          <Mic className="w-4 h-4 mr-2" />
          Start Mock Interview
        </button>
      </div>
    </div>
  );
}
