import { CheckCircle2, Layers, PlayCircle } from 'lucide-react';
import { useTrainingCategories } from '@/features/modules/hooks/useModules';
import { useState, useEffect } from 'react';
import api from '@/services/api';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';

export function SummarySection() {
  const { data: categories = [] } = useTrainingCategories();
  
  const { user } = useAuth();
  
  // Dynamic metrics
  const totalCourses = categories.length;
  const [completed, setCompleted] = useState(0);
  const [inProgress, setInProgress] = useState(0);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await api.get('/reports');
        if (response.data) {
           const allReports = response.data || [];
           
           // Accurate Completed count using same logic as Admin Dashboard
           const completedSubmodulesMap = new Map<string, boolean>();
           
           if (user?.completedSubmodules) {
             user.completedSubmodules.forEach((s: any) => {
               if (s.subModuleTitle) {
                 completedSubmodulesMap.set(s.subModuleTitle.trim().toLowerCase(), true);
               }
             });
           }
           
           allReports.forEach((r: any) => {
             const title = r.subModuleTitle || r.moduleName || r.jobTitle || r.topic || r.title || r.heading;
             if (title && title !== 'CareerCoach' && title !== 'Training Simulation') {
               completedSubmodulesMap.set(String(title).trim().toLowerCase(), true);
             }
           });

           const trainingOnly = allReports.filter((r: any) => r.module !== 'CareerCoach' && r.source !== 'Unity' && !r.jobTitle);
           
           // Group by module to find max lessons completed per module for in-progress count
           const moduleProgress = new Map<string, { completed: number, total: number }>();
           
           trainingOnly.forEach((r: any) => {
             const modId = String(r.module?._id || r.module);
             const lessonsDone = r.lessonCompleted || 0;
             const total = r.module?.totalLessons || 1; // Default to 1 if not populated
             
             if (!moduleProgress.has(modId)) {
               moduleProgress.set(modId, { completed: lessonsDone, total: total });
             } else {
               const current = moduleProgress.get(modId)!;
               if (lessonsDone > current.completed) {
                 moduleProgress.set(modId, { completed: lessonsDone, total: total });
               }
             }
           });

           let inProgressCount = 0;
           moduleProgress.forEach((progress) => {
             // If not fully completed in SCORM, or it's a VR module (total=1, completed=0)
             if (progress.completed < progress.total) {
               inProgressCount++;
             }
           });

           setCompleted(completedSubmodulesMap.size);
           setInProgress(inProgressCount);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchReports();
  }, [user]);

  return (
    <div className="px-4 md:px-10 py-4 md:py-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        
        {/* Completed Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-3xl p-7 border border-slate-100 shadow-[0_4px_25px_rgba(0,0,0,0.03)] flex items-center justify-between group hover:shadow-lg transition-all duration-300">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
              Completed Modules
            </h3>
            <div className="text-[40px] font-extrabold text-[#1D1F4C] leading-none">
              {completed}
            </div>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-[#FFD600]/10 flex items-center justify-center group-hover:bg-[#FFD600] transition-colors duration-300">
            <CheckCircle2 className="w-8 h-8 text-[#FFD600] group-hover:text-[#1D1F4C]" />
          </div>
        </motion.div>

        {/* In Progress Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-3xl p-7 border border-slate-100 shadow-[0_4px_25px_rgba(0,0,0,0.03)] flex items-center justify-between group hover:shadow-lg transition-all duration-300">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
              In Progress
            </h3>
            <div className="text-[40px] font-extrabold text-[#1D1F4C] leading-none">
              {inProgress}
            </div>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-[#FFD600]/10 flex items-center justify-center group-hover:bg-[#FFD600] transition-colors duration-300">
             <PlayCircle className="w-8 h-8 text-[#FFD600] group-hover:text-[#1D1F4C]" />
          </div>
        </motion.div>

        {/* Total Courses Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-3xl p-7 border border-slate-100 shadow-[0_4px_25px_rgba(0,0,0,0.03)] flex items-center justify-between group hover:shadow-lg transition-all duration-300">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
              Total Courses
            </h3>
            <div className="text-[40px] font-extrabold text-[#1D1F4C] leading-none">
              {totalCourses}
            </div>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-[#FFD600]/10 flex items-center justify-center group-hover:bg-[#FFD600] transition-colors duration-300">
            <Layers className="w-8 h-8 text-[#FFD600] group-hover:text-[#1D1F4C]" />
          </div>
        </motion.div>

      </div>
    </div>
  );
}
