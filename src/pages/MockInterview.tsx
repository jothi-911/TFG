import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import api from '@/services/api';

export function MockInterview() {
  const navigate = useNavigate();
  const { token } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');

  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const jobId = searchParams.get('jobId') || location.state?.jobId || 'career_coach_interview';
  
  const [jobTitle, setJobTitle] = useState('Career Coach Interview');

  // Fetch profile to get user's name and also fetch job details
  const [profileLoaded, setProfileLoaded] = useState(false);
  useEffect(() => {
    const fetchUserAndJob = async () => {
      try {
        const response = await api.get('/users/profile');
        if (response.data && response.data.name) {
          setUserName(response.data.name);
        }
        
        if (jobId && jobId !== 'career_coach_interview') {
          const jobRes = await api.get(`/jobs/${jobId}`);
          if (jobRes.data && jobRes.data.title) {
            setJobTitle(jobRes.data.title);
          }
        }
      } catch (err) {
        console.error('Failed to fetch data', err);
      } finally {
        setProfileLoaded(true);
      }
    };
    fetchUserAndJob();
  }, [jobId]);

  const cacheBuster = useMemo(() => Date.now(), []);

  // Construct the URL only once the profile is loaded
  const iframeUrl = useMemo(() => {
    if (!profileLoaded) return '';
    const encodedToken = encodeURIComponent(token || '');
    const encodedName = encodeURIComponent(userName);
    
    // --- NEW: Sync active state with backend so Unity ID mismatch never causes problems ---
    // We pass moduleId: 'CareerCoach' so backend knows any report generated now is a Mock Interview
    api.post('/progress/active', {
      moduleId: 'CareerCoach',
      subModuleTitle: `Mock Interview - ${jobTitle}`,
      jobTitle: jobTitle // Passing this allows backend to categorize it properly
    }).catch(e => console.error("Failed to sync active career coach state", e));

    return `/careercoach/index.html?token=${encodedToken}&name=${encodedName}&jobId=${jobId}&v=${cacheBuster}`;
  }, [token, userName, jobId, profileLoaded, cacheBuster]);

  // Listen for the UNITY_READY and REPORT_SAVED messages from the iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data === 'UNITY_READY') {
        setLoading(false);
      } else if (event.data === 'REPORT_SAVED') {
        navigate('/dashboard/reports');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [navigate]);

  return (
    <div className="fixed inset-0 z-50 bg-[#1D1F4C] flex flex-col h-screen w-screen overflow-hidden">
      {/* Header Bar */}
      <div className="h-14 bg-[#141539] border-b border-white/10 flex items-center px-6 shrink-0 justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/dashboard/career-coach')}
            className="flex items-center text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            <span className="font-medium">Exit Interview</span>
          </button>
        </div>
        <div className="text-white/60 text-xs font-medium uppercase tracking-widest">
          TFG Career Coach
        </div>
      </div>

      {/* iframe container */}
      <div className="flex-1 relative bg-black">
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1D1F4C]">
            <Loader2 className="w-10 h-10 text-[#FFCC00] animate-spin mb-4" />
            <p className="text-white font-medium">Initializing AI Career Coach...</p>
          </div>
        )}
        
        {iframeUrl && (
          <iframe 
            src={iframeUrl}
            className="w-full h-full border-none"
            allow="fullscreen; autoplay; camera; microphone"
          />
        )}
      </div>
    </div>
  );
}
