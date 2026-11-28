import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Star, CheckCircle, Clock, BookOpen, Play } from 'lucide-react';
import { modulesService } from '../services/modules.service';
import type { TrainingCategory, SubModule } from '../types';
import { Button } from '@/components/common/Button';
import api from '@/services/api';

export function ModuleDetail() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const navigate = useNavigate();
  const [category, setCategory] = useState<TrainingCategory | null>(null);
  const [completedTitles, setCompletedTitles] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [reportCount, setReportCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      if (moduleId) {
        try {
          const [catData, progressRes, reportsRes] = await Promise.all([
            modulesService.getCategoryById(moduleId),
            api.get('/progress').catch(() => ({ data: { completedSubmodules: [] } })),
            api.get('/reports').catch(() => ({ data: [] }))
          ]);

          setCategory(catData || null);

          // Collect all completed submodule titles from user progress & reports
          const completedSet = new Set<string>();
          let moduleReportCount = 0;

          // 1. From /api/progress
          const userProgress = progressRes.data?.completedSubmodules || [];
          userProgress.forEach((p: any) => {
            if (p.subModuleTitle) {
              completedSet.add(p.subModuleTitle.trim().toLowerCase());
            }
          });

          // 2. From /api/reports
          const reports = Array.isArray(reportsRes.data) ? reportsRes.data : [];
          reports.forEach((r: any) => {
            const repModId = r.module?._id || r.module;
            if (repModId) {
              const repIdStr = String(repModId).trim();
              // Match by ObjectId or by module title (case‑insensitive)
              if (
                repIdStr === String(moduleId) ||
                (catData?.title && repIdStr.toLowerCase() === catData.title.trim().toLowerCase())
              ) {
                moduleReportCount++;
              }
            }

            const reportSubTitle = r.subModuleTitle || r.topic || r.jobTitle || r.appliedRole || r.heading || r.title;
            if (reportSubTitle) {
              completedSet.add(String(reportSubTitle).trim().toLowerCase());
            }
          });

          setCompletedTitles(completedSet);
          // Store the report count in a data attribute or state if needed, but we can just use a local ref or state.
          // Since we need it in render, let's use a state.
          setReportCount(moduleReportCount);
        } catch (error) {
          console.error('Error loading module details and progress:', error);
        }
      }
      setLoading(false);
    };

    fetchData();
  }, [moduleId]);

  if (loading) {
    return <div className="p-10 text-slate-500 font-medium">Loading module details...</div>;
  }

  if (!category) {
    return <div className="p-10 text-red-500 font-medium">Module not found.</div>;
  }


  // Determine if a submodule is completed
  const isSubModuleCompleted = (subMod: SubModule, index: number) => {
    if (!subMod || !subMod.title) return false;
    const titleLower = subMod.title.trim().toLowerCase();
    
    // Check direct match
    if (completedTitles.has(titleLower)) return true;
    
    // Check partial/contains match
    for (const completed of completedTitles) {
      if (completed.includes(titleLower) || titleLower.includes(completed)) {
        return true;
      }
    }

    // Fallback: If we have reports for this module but no specific subtitle matched,
    // we assume they played the first submodule (index 0). 
    // This prevents all modules from being yellow when reports exist.
    if (index === 0 && reportCount > 0) {
      return true;
    }

    return subMod.status === 'completed';
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#F8FAFC]">
      {/* Header Area */}
      <div className="bg-white px-10 py-6 border-b border-slate-200">
        <Link to="/dashboard/training" className="inline-flex items-center text-slate-500 hover:text-slate-700 transition-colors mb-6 text-sm font-medium">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Training
        </Link>
        <h1 className="text-[32px] font-bold text-[#1D1F4C] mb-3">{category.title}</h1>
        <p className="text-slate-500 text-[15px]">{category.description}</p>
      </div>

      {/* Content Area */}
      <div className="px-10 py-8 flex flex-col lg:flex-row gap-8">
        
        {/* Left Side: Submodules */}
        <div className="flex-1">
          <h2 className="text-[#1A4BFF] text-sm font-bold tracking-wide mb-6 uppercase">
            Sub Category (Modules)
          </h2>
          
          {category.subModules && category.subModules.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {category.subModules.map((subMod, index) => {
                const completed = isSubModuleCompleted(subMod, index);
                return (
                  <SubModuleCard 
                    key={subMod.id || index} 
                    module={subMod} 
                    isCompleted={completed}
                    onClick={() => navigate(`/dashboard/simulation/${category.id}?sub=${index}`)}
                  />
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center border border-slate-200 rounded-lg bg-white">
              <p className="text-slate-500">No sub-modules available yet.</p>
            </div>
          )}

          <div className="mt-12">
            <Button 
              variant="primary" 
              className="bg-[#1A4BFF] hover:bg-blue-700 text-white rounded-full px-8 py-3 font-semibold w-auto min-w-[200px]"
              onClick={() => {
                let firstUncompletedIndex = 0;
                if (category.subModules) {
                  const idx = category.subModules.findIndex((subMod, i) => !isSubModuleCompleted(subMod, i));
                  if (idx !== -1) firstUncompletedIndex = idx;
                }
                navigate(`/dashboard/simulation/${category.id}?sub=${firstUncompletedIndex}`);
              }}
            >
              Continue Module
            </Button>
          </div>
        </div>

        {/* Right Side: Info Card */}
        <div className="w-full lg:w-[320px] shrink-0">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-bold text-[#1D1F4C] text-[15px] mb-6">Module Info</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center text-slate-500">
                  <Clock className="w-4 h-4 mr-3" />
                  <span className="text-[13px] font-medium">Duration</span>
                </div>
                <span className="font-bold text-[#1D1F4C] text-[13px]">{category.duration || 'N/A'}</span>
              </div>
              
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center text-slate-500">
                  <BookOpen className="w-4 h-4 mr-3" />
                  <span className="text-[13px] font-medium">Lessons</span>
                </div>
                <span className="font-bold text-[#1D1F4C] text-[13px]">{category.lessonsCount || (category.subModules?.length || 0)}</span>
              </div>
              
              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-500 text-[13px] font-medium">Type</span>
                <span className="bg-blue-50 text-[#1A4BFF] text-[10px] font-bold px-3 py-1 rounded-sm">
                  WEB
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

interface SubModuleCardProps {
  module: SubModule;
  isCompleted: boolean;
  onClick: () => void;
}

function SubModuleCard({ module, isCompleted, onClick }: SubModuleCardProps) {
  if (isCompleted) {
    return (
      <div 
        onClick={onClick}
        className="flex rounded-md overflow-hidden shadow-sm h-14 cursor-pointer hover:opacity-95 hover:shadow transition-all group"
        title="Completed - Click to launch simulation"
      >
        <div className="w-14 bg-[#22C55E] shrink-0 flex items-center justify-center border-r border-green-600/20">
          <CheckCircle className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 bg-[#22C55E] flex items-center justify-between px-4 font-semibold text-white text-sm">
          <span>{module.title}</span>
          <Play className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-white" />
        </div>
      </div>
    );
  }

  // Available / Initial Default (Yellow)
  return (
    <div 
      onClick={onClick}
      className="flex rounded-md overflow-hidden shadow-sm h-14 cursor-pointer hover:opacity-95 hover:shadow transition-all group"
      title="Available - Click to launch simulation"
    >
      <div className="w-14 bg-[#FACC15] shrink-0 flex items-center justify-center border-r border-yellow-500/20">
        <Star className="w-5 h-5 text-slate-900" />
      </div>
      <div className="flex-1 bg-[#FACC15] flex items-center justify-between px-4 font-semibold text-slate-900 text-sm">
        <span>{module.title}</span>
        <Play className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-900" />
      </div>
    </div>
  );
}

