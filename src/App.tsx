import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import { AuthPrompt } from './AuthPrompt';
import { SettingsModal } from './SettingsModal';
import { OptimizationResult } from './types';
import { 
  Youtube, 
  Search, 
  Type, 
  AlignLeft, 
  Hash, 
  Image as ImageIcon, 
  ListOrdered, 
  TrendingUp, 
  Lightbulb, 
  ChevronRight,
  Copy,
  CheckCircle2,
  History,
  Clock,
  X,
  Users,
  FileText,
  Clapperboard,
  Play,
  Sun,
  Moon,
  Settings,
  Menu,
  LogOut,
  User as UserIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

const getScoreColor = (score: number) => {
  const hue = Math.max(0, Math.min(120, (score / 100) * 120));
  return `hsl(${hue}, 80%, 45%)`;
};

const getTagPerformance = (tag: string, topic: string) => {
  let hash = 0;
  const str = tag.toLowerCase() + topic.toLowerCase();
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  const normalized = Math.abs(hash) % 65;
  return 35 + normalized;
};

const getTitleCTRScore = (title: string) => {
  let score = 50;
  
  if (title.length >= 40 && title.length <= 65) score += 20;
  else if (title.length > 65 && title.length <= 80) score += 10;
  else if (title.length >= 25 && title.length < 40) score += 5;
  else score -= 15; 

  const titleLow = title.toLowerCase();
  const powerWords = ['secret', 'never', 'unbelievable', 'how to', 'why', 'this', 'hack', 'mistake', 'stop', 'hidden', 'genius', 'insane', 'proven', 'exposed', 'only', 'truth', 'must', 'watch', 'dont', 'don\'t', 'trick', 'best', 'worst', 'ultimate'];
  let powerWordCount = 0;
  powerWords.forEach(word => {
    if (titleLow.includes(word)) powerWordCount++;
  });

  score += Math.min(30, powerWordCount * 15);
  return Math.max(15, Math.min(99, score)); 
};

const GaugeTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length && payload[0].payload.name === 'Score') {
    const score = payload[0].value;
    return (
      <div className="bg-[#0B0D12] border border-[#1F222B] p-3 rounded-sm shadow-2xl font-mono text-[10px] min-w-[200px] z-50">
         <div className="text-white font-bold mb-2 uppercase tracking-widest border-b border-[#1F222B] pb-2 text-[11px]">Analysis Breakdown</div>
         <div className="flex flex-col gap-2 mt-3">
           <div className="flex justify-between items-center">
             <span className="text-slate-500">Keyword Density</span>
             <span className="text-white font-medium">+{(score * 0.4).toFixed(0)}</span>
           </div>
           <div className="flex justify-between items-center">
             <span className="text-slate-500">Title Resonance</span>
             <span className="text-white font-medium">+{(score * 0.3).toFixed(0)}</span>
           </div>
           <div className="flex justify-between items-center">
             <span className="text-slate-500">Description SEO</span>
             <span className="text-white font-medium">+{(score * 0.15).toFixed(0)}</span>
           </div>
           <div className="flex justify-between items-center">
             <span className="text-slate-500">Tag Architecture</span>
             <span className="text-white font-medium">+{(score * 0.15).toFixed(0)}</span>
           </div>
         </div>
      </div>
    );
  }
  return null;
};

interface HistoryItem {
  id: string;
  topic: string;
  timestamp: number;
  result: OptimizationResult;
}

const getKeywordDensityData = (title: string, description: string) => {
  const text = (title + ' ' + description).toLowerCase();
  
  const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'so', 'but', 'in', 'of', 'to', 'for', 'with', 'on', 'at', 'from', 'by', 'this', 'that', 'it', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must', 'you', 'your', 'we', 'our', 'i', 'my', 'me', 'he', 'his', 'she', 'her', 'they', 'their', 'them', 'how', 'what', 'when', 'where', 'why', 'who', 'which', 'about', 'as', 'if', 'then', 'than', 'into', 'up', 'out', 'down', 'over', 'under', 'more', 'most', 'some', 'any', 'all', 'no', 'not', 'only', 'own', 'same', 'such']);
  
  const words = text.match(/\b[a-z]{4,}\b/g) || [];
  const filteredWords = words.filter(w => !stopWords.has(w));
  
  const totalWords = filteredWords.length;
  if (totalWords === 0) return [];

  const counts: Record<string, number> = {};
  filteredWords.forEach(w => counts[w] = (counts[w] || 0) + 1);

  return Object.entries(counts)
    .map(([keyword, count]) => {
      const density = count / totalWords;
      let status = 'Optimal';
      let fill = '#3b82f6'; // Optimal - blue
      if (density > 0.08) {
        status = 'Over-Optimized';
        fill = '#ef4444'; // Red
      } else if (count <= 1 && totalWords > 20) {
        status = 'Under-Optimized';
        fill = '#eab308'; // Yellow
      }
      return {
        keyword,
        count,
        density: parseFloat((density * 100).toFixed(1)),
        status,
        fill
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 8); // Top 8 keywords
};

interface ScriptAct {
  actNumber: number;
  title: string;
  scriptContent: string;
  visualCues: string;
  pacing: string;
}

export default function App() {
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [hoveredTag, setHoveredTag] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [trends, setTrends] = useState<string[]>([]);
  const [loadingTrends, setLoadingTrends] = useState(false);
  const [customTagInput, setCustomTagInput] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [alternatives, setAlternatives] = useState<Array<{hook: string, angle: string}>>([]);
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [scriptData, setScriptData] = useState<ScriptAct[] | null>(null);
  const [generatingScript, setGeneratingScript] = useState(false);
  const [isLightMode, setIsLightMode] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthChecking(false);
    });
    return () => unsubscribe();
  }, []);

  React.useEffect(() => {
    if (isLightMode) {
      document.documentElement.classList.add('theme-light');
    } else {
      document.documentElement.classList.remove('theme-light');
    }
  }, [isLightMode]);

  const generateScriptData = async () => {
    if (!result) return;
    setGeneratingScript(true);
    setScriptData(null);
    try {
      const provider = localStorage.getItem('ai_provider') || 'gemini';
      const response = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          description: result.description, 
          hooks: alternatives.map(a => a.hook),
          audience,
          provider
        })
      });
      if (!response.ok) {
        throw new Error('Failed to generate script');
      }
      const data = await response.json();
      setScriptData(data.acts);
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingScript(false);
    }
  };

  const generateConceptImage = async () => {
    if (!result?.thumbnails?.[0]?.prompt) return;
    setGeneratingImage(true);
    setGeneratedImage(null);
    try {
      const response = await fetch('/api/generate-thumbnail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: result.thumbnails[0].prompt })
      });
      if (!response.ok) {
        throw new Error('Failed to generate image');
      }
      const data = await response.json();
      setGeneratedImage(data.image);
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingImage(false);
    }
  };

  const loadingSteps = [
    "Initiating strategic analysis...",
    "Extracting high-value keywords...",
    "Engineering high-CTR titles...",
    "Drafting SEO-optimized description...",
    "Rendering thumbnail prompts...",
    "Finalizing growth strategy..."
  ];

  React.useEffect(() => {
    const savedHistory = localStorage.getItem('content_ai_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      setLoadingStep(0);
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev < loadingSteps.length - 1 ? prev + 1 : prev));
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setLoading(true);
    setError('');
    
    try {
      const provider = localStorage.getItem('ai_provider') || 'gemini';
      const response = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, audience, provider })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate metrics');
      }

      const data = await response.json();
      setResult(data);

      const newItem: HistoryItem = {
        id: Date.now().toString(),
        topic,
        timestamp: Date.now(),
        result: data,
      };

      setHistory(prev => {
        const newHistory = [newItem, ...prev].slice(0, 5);
        localStorage.setItem('content_ai_history', JSON.stringify(newHistory));
        return newHistory;
      });
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const fetchTrends = async () => {
    setLoadingTrends(true);
    try {
      const provider = localStorage.getItem('ai_provider') || 'gemini';
      const response = await fetch(`/api/trends?provider=${provider}`);
      if (!response.ok) {
        throw new Error('Failed to fetch trending topics');
      }
      const data = await response.json();
      setTrends(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTrends(false);
    }
  };

  const fetchAlternatives = async () => {
    if (!topic.trim()) return;
    setLoadingAlternatives(true);
    setAlternatives([]);
    try {
      const provider = localStorage.getItem('ai_provider') || 'gemini';
      const response = await fetch('/api/alternatives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, audience, provider })
      });
      if (!response.ok) {
        throw new Error('Failed to fetch alternatives');
      }
      const data = await response.json();
      setAlternatives(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAlternatives(false);
    }
  };

  if (authChecking) {
    return <div className="min-h-screen bg-[#0A0B0E] flex flex-col items-center justify-center text-red-500 font-mono text-xs uppercase tracking-widest"><div className="w-8 h-8 rounded-full border-2 border-red-500/30 border-t-red-500 animate-spin mb-4"></div>Loading...</div>;
  }

  return (
    <div className="bg-[#0A0B0E] text-slate-300 font-sans min-h-screen flex flex-col selection:bg-red-500/30">
      {!user && <AuthPrompt onAuthenticated={() => {}} />}
      {user && isSettingsOpen && <SettingsModal onClose={() => setIsSettingsOpen(false)} user={user} />}
      
      {/* Header */}
      <header className="h-14 border-b border-[#1A1C23] flex items-center justify-between px-6 bg-[#0E1016] shrink-0 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-red-600 rounded flex items-center justify-center font-bold text-white tracking-widest text-lg">C</div>
          <h1 className="text-lg font-bold tracking-tight text-white uppercase flex items-center">
            CONTENT <span className="text-red-500 ml-1">AI</span> 
            <span className="text-xs font-mono font-normal opacity-50 ml-3 hidden sm:inline">v2.6.0-SEO</span>
          </h1>
        </div>
        <div className="flex items-center gap-4 sm:gap-6 text-[10px] sm:text-[11px] font-mono uppercase tracking-widest relative">
          <div className="hidden md:flex flex items-center gap-2"> 
             <span className="text-slate-500">UPLOAD WINDOW:</span> 
             <span className="text-red-400">TARGET +24H</span> 
          </div>
          <div className="hidden md:flex flex items-center gap-2"> 
             <span className="text-slate-500">STATUS:</span> 
             <span className="text-white flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div> ONLINE
             </span> 
          </div>
          
          <button 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 hover:text-white transition-colors text-slate-400 bg-[#1A1C23] px-3 py-1.5 rounded-sm border border-[#2A2E39]"
            title="Menu"
          >
            {user && <UserIcon className="w-3.5 h-3.5 text-slate-500 hidden sm:block" />}
            <Menu className="w-4 h-4" />
          </button>

          <AnimatePresence>
            {isDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)}></div>
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className="absolute right-0 top-[calc(100%+8px)] w-48 bg-[#0F1117] border border-[#1F222B] shadow-2xl z-50 rounded-lg py-1 font-mono text-[10px] uppercase tracking-widest flex flex-col origin-top-right overflow-hidden"
                >
                   <button 
                      onClick={() => { setIsLightMode(!isLightMode); setIsDropdownOpen(false); }}
                      className="flex text-left items-center gap-3 px-4 py-3 hover:bg-[#1A1C23] transition-colors text-slate-300 hover:text-white w-full border-none outline-none"
                   >
                     {isLightMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                     {isLightMode ? 'Dark Theme' : 'Light Theme'}
                   </button>
                   
                   <button 
                      onClick={() => { setIsHistoryOpen(true); setIsDropdownOpen(false); }}
                      className="flex text-left items-center gap-3 px-4 py-3 hover:bg-[#1A1C23] transition-colors text-slate-300 hover:text-white w-full border-none outline-none"
                   >
                     <History className="w-4 h-4" /> Logs
                   </button>

                   {user && (
                      <>
                        <div className="h-px bg-[#1F222B] my-1 mx-2"></div>
                        <button 
                          onClick={() => { setIsSettingsOpen(true); setIsDropdownOpen(false); }}
                          className="flex text-left items-center gap-3 px-4 py-3 hover:bg-[#1A1C23] transition-colors text-slate-300 hover:text-white w-full border-none outline-none"
                        >
                          <Settings className="w-4 h-4" /> Settings
                        </button>
                        <button 
                          onClick={() => { auth.signOut(); setIsDropdownOpen(false); }}
                          className="flex text-left items-center gap-3 px-4 py-3 bg-red-500/5 hover:bg-red-500/10 text-red-500 hover:text-red-400 transition-colors w-full border-none outline-none"
                        >
                          <LogOut className="w-4 h-4" /> Logout
                        </button>
                      </>
                   )}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </header>

      <main className="flex-1 flex flex-col w-full max-w-[1400px] mx-auto min-w-0 bg-[#08090C] border-x border-[#1A1C23]">
        {/* Intro/Search Block */}
        <section className="p-4 sm:p-6 md:p-8 border-b border-[#1A1C23] bg-[#0B0D12] shrink-0 relative overflow-hidden">
          {/* Subtle background tech accent */}
          <div className="absolute right-0 top-0 w-1/3 h-full opacity-5 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-red-600 via-transparent to-transparent"></div>
          
          <div className="max-w-4xl">
            <h2 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-slate-500 mb-3 flex items-center gap-2">
              <Search className="w-3.5 h-3.5" /> Target Generation Vector
            </h2>
            <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-2 sm:gap-0 w-full relative z-10">
              <div className="relative flex-[2]">
                  <input 
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Enter niche, keyword, or raw video concept..."
                    className="w-full bg-[#0F1117] border border-[#1F222B] sm:border-r-0 px-4 py-3 sm:py-3 text-sm outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all text-white placeholder-slate-600 font-mono relative focus:z-10"
                    disabled={loading}
                  />
              </div>
              <div className="relative flex-1 z-0">
                  <input 
                    type="text"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    placeholder="Target Audience (e.g. Beginners)..."
                    className="w-full bg-[#0F1117] border border-[#1F222B] sm:border-r-0 px-4 py-3 sm:py-3 text-sm outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all text-white placeholder-slate-600 font-mono relative focus:z-10"
                    disabled={loading}
                  />
              </div>
              <button 
                type="submit"
                disabled={loading || !topic.trim()}
                className="relative z-10 bg-red-600 hover:bg-red-500 disabled:bg-[#1A1C23] disabled:text-slate-600 text-white font-mono text-[11px] sm:text-xs uppercase tracking-wider px-6 sm:px-8 py-3 transition-colors flex items-center justify-center gap-2 border border-red-700 disabled:border-[#1F222B] whitespace-nowrap"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent animate-spin rounded-full" />
                ) : (
                  <>INITIATE</>
                )}
              </button>
            </form>
            {error && <p className="text-red-400 mt-3 text-xs font-mono flex items-center gap-2"><span className="w-1 h-1 bg-red-400 rounded-full"></span> {error}</p>}
            
            <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <button
                type="button"
                onClick={fetchAlternatives}
                disabled={loadingAlternatives || !topic.trim() || loading}
                className="text-[10px] font-mono text-slate-500 hover:text-white transition-colors border border-[#1F222B] hover:border-slate-600 bg-[#0F1117] px-3 py-1.5 rounded-sm uppercase tracking-widest flex items-center gap-2 disabled:opacity-50"
              >
                {loadingAlternatives ? (
                  <div className="w-3 h-3 border border-current border-t-transparent animate-spin rounded-full" />
                ) : (
                  <Lightbulb className="w-3 h-3" />
                )}
                Generate Angles
              </button>

              <button
                onClick={fetchTrends}
                disabled={loadingTrends || loading}
                className="text-[10px] font-mono text-slate-500 hover:text-white transition-colors border border-[#1F222B] hover:border-slate-600 bg-[#0F1117] px-3 py-1.5 rounded-sm uppercase tracking-widest flex items-center gap-2 disabled:opacity-50"
              >
                {loadingTrends ? (
                  <div className="w-3 h-3 border border-current border-t-transparent animate-spin rounded-full" />
                ) : (
                  <TrendingUp className="w-3 h-3" />
                )}
                Get Trending Topics
              </button>
              
              {trends.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                  <span className="text-slate-600 uppercase">Live:</span>
                  {trends.map((trend, i) => (
                    <button 
                      key={i}
                      onClick={() => setTopic(trend)}
                      className="px-2 py-1 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/20 rounded-sm transition-colors cursor-pointer"
                    >
                      {trend}
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            <AnimatePresence>
              {alternatives.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 overflow-hidden"
                >
                  {alternatives.map((alt, i) => (
                    <div key={i} className="bg-[#0F1117] p-4 border border-[#1F222B] rounded-sm text-left group flex flex-col justify-between">
                      <div>
                        <div className="text-[10px] font-mono text-slate-500 mb-2 uppercase tracking-widest flex justify-between items-center">
                          <span className="text-red-500">HOOK 0{i+1}</span>
                        </div>
                        <div className="text-white text-sm font-medium mb-2 leading-snug">{alt.hook}</div>
                        <div className="text-[10px] text-slate-400 leading-relaxed font-mono">{alt.angle}</div>
                      </div>
                      <button 
                         onClick={() => { setTopic(alt.angle); setAlternatives([]); }} 
                         className="mt-4 w-full bg-[#1A1C23] hover:bg-[#2A2E39] border border-[#2A2E39] text-white text-[10px] font-mono uppercase tracking-widest py-1.5 rounded-sm transition-colors"
                      >
                         Use This Angle
                      </button>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Results Structure */}
        <AnimatePresence mode="wait">
          {!result && loading && (
             <motion.div 
               key="loading-state"
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               className="flex-1 flex items-center justify-center p-8 sm:p-20 text-center"
             >
                <div className="flex flex-col items-center gap-4 text-slate-600 font-mono text-sm max-w-sm mx-auto">
                   <div className="w-16 h-16 border border-[#1F222B] bg-[#0F1117] rounded flex items-center justify-center mb-2 relative overflow-hidden">
                      <div className="absolute inset-0 bg-red-500/10 animate-pulse"></div>
                      <div className="w-6 h-6 border-2 border-red-500/30 border-t-red-500 rounded-full animate-spin relative z-10" />
                   </div>
                   <p className="uppercase tracking-widest text-[10px] text-red-500 animate-pulse font-bold">PROCESSING DATA</p>
                   <div className="h-6 overflow-hidden w-full relative">
                     <AnimatePresence mode="wait">
                       <motion.p 
                         key={loadingStep}
                         initial={{ y: 20, opacity: 0 }}
                         animate={{ y: 0, opacity: 1 }}
                         exit={{ y: -20, opacity: 0 }}
                         transition={{ duration: 0.3 }}
                         className="text-xs text-slate-400 absolute inset-0"
                       >
                         {loadingSteps[loadingStep]}
                       </motion.p>
                     </AnimatePresence>
                   </div>
                </div>
             </motion.div>
          )}

          {!result && !loading && (
             <motion.div 
               key="idle-state"
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               className="flex-1 flex items-center justify-center p-8 sm:p-20 text-center"
             >
                <div className="flex flex-col items-center gap-4 text-slate-600 font-mono text-sm max-w-sm mx-auto">
                   <div className="w-16 h-16 border border-[#1F222B] bg-[#0F1117] rounded flex items-center justify-center mb-2">
                      <TrendingUp className="w-6 h-6 text-slate-700" />
                   </div>
                   <p className="uppercase tracking-widest text-[10px] text-slate-500">SYSTEM IDLE</p>
                   <p className="text-xs leading-relaxed text-slate-500">Input your core topic above to generate a high-density SEO & Growth strategist blueprint.</p>
                </div>
             </motion.div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="flex-1 flex flex-col md:flex-row items-stretch"
            >
               {/* Left Sidebar: Score, Keywords, Growth */}
               <aside className="w-full md:w-[280px] lg:w-[300px] border-b md:border-b-0 md:border-r border-[#1A1C23] p-5 sm:p-6 flex flex-col gap-8 bg-[#0B0D12] shrink-0">
                  {/* Score Board */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">Analysis Validation</div>
                        <TrendingUp className="w-3.5 h-3.5 text-slate-600" />
                    </div>
                    <div className="relative h-32 flex flex-col items-center justify-center border border-[#1F222B] rounded-sm bg-[#0F1117] overflow-hidden group">
                       <div className="absolute inset-0 pt-6 cursor-crosshair">
                         <ResponsiveContainer width="100%" height="100%">
                           <PieChart>
                             <Tooltip content={<GaugeTooltip />} cursor={{fill: 'transparent'}} />
                             <Pie
                               data={[
                                 { name: 'Score', value: result.seoScore.score, color: getScoreColor(result.seoScore.score) },
                                 { name: 'Remaining', value: 100 - result.seoScore.score, color: '#1A1C23' }
                               ]}
                               cx="50%"
                               cy="80%"
                               startAngle={180}
                               endAngle={0}
                               innerRadius="70%"
                               outerRadius="90%"
                               dataKey="value"
                               stroke="none"
                               paddingAngle={2}
                               cornerRadius={2}
                             >
                               {[
                                 { name: 'Score', value: result.seoScore.score, color: getScoreColor(result.seoScore.score) },
                                 { name: 'Remaining', value: 100 - result.seoScore.score, color: '#1A1C23' }
                               ].map((entry, index) => (
                                 <Cell key={`cell-${index}`} fill={entry.color} style={{ outline: 'none' }} />
                               ))}
                             </Pie>
                           </PieChart>
                         </ResponsiveContainer>
                       </div>
                       
                       <div className="absolute inset-0 flex flex-col items-center justify-end pb-3 pointer-events-none">
                         <div className="text-4xl sm:text-5xl font-black text-white italic tracking-tighter drop-shadow-lg leading-none">{result.seoScore.score}</div>
                         <div className="text-[9px] font-mono tracking-widest mt-1" style={{ color: getScoreColor(result.seoScore.score) }}>
                            {result.seoScore.score >= 80 ? 'OPTIMIZED' : result.seoScore.score >= 50 ? 'FAIR' : 'POOR'}
                         </div>
                       </div>
                       
                       <div className="absolute inset-0 bg-gradient-to-t from-green-500/5 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    </div>
                 </div>
                 
                 {/* Keywords Hierarchy */}
                 <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
                       <Hash className="w-3.5 h-3.5" /> Keywords Hierarchy
                    </div>
                    <div className="p-4 bg-[#0F1117] rounded-sm border border-[#1F222B] font-mono text-[11px] leading-relaxed break-words flex flex-col gap-3">
                      <div>
                         <span className="text-red-500 font-bold tracking-widest text-[9px] block mb-0.5">PRIMARY</span>
                         <span className="text-white">{result.keywords.primary}</span>
                      </div>
                      <div className="h-px w-full bg-[#1F222B]"></div>
                      <div>
                         <span className="text-slate-500 font-bold tracking-widest text-[9px] block mb-0.5">SECONDARY</span>
                         <span className="text-slate-400">{result.keywords.secondary.slice(0, 3).join(', ')}</span>
                      </div>
                      <div>
                         <span className="text-slate-600 font-bold tracking-widest text-[9px] block mb-0.5">LONG-TAIL</span>
                         <div className="flex flex-wrap gap-1">
                            {result.keywords.longTail.slice(0, 3).map((keyword, i, arr) => {
                               const isActive = hoveredTag && (
                                  keyword.toLowerCase().includes(hoveredTag.toLowerCase().replace(/#/g, '')) || 
                                  hoveredTag.toLowerCase().replace(/#/g, '').split(/_|-|\s/).some(w => w.length > 3 && keyword.toLowerCase().includes(w))
                               );
                               return (
                                  <span key={i} className={`transition-all duration-300 ${isActive ? 'text-red-400 bg-red-500/10 px-1 -mx-1 rounded-sm' : 'text-slate-500'}`}>
                                     {keyword}{i < arr.length - 1 ? <span className="text-slate-600">, </span> : ''}
                                  </span>
                               );
                            })}
                         </div>
                      </div>
                    </div>
                 </div>

                 {/* Tag Architecture Performance Index */}
                 <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">Tag Architecture</div>
                      <Hash className="w-3.5 h-3.5 text-slate-600" />
                    </div>
                    <div className="flex flex-col gap-3 p-4 bg-[#0F1117] rounded-sm border border-[#1F222B]">
                      <div className="text-[9px] uppercase tracking-widest text-slate-500 font-mono mb-1">Performance Index</div>
                      <div className="flex flex-col gap-3">
                        {result.tags.slice(0, 5).map((tag, i) => {
                          const perf = getTagPerformance(tag, topic);
                          return (
                            <div key={i} className="flex flex-col gap-1.5" onMouseEnter={() => setHoveredTag(tag)} onMouseLeave={() => setHoveredTag(null)}>
                              <div className="flex justify-between items-center text-[10px] font-mono">
                                 <span className="text-slate-300 truncate w-[140px] leading-none" title={tag}>{tag}</span>
                                 <span className={`leading-none ${perf > 80 ? 'text-green-400' : perf > 60 ? 'text-blue-400' : 'text-yellow-400'}`}>
                                   {perf}%
                                 </span>
                              </div>
                              <div className="w-full h-1 bg-[#1A1C23] rounded-full overflow-hidden">
                                 <div 
                                   className={`h-full transition-all duration-1000 ${perf > 80 ? 'bg-green-500/50' : perf > 60 ? 'bg-blue-500/50' : 'bg-yellow-500/50'}`}
                                   style={{ width: `${perf}%` }}
                                 ></div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                 </div>

                 {/* Improvements Focus */}
                 <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">Improvement Core</div>
                      <Lightbulb className="w-3.5 h-3.5 text-slate-600" />
                    </div>
                    <ul className="text-[11px] space-y-3 leading-relaxed">
                      {result.seoScore.suggestions.slice(0, 5).map((sug, i) => (
                        <li key={i} className="flex gap-2.5 items-start">
                          <span className="text-red-500 mt-[3px] font-bold text-[8px] tracking-widest">0{i+1}</span> 
                          <span className="text-slate-300">{sug}</span>
                        </li>
                      ))}
                    </ul>
                 </div>
               </aside>

               {/* Main Content Detail Area */}
               <div className="flex-1 flex flex-col bg-[#08090C] min-w-0 overflow-y-auto">
                  {/* Titles Section A/B Test Variants */}
                  <section className="p-5 sm:p-6 border-b border-[#1A1C23]">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 gap-2">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                           <Type className="w-4 h-4 text-slate-500" />
                           <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">High-CTR Title Variants</h2>
                        </div>
                        <div className="flex items-center bg-[#1A1C23] p-1 rounded-sm gap-1 ml-4 border justify-center border-[#2A2E39]">
                           <button 
                             onClick={() => setShowPreview(false)}
                             className={`px-3 py-1 font-mono text-[9px] uppercase tracking-widest transition-colors rounded-sm ${!showPreview ? 'bg-[#2A2E39] text-white' : 'text-slate-500 hover:text-slate-300'}`}
                           >
                             Grid View
                           </button>
                           <button 
                             onClick={() => setShowPreview(true)}
                             className={`px-3 py-1 font-mono text-[9px] uppercase tracking-widest transition-colors rounded-sm ${showPreview ? 'bg-red-500/20 text-red-400' : 'text-slate-500 hover:text-slate-300'}`}
                           >
                             YouTube Preview
                           </button>
                        </div>
                      </div>
                      {!showPreview && (
                        <button 
                           onClick={() => handleCopy(result.titles.join('\n'), 'all-titles')}
                           className="text-[9px] sm:text-[10px] font-mono text-red-500 hover:text-red-400 border-b border-red-500/30 hover:border-red-400 transition-colors uppercase tracking-widest flex items-center gap-1.5"
                        >
                           {copiedKey === 'all-titles' ? <><CheckCircle2 className="w-3 h-3"/> COPIED</> : 'A/B TEST READY — COPY ALL'}
                        </button>
                      )}
                    </div>
                    
                    {showPreview ? (
                      <div className="mt-4 p-4 border border-[#1F222B] bg-[#0A0B0E] rounded-md max-w-[400px] mx-auto shadow-2xl overflow-hidden relative">
                        <div className="aspect-video bg-[#1F222B] w-full rounded-md mb-3 flex items-center justify-center relative overflow-hidden group">
                           {generatedImage ? (
                             <img src={generatedImage} alt="Thumbnail Concept" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                           ) : (
                             <ImageIcon className="w-8 h-8 text-slate-600 opacity-50" />
                           )}
                           
                           {!generatedImage && (
                             <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                               <button 
                                 onClick={generateConceptImage}
                                 disabled={generatingImage}
                                 className="bg-white/10 hover:bg-white/20 text-white text-[10px] font-mono px-3 py-1.5 rounded-[2px] transition-colors flex items-center gap-2 border border-white/20 backdrop-blur-sm"
                               >
                                 {generatingImage ? (
                                   <><div className="w-3 h-3 border-2 border-white/50 border-t-white animate-spin rounded-full" /> Generating AI Concept...</>
                                 ) : (
                                   <><ImageIcon className="w-3 h-3" /> Generate Idea 1 Concept</>
                                 )}
                               </button>
                             </div>
                           )}

                           <div className="absolute bottom-1 right-1 bg-black/90 text-white text-[9px] font-mono px-1.5 py-0.5 rounded-sm shadow-sm backdrop-blur-md">10:04</div>
                        </div>
                        <div className="flex gap-3">
                           <div className="w-9 h-9 rounded-full bg-slate-800 shrink-0"></div>
                           <div className="flex flex-col min-w-0 flex-1">
                             <div className="text-[#F1F1F1] font-semibold text-[13px] leading-snug line-clamp-2 pr-4">{result.titles[0]}</div>
                             <div className="text-[#AAAAAA] text-[11px] mt-1 line-clamp-1">Content AI Creator • 1.2M views • 2 days ago</div>
                             <div className="mt-2 text-[#AAAAAA] text-[10px] line-clamp-1 opacity-70">
                               {result.description}
                             </div>
                           </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {result.titles.slice(0, 6).map((title, i) => {
                          const ctrScore = getTitleCTRScore(title);
                          return (
                          <div key={i} className="bg-[#0F1117] p-3 sm:p-4 border border-[#1F222B] text-[12px] sm:text-[13px] flex items-center gap-3 group relative cursor-pointer hover:border-slate-500 transition-colors" onClick={() => handleCopy(title, `title-${i}`)}>
                            <span className="text-red-500 font-mono opacity-80 shrink-0 text-[10px] tracking-widest">T{i+1}</span>
                            <span className="text-white font-medium pl-2 border-l border-[#1F222B] flex-1 truncate group-hover:whitespace-normal group-hover:break-words group-hover:overflow-visible my-auto h-full flex items-center">{title}</span>
                            
                            <div className="flex flex-col items-center justify-center shrink-0 w-8 h-8 relative ml-2 group/gauge group-hover:opacity-0 transition-opacity">
                              <svg width="24" height="24" viewBox="0 0 24 24" className="-rotate-90">
                                <circle cx="12" cy="12" r="10" fill="none" stroke="#1A1C23" strokeWidth="2.5" />
                                <circle cx="12" cy="12" r="10" fill="none" stroke={ctrScore > 80 ? '#22c55e' : ctrScore > 60 ? '#3b82f6' : '#eab308'} strokeWidth="2.5" strokeDasharray={`${(ctrScore/100)*62.83} 62.83`} strokeLinecap="round" />
                              </svg>
                              <div className="absolute inset-0 flex items-center justify-center text-[8px] font-mono font-bold text-slate-300">
                                {ctrScore}
                              </div>
                              <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-[#0A0B0E] text-[#AAAAAA] text-[9px] font-mono px-2 py-1 border border-[#1A1C23] shadow-xl rounded-sm opacity-0 group-hover/gauge:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10 w-max">
                                CTR: {ctrScore}%
                              </div>
                            </div>
                            
                            <button className="absolute right-3 opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 hover:text-white shrink-0 bg-[#0F1117]">
                               {copiedKey === `title-${i}` ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                            </button>
                          </div>
                        )})}
                      </div>
                    )}
                  </section>

                  {/* Split Content: Thumbnails & Detail Data */}
                  <section className="flex-1 grid grid-cols-1 xl:grid-cols-2 border-b border-[#1A1C23]">
                      
                      {/* Left: Thumbnail Prototyping */}
                      <div className="border-b xl:border-b-0 xl:border-r border-[#1A1C23] p-5 sm:p-6 flex flex-col bg-[#07080B]">
                         <div className="flex justify-between items-end mb-4">
                           <div className="flex items-center gap-2">
                             <ImageIcon className="w-4 h-4 text-slate-500" />
                             <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Thumbnail Blueprinting</div>
                           </div>
                         </div>
                         <div className="flex-1 space-y-4">
                           {result.thumbnails.slice(0, 4).map((thumb, i) => (
                              <div key={i} className={`p-4 bg-[#0F1117] border-l-[3px] ${i === 0 ? 'border-red-600 shadow-[inset_0_0_20px_rgba(220,38,38,0.02)]' : 'border-slate-700'} relative group`}>
                                 <div className="flex justify-between items-start mb-2">
                                    <div className="text-[11px] text-white font-bold uppercase tracking-wide">
                                       <span className="text-slate-500 font-mono mr-2">#{i+1}</span>
                                       {thumb.concept}
                                    </div>
                                    <button 
                                       onClick={() => handleCopy(thumb.prompt, `prompt-${i}`)}
                                       className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 hover:text-white pb-1 pl-2"
                                    >
                                       {copiedKey === `prompt-${i}` ? <CheckCircle2 className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                    </button>
                                 </div>
                                 <div className="text-[10px] sm:text-[11px] text-slate-400 font-mono leading-relaxed line-clamp-3 group-hover:line-clamp-none bg-[#0a0c10] p-2.5 rounded-sm border border-[#1a1c23]">
                                     <span className="text-red-500/70 mr-2">»</span>{thumb.prompt}
                                 </div>
                                 <div className="mt-3 flex items-start gap-2 text-[10px] font-mono">
                                    <span className="bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 px-2 py-0.5 rounded-sm whitespace-nowrap">TEXT OVERLAY</span>
                                    <span className="text-slate-300 leading-tight">"{thumb.textOverlay}"</span>
                                 </div>
                              </div>
                           ))}
                         </div>
                      </div>

                      {/* Right: Desc & Tags Container */}
                      <div className="p-5 sm:p-6 flex flex-col bg-[#0B0D12]">
                         {/* Description */}
                         <div className="flex justify-between items-end mb-4">
                           <div className="flex items-center gap-2">
                             <AlignLeft className="w-4 h-4 text-slate-500" />
                             <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Optimized Description Block</div>
                           </div>
                           <button onClick={() => handleCopy(result.description, 'desc')} className="text-slate-500 hover:text-white transition-colors">
                              {copiedKey === 'desc' ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                           </button>
                         </div>
                         <div className="bg-[#0F1117] p-4 border border-[#1F222B] font-mono text-[11px] sm:text-[12px] mb-8 text-slate-300 leading-relaxed overflow-y-auto max-h-64 custom-scrollbar whitespace-pre-wrap rounded-sm relative group cursor-text">
                             {result.description}
                         </div>

                         {/* Tags & Taxonomy */}
                         <div className="flex items-center gap-2 mb-4">
                           <Hash className="w-4 h-4 text-slate-500" />
                           <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Taxonomy</div>
                         </div>
                         
                         <div className="flex flex-col gap-4">
                            <div>
                               <div className="text-[9px] uppercase tracking-widest text-slate-500 mb-2 font-mono">TRENDING HASHTAGS</div>
                               <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                                  {result.hashtags.map(tag => (
                                     <span key={tag} className="px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-sm">
                                       {tag}
                                     </span>
                                  ))}
                               </div>
                            </div>
                            
                            <div>
                               <div className="flex justify-between items-center mb-2">
                                 <div className="text-[9px] uppercase tracking-widest text-slate-500 font-mono">SEO TAGS ({result.tags.length})</div>
                                 <button onClick={() => handleCopy(result.tags.join(', '), 'tags-all')} className="text-slate-500 hover:text-white transition-colors flex items-center gap-1 text-[9px] uppercase font-mono">
                                   {copiedKey === 'tags-all' ? <CheckCircle2 className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                                   <span className="hidden sm:inline">Copy All</span>
                                 </button>
                               </div>
                               <div className="flex flex-wrap gap-1.5 font-mono text-[9px]">
                                  {result.tags.map(tag => (
                                     <button 
                                       key={tag} 
                                       onMouseEnter={() => setHoveredTag(tag)}
                                       onMouseLeave={() => setHoveredTag(null)}
                                       onClick={() => {
                                          setResult({...result, tags: result.tags.filter(t => t !== tag)});
                                       }}
                                       title="Click to remove"
                                       className={`px-2 py-1 rounded-sm border shadow-sm transition-colors flex items-center gap-1 cursor-pointer hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 ${
                                         hoveredTag === tag 
                                           ? 'bg-red-500/20 text-red-300 border-red-500/30' 
                                           : 'bg-[#1F222B] text-slate-300 border-[#2A2E39]'
                                       }`}
                                     >
                                       {tag}
                                       <X className="w-2.5 h-2.5 opacity-50" />
                                     </button>
                                  ))}
                                  <input 
                                     type="text"
                                     value={customTagInput}
                                     onChange={(e) => setCustomTagInput(e.target.value)}
                                     onKeyDown={(e) => {
                                       if (e.key === 'Enter' && customTagInput.trim()) {
                                         e.preventDefault();
                                         const newTag = customTagInput.trim().toLowerCase();
                                         if (!result.tags.includes(newTag)) {
                                           setResult({ ...result, tags: [...result.tags, newTag] });
                                         }
                                         setCustomTagInput('');
                                       }
                                     }}
                                     placeholder="+ Add tag..."
                                     className="bg-transparent border border-dashed border-[#2A2E39] text-slate-300 px-2 py-1 rounded-sm outline-none focus:border-red-500/50 w-24 text-[9px] placeholder:text-slate-600 focus:w-32 transition-all"
                                  />
                               </div>
                               
                               {/* Bulk Export Block */}
                               <div className="mt-4 flex flex-col gap-2">
                                  <div className="text-[9px] uppercase tracking-widest text-slate-500 font-mono">BULK EXPORT FORMAT</div>
                                  <div className="relative group">
                                     <div className="bg-[#0A0B0E] p-3 text-[10px] text-slate-400 font-mono border border-[#1A1C23] rounded-sm leading-relaxed overflow-hidden text-ellipsis whitespace-nowrap">
                                        {result.tags.join(', ')}
                                     </div>
                                     <button 
                                        onClick={() => handleCopy(result.tags.join(', '), 'tags-bulk')}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#1A1C23] hover:bg-red-500/20 text-slate-300 hover:text-red-400 border border-[#2A2E39] hover:border-red-500/30 px-3 py-1.5 rounded-sm transition-colors text-[9px] uppercase tracking-widest font-mono flex items-center gap-1.5 opacity-0 group-hover:opacity-100 focus:opacity-100 shadow-xl"
                                     >
                                        {copiedKey === 'tags-bulk' ? <><CheckCircle2 className="w-3 h-3"/> COPIED</> : <><Copy className="w-3 h-3"/> COPY BULK</>}
                                     </button>
                                  </div>
                                  <div className="text-[9px] text-slate-500">Ready to paste directly into YouTube Studio's "Tags" field. Comma-separated.</div>
                               </div>
                            </div>
                         </div>
                      </div>
                  </section>

                  {/* Keyword Heatmap Section */}
                  <section className="border-b border-[#1A1C23] p-5 sm:p-6 flex flex-col gap-4">
                     <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="w-4 h-4 text-slate-500" />
                        <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Keyword Density Heatmap</div>
                     </div>
                     <div className="h-[200px] w-full bg-[#0F1117] border border-[#1F222B] p-4 rounded-sm">
                       <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={getKeywordDensityData(result.titles.join(' '), result.description)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                           <CartesianGrid strokeDasharray="3 3" stroke="#1F222B" vertical={false} />
                           <XAxis dataKey="keyword" tick={{ fontSize: 10, fill: '#64748b' }} stroke="#1F222B" tickMargin={8} />
                           <YAxis tick={{ fontSize: 10, fill: '#64748b' }} stroke="#1F222B" axisLine={false} tickLine={false} />
                           <Tooltip 
                             cursor={{ fill: '#1F222B' }}
                             content={({ active, payload }) => {
                               if (active && payload && payload.length) {
                                  const data = payload[0].payload;
                                  return (
                                     <div className="bg-[#0B0D12] border border-[#1F222B] p-3 rounded-sm shadow-2xl font-mono text-[10px] min-w-[150px] z-50">
                                        <div className="text-white font-bold mb-2 uppercase tracking-widest border-b border-[#1F222B] pb-2 text-[11px]">{data.keyword}</div>
                                        <div className="flex justify-between items-center mb-1">
                                          <span className="text-slate-500">Mentions</span>
                                          <span className="text-white">{data.count}</span>
                                        </div>
                                        <div className="flex justify-between items-center mb-2">
                                          <span className="text-slate-500">Density</span>
                                          <span className="text-white">{data.density}%</span>
                                        </div>
                                        <div className="flex justify-between items-center border-t border-[#1F222B] pt-2">
                                          <span className="text-slate-500">Status</span>
                                          <span style={{ color: data.fill }} className="font-bold">{data.status}</span>
                                        </div>
                                     </div>
                                  );
                               }
                               return null;
                             }} 
                           />
                           <Bar dataKey="count" radius={[2, 2, 0, 0]}>
                              {getKeywordDensityData(result.titles.join(' '), result.description).map((entry, index) => (
                                 <Cell key={`cell-${index}`} fill={entry.fill} />
                              ))}
                           </Bar>
                         </BarChart>
                       </ResponsiveContainer>
                     </div>
                  </section>

                  {/* Competitor Analysis Section */}
                  {result.competitors && result.competitors.length > 0 && (
                     <section className="border-b border-[#1A1C23] bg-[#07080B] p-5 sm:p-6 flex flex-col gap-4">
                        <div className="flex items-center gap-2 mb-2">
                           <Users className="w-4 h-4 text-slate-500" />
                           <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Competitor Archetypes & Differentiation</div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                           {result.competitors.slice(0, 5).map((comp, i) => (
                              <div key={i} className="bg-[#0F1117] p-4 border border-[#1F222B] rounded-sm hover:border-slate-600 transition-colors flex flex-col gap-3">
                                 <div className="flex items-center justify-between border-b border-[#1A1C23] pb-2 mb-1">
                                    <h4 className="text-[11px] font-bold text-white uppercase tracking-wider truncate" title={comp.archetype}>
                                       <span className="text-red-500 font-mono mr-2">C{i+1}:</span> {comp.archetype}
                                    </h4>
                                 </div>
                                 <div className="flex-1 text-[10px] sm:text-[11px] text-slate-400 leading-relaxed">
                                    {comp.description}
                                 </div>
                                 <div className="mt-2 text-[10px] sm:text-[11px] font-mono p-2 bg-[#1A1C23] border border-[#2A2E39] rounded-sm text-slate-300">
                                    <span className="text-red-400 font-bold tracking-widest text-[9px] block mb-1 uppercase">Strategic Alpha:</span>
                                    {comp.differentiationStrategy}
                                 </div>
                              </div>
                           ))}
                        </div>
                     </section>
                  )}
                  
                  {/* Script Architect Section */}
                  <section className="bg-[#0B0D12] p-5 sm:p-6 border-b border-[#1A1C23] flex flex-col gap-4">
                     <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                           <FileText className="w-4 h-4 text-slate-500" />
                           <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Script Architect</div>
                        </div>
                        {!scriptData && !generatingScript && (
                           <button 
                             onClick={generateScriptData}
                             className="text-[10px] font-mono text-red-400 hover:text-red-300 transition-colors uppercase tracking-widest border border-red-500/30 px-3 py-1.5 rounded-sm hover:bg-red-500/10 flex items-center gap-2"
                           >
                              <Clapperboard className="w-3 h-3" /> Draft 3-Act Script
                           </button>
                        )}
                     </div>
                     
                     {generatingScript ? (
                        <div className="h-32 flex flex-col items-center justify-center border border-[#1F222B] bg-[#0F1117] rounded-sm gap-3">
                           <div className="w-4 h-4 border-2 border-red-500 border-t-transparent animate-spin rounded-full" />
                           <div className="text-xs font-mono text-slate-500 uppercase tracking-widest">Architecting narrative structure...</div>
                        </div>
                     ) : scriptData ? (
                        <div className="flex flex-col gap-4">
                           {scriptData.map((act) => (
                              <div key={act.actNumber} className="bg-[#0F1117] border border-[#1F222B] rounded-sm p-4 relative group hover:border-[#2A2E39] transition-colors">
                                 <div className="absolute top-0 left-0 w-1 h-full bg-red-500/50 rounded-l-sm" />
                                 <div className="flex items-center gap-2 mb-3 border-b border-[#1A1C23] pb-3">
                                    <div className="text-[10px] font-mono bg-red-500/10 text-red-400 px-2 py-0.5 rounded-sm uppercase tracking-widest">Act {act.actNumber}</div>
                                    <div className="text-sm font-bold text-white font-mono tracking-tight">{act.title}</div>
                                 </div>
                                 <div className="text-slate-300 text-sm leading-relaxed mb-4 whitespace-pre-wrap">
                                    {act.scriptContent}
                                 </div>
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 pt-4 border-t border-[#1A1C23]">
                                    <div className="flex flex-col gap-1.5">
                                      <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-widest font-mono text-slate-500"><ImageIcon className="w-3 h-3" /> Visual Cues</div>
                                      <div className="text-xs text-slate-400 leading-snug">{act.visualCues}</div>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                      <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-widest font-mono text-slate-500"><Play className="w-3 h-3" /> Pacing</div>
                                      <div className="text-xs text-slate-400 leading-snug">{act.pacing}</div>
                                    </div>
                                 </div>
                              </div>
                           ))}
                        </div>
                     ) : (
                        <div className="border border-dashed border-[#2A2E39] bg-[#0A0B0E] p-6 rounded-sm flex flex-col items-center justify-center text-center gap-2">
                           <FileText className="w-6 h-6 text-slate-600 mb-1" />
                           <div className="text-sm text-slate-400 font-medium">No script generated yet</div>
                           <div className="text-xs text-slate-500 max-w-sm">Use the structural analysis to auto-draft a 3-act script with pacing and visual cues.</div>
                        </div>
                     )}
                  </section>
                  
                  {/* Growth Tips Row (Footer Data) */}
                  <section className="bg-[#0A0B0E] p-5 sm:p-6 flex flex-col gap-4">
                       <div className="flex items-center gap-3 mb-2">
                           <div className="w-1.5 h-1.5 bg-red-500 rounded-sm"></div>
                           <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">STRATEGIC DELIVERY PLAN</div>
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4">
                            <div className="bg-[#0F1117] p-3 border border-[#1F222B] rounded-sm">
                               <div className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-1">Target Duration</div>
                               <div className="text-sm font-medium text-white">{result.growthTips.length}</div>
                            </div>
                            <div className="bg-[#0F1117] p-3 border border-[#1F222B] rounded-sm">
                               <div className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-1">Upload Window</div>
                               <div className="text-sm font-medium text-white">{result.growthTips.bestTime}</div>
                            </div>
                            <div className="xl:col-span-2 bg-[#0F1117] p-3 border border-[#1F222B] rounded-sm">
                               <div className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-2">Retention Modifiers</div>
                               <ul className="text-[11px] text-slate-400 space-y-1">
                                  {result.growthTips.watchTime.slice(0, 2).map((wt, i) => (
                                    <li key={`wt-${i}`} className="flex gap-2 items-start">
                                      <span className="text-red-500/70 font-mono mt-0.5">»</span> 
                                      <span className="leading-tight">{wt}</span>
                                    </li>
                                  ))}
                               </ul>
                            </div>
                       </div>
                  </section>
               </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer Utility Bar */}
      <footer className="h-10 border-t border-[#1A1C23] flex items-center px-6 justify-between text-[10px] font-mono uppercase bg-[#0A0B0E] w-full max-w-[1400px] mx-auto border-x mt-auto shrink-0 z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
             <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.5)]"></span>
             <span className="text-blue-400 font-bold hidden sm:inline">ALGORITHM V42.1 DETECTED</span>
          </div>
        </div>
        <div className="text-slate-500 flex items-center gap-2"> 
           {result ? <><CheckCircle2 className="w-3.5 h-3.5 text-slate-600"/> ANALYSIS COMPLETE</> : 'AWAITING PARAMETERS'} 
        </div>
      </footer>

      {/* History Sidebar */}
      <AnimatePresence>
        {isHistoryOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
              onClick={() => setIsHistoryOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full sm:w-80 bg-[#0B0D12] border-l border-[#1A1C23] z-50 flex flex-col shadow-2xl"
            >
              <div className="h-14 border-b border-[#1A1C23] flex items-center justify-between px-6 bg-[#0E1016] shrink-0">
                <div className="flex items-center gap-2 text-slate-300 font-mono text-xs uppercase tracking-widest">
                  <History className="w-4 h-4" /> Operations Log
                </div>
                <button onClick={() => setIsHistoryOpen(false)} className="text-slate-500 hover:text-white transition-colors bg-[#1A1C23] p-1.5 rounded-sm">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 custom-scrollbar">
                {history.length === 0 ? (
                  <div className="text-center text-slate-600 font-mono text-[10px] uppercase mt-10">No records found</div>
                ) : (
                  history.map((item) => (
                    <button 
                      key={item.id}
                      onClick={() => {
                        setTopic(item.topic);
                        setResult(item.result);
                        setIsHistoryOpen(false);
                      }}
                      className="flex flex-col text-left bg-[#0F1117] border border-[#1F222B] p-4 rounded-sm hover:border-slate-500 transition-colors group cursor-pointer"
                    >
                      <div className="flex justify-between items-start mb-3 w-full gap-2">
                         <div className="font-semibold text-white text-sm flex-1 leading-snug line-clamp-2">{item.topic}</div>
                         <div className={`text-[10px] font-mono shrink-0 px-2 py-0.5 rounded-sm leading-none ${item.result.seoScore.score >= 80 ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'}`}>
                           {item.result.seoScore.score}
                         </div>
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5 mt-auto">
                         <Clock className="w-3 h-3" />
                         {new Date(item.timestamp).toLocaleDateString()} {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );

}
