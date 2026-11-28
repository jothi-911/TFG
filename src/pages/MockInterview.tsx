import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Loader2, Mic, MicOff, Send, AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import api from '@/services/api';

export function MockInterview() {
  const navigate = useNavigate();
  const { token } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');
  const [micStatus, setMicStatus] = useState<'checking' | 'prompt' | 'granted' | 'denied'>('checking');
  const [isTalking, setIsTalking] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);

  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const jobId = searchParams.get('jobId') || location.state?.jobId || 'career_coach_interview';
  
  const [jobTitle, setJobTitle] = useState('Career Coach Interview');

  // Check microphone permissions
  useEffect(() => {
    const checkMic = async () => {
      try {
        if (navigator.permissions && navigator.permissions.query) {
          const res = await navigator.permissions.query({ name: 'microphone' as PermissionName });
          setMicStatus(res.state as 'prompt' | 'granted' | 'denied');
          res.onchange = () => {
            setMicStatus(res.state as 'prompt' | 'granted' | 'denied');
          };
        } else {
          setMicStatus('prompt');
        }
      } catch {
        setMicStatus('prompt');
      }
    };
    checkMic();
  }, []);

  const requestMicPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStatus('granted');
      // Briefly keep audio stream to unlock device, then stop tracks
      setTimeout(() => {
        stream.getTracks().forEach(t => t.stop());
      }, 500);
    } catch (err) {
      console.warn('Microphone permission request error:', err);
      setMicStatus('denied');
    }
  };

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
    
    // Sync active state with backend so Unity ID mismatch never causes problems
    api.post('/progress/active', {
      moduleId: 'CareerCoach',
      subModuleTitle: `Mock Interview - ${jobTitle}`,
      jobTitle: jobTitle
    }).catch(e => console.error("Failed to sync active career coach state", e));

    return `/careercoach/index.html?token=${encodedToken}&name=${encodedName}&jobId=${jobId}&v=${cacheBuster}`;
  }, [token, userName, jobId, profileLoaded, cacheBuster]);

  // Listen for the UNITY_READY, REPORT_SAVED, and MIC_STATUS messages from the iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data === 'UNITY_READY') {
        setLoading(false);
      } else if (event.data === 'REPORT_SAVED') {
        navigate('/dashboard/reports');
      } else if (event.data && event.data.type === 'MIC_STATUS') {
        if (event.data.status === 'granted') setMicStatus('granted');
        if (event.data.status === 'denied') setMicStatus('denied');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [navigate]);

  // Speech and text communication bridges to iframe
  const startTalk = useCallback(() => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ type: 'START_TALK' }, '*');
      setIsTalking(true);
    }
  }, []);

  const stopTalk = useCallback(() => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ type: 'STOP_TALK' }, '*');
      setIsTalking(false);
    }
  }, []);

  const handleSendText = useCallback((e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ type: 'SEND_TEXT', text: chatInput.trim() }, '*');
      setChatInput('');
    }
  }, [chatInput]);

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

        {/* Center: Mic status and action */}
        <div className="flex items-center gap-3">
          {micStatus === 'granted' && (
            <span className="flex items-center text-xs font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
              Microphone Ready
            </span>
          )}

          {micStatus === 'denied' && (
            <div className="flex items-center gap-2">
              <span className="flex items-center text-xs font-semibold text-rose-300 bg-rose-950/80 border border-rose-500/40 px-3 py-1 rounded-full animate-pulse">
                <MicOff className="w-3.5 h-3.5 mr-1.5 text-rose-400" />
                Mic Blocked in Browser
              </span>
              <button
                onClick={() => setShowHelp(!showHelp)}
                className="text-xs text-amber-300 hover:text-white underline flex items-center"
              >
                <HelpCircle className="w-3.5 h-3.5 mr-1" />
                How to Fix
              </button>
            </div>
          )}

          {micStatus === 'prompt' && (
            <button
              onClick={requestMicPermission}
              className="flex items-center text-xs font-medium text-white bg-amber-600 hover:bg-amber-500 px-3 py-1.5 rounded-full shadow transition-all"
            >
              <Mic className="w-3.5 h-3.5 mr-1.5" />
              Allow Microphone
            </button>
          )}
        </div>

        <div className="text-white/60 text-xs font-medium uppercase tracking-widest">
          TFG Career Coach
        </div>
      </div>

      {/* Prominent Warning Banner if Mic is Blocked */}
      {(micStatus === 'denied' || showHelp) && (
        <div className="bg-rose-900/90 border-b border-rose-500/40 px-6 py-2.5 flex items-center justify-between text-xs text-rose-100 z-20">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              <strong>Microphone is blocked by Chrome:</strong> Click the <strong>camera/microphone icon</strong> in your browser address bar next to the website URL &rarr; Choose <strong>"Always allow"</strong> &rarr; <strong>Reload the page</strong> so the AI interviewer can hear you. You can also type your answers using the text bar below!
            </span>
          </div>
          <button 
            onClick={() => setShowHelp(false)}
            className="text-white/70 hover:text-white ml-4 font-bold"
          >
            &times;
          </button>
        </div>
      )}

      {/* iframe container */}
      <div className="flex-1 relative bg-black">
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1D1F4C] z-10">
            <Loader2 className="w-10 h-10 text-[#FFCC00] animate-spin mb-4" />
            <p className="text-white font-medium">Initializing AI Career Coach...</p>
          </div>
        )}
        
        {iframeUrl && (
          <iframe 
            ref={iframeRef}
            src={iframeUrl}
            className="w-full h-full border-none"
            allow="fullscreen; autoplay; camera; microphone; display-capture"
          />
        )}
      </div>

      {/* Bottom Interactive Interaction Bar */}
      {!loading && (
        <div className="bg-[#141539] border-t border-white/10 px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 z-20 shrink-0">
          {/* Push-to-talk button */}
          <div className="flex items-center gap-3">
            <button
              onMouseDown={startTalk}
              onMouseUp={stopTalk}
              onMouseLeave={() => isTalking && stopTalk()}
              onTouchStart={startTalk}
              onTouchEnd={stopTalk}
              className={`flex items-center gap-2 px-5 py-2 rounded-full font-semibold text-sm transition-all select-none shadow-lg ${
                isTalking 
                  ? 'bg-rose-600 text-white ring-4 ring-rose-400/50 scale-105 animate-pulse' 
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              <Mic className={`w-4 h-4 ${isTalking ? 'animate-bounce' : ''}`} />
              {isTalking ? 'Listening... (Release to Send)' : 'Hold to Speak'}
            </button>
            <span className="text-xs text-slate-400 hidden sm:inline">
              (Hold button or press <strong>[T]</strong> key in 3D scene)
            </span>
          </div>

          {/* Quick text input fallback */}
          <form onSubmit={handleSendText} className="flex-1 max-w-md flex items-center gap-2">
            <input 
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Or type your reply here and press Enter..."
              className="w-full bg-[#1D1F4C] text-sm text-white border border-white/20 rounded-full px-4 py-1.5 focus:outline-none focus:border-[#FFCC00]"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              className="bg-[#FFCC00] hover:bg-[#e6b800] disabled:opacity-40 text-black p-2 rounded-full transition-colors shrink-0"
              title="Send reply"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
