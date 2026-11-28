import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ArrowLeft, Loader2 } from 'lucide-react';
import api from '@/services/api';

export function Simulation() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [moduleIndex, setModuleIndex] = useState<number | null>(null);

  // We fetch the profile and modules
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, modulesRes] = await Promise.all([
          api.get('/users/profile'),
          api.get('/modules')
        ]);
        if (profileRes.data && profileRes.data.name) {
          setUserName(profileRes.data.name);
        }
        
        const modules = modulesRes.data;

        // The API already returns modules sorted in the correct order.
        // Find the index of the current module by _id in that sorted list.
        const sortedIndex = modules.findIndex(
          (m: any) => m._id === moduleId || m.id === moduleId
        );

        if (sortedIndex !== -1) {
          setModuleIndex(sortedIndex);
        } else {
          // Fallback: find by title match (trimmed, case-insensitive)
          const moduleOrder = [
            'Leadership & Management Skills',
            'Innovation',
            'Sales Excellence',
            'Customer Experience',
            'Workplace Skills',
            'Employability',
            'Coaching',
            'Functional Mentoring'
          ];
          const currentModule = modules.find((m: any) => m._id === moduleId || m.id === moduleId);
          if (currentModule) {
            const titleIdx = moduleOrder.findIndex(
              t => t.trim().toLowerCase() === (currentModule.title || '').trim().toLowerCase()
            );
            setModuleIndex(titleIdx !== -1 ? titleIdx : 0);
          } else {
            setModuleIndex(0);
          }
        }
        
        // --- NEW: Sync active state with backend so Unity ID mismatch never causes problems ---
        const activeMod = modules.find((m: any) => m._id === moduleId || m.id === moduleId);
        const searchParams = new URLSearchParams(window.location.search);
        const subIndexStr = searchParams.get('sub');
        if (activeMod && subIndexStr !== null) {
          const subIdx = parseInt(subIndexStr, 10);
          if (activeMod.subModules && activeMod.subModules[subIdx]) {
            api.post('/progress/active', {
              moduleId: activeMod._id || activeMod.id,
              subModuleTitle: activeMod.subModules[subIdx].title
            }).catch(e => console.error("Failed to sync active simulation state", e));
          }
        }

      } catch (err) {
        console.error('Failed to fetch data', err);
        setModuleIndex(0);
      } finally {
        setProfileLoaded(true);
      }
    };
    fetchData();
  }, [moduleId]);

  const cacheBuster = useMemo(() => Date.now(), []);

  // Construct the URL to load the WebGL index.html with query parameters only once
  const iframeUrl = useMemo(() => {
    if (moduleIndex === null || !profileLoaded) return ''; // Wait until index and profile are ready
    
    const encodedToken = encodeURIComponent(token || '');
    const encodedName = encodeURIComponent(userName);
    const searchParams = new URLSearchParams(window.location.search);
    const subParam = searchParams.get('sub');
    const subQuery = subParam !== null ? `&sub=${encodeURIComponent(subParam)}` : '';
    
    return `/webgl/index.html?token=${encodedToken}&name=${encodedName}&moduleId=${moduleId}&module=${moduleIndex}${subQuery}&v=${cacheBuster}`;
  }, [moduleIndex, moduleId, token, userName, profileLoaded, cacheBuster]);

  // Listen for the UNITY_READY message from the iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data === 'UNITY_READY') {
        setLoading(false);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-[#1D1F4C] flex flex-col h-screen w-screen overflow-hidden">
      {/* Header Bar */}
      <div className="h-14 bg-[#141539] border-b border-white/10 flex items-center px-6 shrink-0 justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(`/dashboard/training/${moduleId}`)}
            className="flex items-center text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            <span className="font-semibold text-sm">Exit Simulation</span>
          </button>
        </div>
        <div className="text-white/60 text-xs font-medium uppercase tracking-widest">
          TFG Web Training
        </div>
      </div>

      {/* iframe container */}
      <div className="flex-1 relative bg-black">
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#1D1F4C]">
            <Loader2 className="w-10 h-10 text-[#1A4BFF] animate-spin mb-4" />
            <p className="text-white font-medium">Initializing immersive environment...</p>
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
