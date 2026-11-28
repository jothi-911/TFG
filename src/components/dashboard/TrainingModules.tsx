import { useState, useEffect } from 'react';
import { ModuleCard } from './ModuleCard';
import { Link } from 'react-router-dom';
import api from '@/services/api';
import type { ModuleData } from '@/data/dashboard';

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

export function TrainingModules() {
  const [recentReports, setRecentReports] = useState<ModuleData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const [reportsRes, progressRes, modulesRes] = await Promise.all([
          api.get('/reports'),
          api.get('/progress').catch(() => ({ data: { completedSubmodules: [] } })),
          api.get('/modules').catch(() => ({ data: [] }))
        ]);

        const allModules = modulesRes.data || [];
        const completedSubmodules = progressRes.data?.completedSubmodules || [];

        const trainingReports = reportsRes.data.filter((r: any) => r.module !== 'CareerCoach' && r.source !== 'Unity' && !r.jobTitle);
        
        // Deduplicate reports by module to only show the latest attempt per module
        const uniqueReportsMap = new Map();
        trainingReports.forEach((report: any) => {
          const modId = String(report.module?._id || report.module);
          if (!uniqueReportsMap.has(modId)) {
            uniqueReportsMap.set(modId, report);
          }
        });
        const deduplicatedReports = Array.from(uniqueReportsMap.values());

        // Map backend Report to ModuleData format for the Dashboard card
        const formattedData: ModuleData[] = deduplicatedReports.map((report: any) => {
          const modId = String(report.module?._id || report.module);
          const modTitle = report.module?.title || 'Unknown Module';
          
          // Calculate exact progress
          let progressValue = 10; // default minimum progress if started
          const actualModule = allModules.find((m: any) => String(m._id) === modId || m.title === modTitle);
          
          if (actualModule && actualModule.subModules && actualModule.subModules.length > 0) {
            const totalSubmodules = actualModule.subModules.length;
            
            // Count how many of this module's submodules the user has completed
            const completedCount = actualModule.subModules.filter((sub: any) => {
              const subTitleLower = sub.title.trim().toLowerCase();
              return completedSubmodules.some((c: any) => 
                c.subModuleTitle?.trim().toLowerCase() === subTitleLower || 
                c.subModuleTitle?.trim().toLowerCase().includes(subTitleLower)
              );
            }).length;

            progressValue = Math.min(100, Math.round((completedCount / totalSubmodules) * 100));
            
            // If they have a report but no completed count matches exactly, give them at least 1/total
            if (progressValue === 0) {
              progressValue = Math.round((1 / totalSubmodules) * 100);
            }
          }

          return {
            id: report._id,
            reportId: report._id,
            moduleId: modId,
            title: modTitle,
            progressText: `${progressValue}%`,
            progressValue: progressValue,
            score: report.overallScore || '0',
            scoreColor: 'text-yellow-500', 
            lastAccessed: new Date(report.updatedAt).toLocaleDateString(),
            image: IMAGE_MAP[modTitle] || module1Img,
          };
        });
        
        // Take top 3 for dashboard
        setRecentReports(formattedData.slice(0, 3));
      } catch (error) {
        console.error('Error fetching dashboard reports:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);
  return (
    <div className="px-4 md:px-10 pb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-[#1D1F4C]">Recent Activity</h2>
        <Link 
          to="/dashboard/training" 
          className="text-sm font-bold text-slate-400 hover:text-[#1D1F4C] transition-colors uppercase tracking-widest"
        >
          See All Modules &gt;
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : recentReports.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recentReports.map((module) => (
            <ModuleCard key={module.id} {...module} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-40 border-2 border-dashed border-slate-200 rounded-2xl bg-white">
          <h3 className="text-[#1D1F4C] font-bold text-lg mb-1">No Recent Activity</h3>
          <p className="text-slate-500 text-sm">You haven't started any modules yet.</p>
        </div>
      )}
    </div>
  );
}
