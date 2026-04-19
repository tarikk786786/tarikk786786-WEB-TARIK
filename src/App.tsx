/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Editor from '@monaco-editor/react';
import { 
  Send, 
  Plus, 
  Search, 
  Settings, 
  ChevronRight, 
  ChevronDown, 
  Code, 
  Image as ImageIcon, 
  Cpu, 
  Sparkles,
  PanelRight,
  Terminal,
  Bot,
  User,
  PanelLeftClose,
  PanelLeftOpen,
  Files,
  Zap,
  Play,
  RotateCcw,
  Save,
  Trash2,
  MoreVertical,
  X,
  FileCode,
  FileJson,
  FileText,
  FolderOpen,
  Cloud,
  Maximize2,
  Layers,
  History,
  Lock,
  CheckCircle2,
  AlertCircle,
  Database,
  Layout,
  Github,
  Command,
  Wand2,
  Globe
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import axios from 'axios';
import { cn } from './lib/utils';
import { MODELS, Message, chatStream, getAIClient } from './lib/gemini';
import { PROVIDERS, AIModel, AIProvider, ModelCategory } from './lib/modelsData';
import { useSocket } from './lib/useSocket';
import { findBestModel } from './lib/projectUtils';

// IDE Types
type IDEFile = {
  id: string;
  name: string;
  language: string;
  content: string;
  isOpen: boolean;
};

export default function App() {
  const { modelStatus } = useSocket();
  
  // IDE State
  const [files, setFiles] = useState<IDEFile[]>([
    { id: '1', name: 'main.py', language: 'python', content: '# Welcome to Tarik IDE vNext\n\nprint("Intelligent AI Engine Active")\n\ndef analyze():\n    pass', isOpen: true },
    { id: '2', name: 'App.tsx', language: 'typescript', content: 'export default function App() {\n  return <div>Hello Futuristic AI IDE</div>;\n}', isOpen: false },
  ]);
  const [activeFileId, setActiveFileId] = useState<string>('1');
  
  // AI Chat & Config State
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isBestAIMode, setIsBestAIMode] = useState(false);
  
  // Selected Model State
  const [selectedProvider, setSelectedProvider] = useState<AIProvider>(PROVIDERS[2]); // Default Google
  const [selectedModel, setSelectedModel] = useState<AIModel>(PROVIDERS[2].models[0]); // Default Gemini Pro
  const [modelFilter, setModelFilter] = useState<ModelCategory | 'all'>('all');
  const [showStatusHub, setShowStatusHub] = useState(false);
  
  const [userApiKey, setUserApiKey] = useState(localStorage.getItem('tarik_api_key') || '');
  
  // Layout State
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<'files' | 'search' | 'models' | 'settings' | 'generators'>('files');
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);

  const activeFile = useMemo(() => files.find(f => f.id === activeFileId), [files, activeFileId]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto Model Selection Logic
  useEffect(() => {
    if (isBestAIMode && modelStatus) {
      // Find best based on latency/status
      const providerKeys = Object.keys(modelStatus);
      const workingProviders = providerKeys.filter(k => modelStatus[k].status !== 'down');
      
      if (workingProviders.length > 0) {
        const bestKey = workingProviders.sort((a, b) => modelStatus[a].latency - modelStatus[b].latency)[0];
        const bestProvider = PROVIDERS.find(p => p.id === bestKey) || PROVIDERS[2];
        setSelectedProvider(bestProvider);
        setSelectedModel(bestProvider.models[0]);
      }
    }
  }, [isBestAIMode, modelStatus]);

  useEffect(() => {
    localStorage.setItem('tarik_api_key', userApiKey);
  }, [userApiKey]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleAIChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: Date.now(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    const tryExecute = async (model: AIModel, provider: AIProvider, retryCount = 0): Promise<{ stream: any, model: AIModel, provider: AIProvider }> => {
      try {
        const stream = await chatStream(
          model.id, 
          newMessages, 
          `You are Tarik IDE AI Assistant. You are a next-gen software architect. 
          Current Context: Working on ${activeFile?.name}. 
          Project Mode: ${input.toLowerCase().includes('create') ? 'PROJECT GENERATION' : 'CODING ASSISTANCE'}.`,
          userApiKey
        );
        return { stream, model, provider };
      } catch (err) {
        if (retryCount < 2) {
          console.warn(`Model ${model.id} failed. Attempting auto-switch...`);
          const fallbackProvider = PROVIDERS.find(p => 
            modelStatus?.[p.id]?.status === 'working' && p.id !== provider.id
          ) || PROVIDERS[2];
          const fallbackModel = fallbackProvider.models.find(m => m.category === 'fast' || m.category === model.category) || fallbackProvider.models[0];
          
          setMessages(prev => [...prev, { 
            role: 'model', 
            content: `⚠️ ${model.name} is down. Auto-switching to ${fallbackModel.name} on ${fallbackProvider.name}...`, 
            timestamp: Date.now() 
          }]);
          
          return tryExecute(fallbackModel, fallbackProvider, retryCount + 1);
        }
        throw err;
      }
    };

    try {
      // Check if it's a project generation request
      if (input.toLowerCase().includes('create') || input.toLowerCase().includes('build')) {
         const response = await axios.post('/api/ai/execute', {
            prompt: input,
            modelId: selectedModel.id,
            providerId: selectedProvider.id
         });

         if (response.data.isProject) {
            const newFiles = response.data.files.map((f: any, i: number) => ({
              id: `gen-${Date.now()}-${i}`,
              name: f.name,
              language: f.name.endsWith('.ts') ? 'typescript' : 'markdown',
              content: f.content,
              isOpen: true
            }));
            setFiles(prev => [...prev, ...newFiles]);
            setMessages(prev => [...prev, {
              role: 'model',
              content: response.data.content,
              timestamp: Date.now(),
              modelInfo: { name: selectedModel.name, provider: selectedProvider.name }
            }]);
            return;
         }
      }
      
      // Execute with auto-switch logic
      const result = await tryExecute(selectedModel, selectedProvider);
      
      let assistantContent = '';
      const assistantMessage: Message = { 
        role: 'model', 
        content: '', 
        timestamp: Date.now(),
        modelInfo: { name: result.model.name, provider: result.provider.name }
      };
      setMessages(prev => [...prev, assistantMessage]);

      for await (const chunk of result.stream) {
        assistantContent += chunk.text;
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1].content = assistantContent;
          return updated;
        });
      }
    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'model', content: "Fallback triggered. Swapping models...", timestamp: Date.now() }]);
      // Fallback implementation would go here (e.g., try next best model)
    } finally {
      setIsLoading(false);
    }
  };

  const openFile = (id: string) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, isOpen: true } : f));
    setActiveFileId(id);
  };

  return (
    <div className="flex h-screen bg-tarik-bg text-tarik-text overflow-hidden font-sans">
      {/* Activity Bar */}
      <div className="w-12 glass border-r border-white/5 flex flex-col items-center py-4 gap-4 shrink-0 shadow-2xl relative z-20">
        <IDEActivityIcon icon={<Files />} active={sidebarTab === 'files'} onClick={() => { setSidebarTab('files'); setIsSidebarOpen(true); }} />
        <IDEActivityIcon icon={<Search />} active={sidebarTab === 'search'} onClick={() => { setSidebarTab('search'); setIsSidebarOpen(true); }} />
        <IDEActivityIcon icon={<Wand2 />} active={sidebarTab === 'generators'} onClick={() => { setSidebarTab('generators'); setIsSidebarOpen(true); }} />
        <IDEActivityIcon icon={<Zap />} active={sidebarTab === 'models'} onClick={() => { setSidebarTab('models'); setIsSidebarOpen(true); }} />
        <div className="mt-auto flex flex-col gap-4 mb-2">
          <IDEActivityIcon icon={<Settings />} active={sidebarTab === 'settings'} onClick={() => { setSidebarTab('settings'); setIsSidebarOpen(true); }} />
        </div>
      </div>

      {/* Primary Sidebar */}
      <AnimatePresence initial={false}>
        {isSidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="ide-pane border-r border-white/5 flex flex-col overflow-hidden shrink-0 relative bg-[#0D0F12]/80 backdrop-blur-md"
          >
            <div className="p-4 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-widest text-tarik-neon">
                {sidebarTab === 'files' ? 'Workspace' : sidebarTab === 'models' ? 'Selection Engine' : 'System Config'}
              </span>
              <button 
                onClick={() => setIsSidebarOpen(false)}
                className="text-tarik-text-muted hover:text-tarik-neon transition-colors"
                title="Collapse Sidebar (Ctrl+B)"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 ide-scroll">
              {sidebarTab === 'files' && (
                <div className="px-3 pb-4">
                  <div className="flex items-center justify-between mb-4 mt-2 px-1">
                    <h3 className="text-[10px] font-bold text-white/40 uppercase">Workspace Files</h3>
                    <Plus 
                      className="w-3.5 h-3.5 cursor-pointer hover:text-tarik-neon" 
                      onClick={() => {
                        const name = prompt("Enter file name:");
                        if (name) {
                          const newFile = { id: Date.now().toString(), name, language: name.split('.').pop() || 'text', content: '', isOpen: true };
                          setFiles(prev => [...prev, newFile]);
                          setActiveFileId(newFile.id);
                        }
                      }}
                    />
                  </div>
                  <div className="space-y-0.5">
                    {files.map(file => (
                      <div 
                        key={file.id}
                        onClick={() => openFile(file.id)}
                        className={cn(
                          "flex items-center gap-2.5 px-3 py-1.5 rounded-md cursor-pointer text-xs transition-all group",
                          activeFileId === file.id ? "bg-white/5 text-tarik-neon shadow-lg shadow-tarik-neon/5" : "hover:bg-white/5 text-tarik-text-muted hover:text-white"
                        )}
                      >
                        <FileIcon language={file.language} />
                        <span className="truncate">{file.name}</span>
                        <div className="ml-auto flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          {activeFileId === file.id && <div className="h-1.5 w-1.5 rounded-full bg-tarik-neon animate-pulse" />}
                          <Trash2 className="w-3 h-3 hover:text-red-500" onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`Delete ${file.name}?`)) setFiles(prev => prev.filter(f => f.id !== file.id));
                          }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {sidebarTab === 'generators' && (
                <div className="flex flex-col h-full gap-4 p-4 text-white">
                  <div className="space-y-4">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-tarik-neon mb-4">Architecture Generators</h3>
                    
                    {[
                      { id: 'web', name: 'React App', desc: 'Modern high-perf frontend', icon: Globe },
                      { id: 'api', name: 'REST API', desc: 'Express + Node.js backend', icon: Terminal },
                      { id: 'db', name: 'SQL Schema', desc: 'PostgreSQL architecture', icon: Database },
                      { id: 'landing', name: 'Landing Page', desc: 'Tailwind + HTML starter', icon: Layout },
                    ].map(tpl => (
                      <button 
                        key={tpl.id}
                        onClick={() => {
                          setInput(`Create a ${tpl.name.toLowerCase()} for a new project`);
                          setSidebarTab('files');
                        }}
                        className="w-full p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:border-tarik-neon/30 hover:bg-tarik-neon/5 transition-all text-left group"
                      >
                        <div className="flex items-center gap-3 mb-1">
                          <tpl.icon size={18} className="text-tarik-neon group-hover:scale-110 transition-transform" />
                          <span className="font-bold text-xs uppercase tracking-wider">{tpl.name}</span>
                        </div>
                        <p className="text-[10px] text-white/40 leading-relaxed font-medium">{tpl.desc}</p>
                      </button>
                    ))}
                  </div>

                  <div className="mt-auto p-4 rounded-xl bg-tarik-neon/5 border border-tarik-neon/10">
                    <div className="flex items-center gap-2 mb-2">
                       <Sparkles className="w-3.5 h-3.5 text-tarik-neon" />
                       <span className="text-[9px] font-black uppercase tracking-widest text-tarik-neon">Tarik vNext Intelligence</span>
                    </div>
                    <p className="text-[10px] text-white/60 leading-relaxed italic">
                       These templates act as architectural foundations. The AI will flesh out the complete code based on your refined prompts.
                    </p>
                  </div>
                </div>
              )}

              {sidebarTab === 'models' && (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="p-4 border-b border-white/5 space-y-4">
                    <button 
                      onClick={() => setIsBestAIMode(!isBestAIMode)}
                      className={cn(
                        "w-full py-2.5 rounded-xl flex items-center justify-center gap-2.5 transition-all text-[11px] font-bold uppercase tracking-wider overflow-hidden relative",
                        isBestAIMode 
                          ? "bg-tarik-neon text-black shadow-[0_0_20px_rgba(0,243,255,0.4)]" 
                          : "bg-white/5 border border-white/10 text-white hover:bg-white/10 shadow-inner"
                      )}
                    >
                      {isBestAIMode && <motion.div layoutId="neon-glow" className="absolute inset-0 bg-white/20 animate-pulse" />}
                      <Sparkles className={cn("w-4 h-4", isBestAIMode && "fill-black")} />
                      {isBestAIMode ? 'AUTO-OPTIMIZE: ON' : 'ENABLE AUTO-OPTIMIZE'}
                    </button>

                    <div className="flex items-center justify-between gap-2">
                       <button 
                         onClick={() => setShowStatusHub(!showStatusHub)}
                         className={cn(
                           "flex-1 py-2 rounded-lg text-[9px] font-black uppercase tracking-tighter transition-all border",
                           showStatusHub ? "bg-white/10 border-white/20 text-white" : "border-white/5 text-white/40 hover:text-white"
                         )}
                       >
                         {showStatusHub ? 'Hide Global Status' : 'Show Global Status'}
                       </button>
                    </div>

                    {showStatusHub && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        className="p-3 bg-black/40 rounded-xl border border-white/5 grid grid-cols-3 gap-2 overflow-hidden"
                      >
                         {PROVIDERS.map(p => {
                           const health = modelStatus?.[p.id];
                           return (
                             <div key={p.id} className="flex flex-col gap-1 items-center">
                               <div className={cn(
                                 "w-1.5 h-1.5 rounded-full mb-1",
                                 health?.status === 'working' ? "bg-green-500 shadow-[0_0_5px_#22c55e]" : 
                                 health?.status === 'slow' ? "bg-yellow-500" : "bg-red-500"
                               )} />
                               <span className="text-[8px] font-bold text-white/40 truncate w-full text-center">{p.name}</span>
                             </div>
                           );
                         })}
                      </motion.div>
                    )}

                    {/* Category Filter */}
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                       {['all', 'coding', 'fast', 'reasoning', 'creative'].map(cat => (
                         <button 
                           key={cat}
                           onClick={() => setModelFilter(cat as any)}
                           className={cn(
                             "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter transition-all border whitespace-nowrap",
                             modelFilter === cat ? "bg-white text-black border-white" : "border-white/10 text-white/40 hover:text-white"
                           )}
                         >
                           {cat}
                         </button>
                       ))}
                    </div>
                  </div>

                  <div className="flex-1 ide-scroll p-4 space-y-4">
                    <div className="space-y-6">
                       {PROVIDERS.map(p => {
                         const filteredModels = p.models.filter(m => modelFilter === 'all' || m.category === modelFilter);
                         if (filteredModels.length === 0) return null;
                         
                         return (
                           <div key={p.id} className="space-y-2">
                             <div className="flex items-center justify-between px-1">
                               <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/20">{p.name}</span>
                               <span className={cn(
                                 "text-[8px] font-bold",
                                 modelStatus?.[p.id]?.status === 'working' ? "text-green-500" : "text-red-500"
                               )}>{modelStatus?.[p.id]?.latency ? `${modelStatus[p.id].latency}ms` : 'OFFLINE'}</span>
                             </div>
                             <div className="space-y-1.5">
                               {filteredModels.map(m => (
                                 <div 
                                   key={m.id}
                                   onClick={() => { setSelectedProvider(p); setSelectedModel(m); setIsBestAIMode(false); }}
                                   className={cn(
                                     "p-3 rounded-lg border transition-all cursor-pointer group relative overflow-hidden",
                                     selectedModel.id === m.id 
                                       ? "bg-tarik-neon/5 border-tarik-neon/50 shadow-inner" 
                                       : "bg-white/[0.02] border-white/5 hover:border-white/10"
                                   )}
                                 >
                                    <div className="flex items-center justify-between relative z-10">
                                       <span className={cn(
                                         "text-[11px] font-bold",
                                         selectedModel.id === m.id ? "text-tarik-neon" : "text-white"
                                       )}>{m.name}</span>
                                       <span className="text-[9px] font-black opacity-30 group-hover:opacity-100 transition-opacity uppercase">{m.category}</span>
                                    </div>
                                    <div className="mt-2 flex items-center justify-between text-[9px] text-white/40 font-mono relative z-10">
                                       <span>{m.context} TXT</span>
                                       <span className="bg-white/5 px-2 py-0.5 rounded uppercase">{m.tier}</span>
                                    </div>
                                    {selectedModel.id === m.id && <motion.div layoutId="active-bg" className="absolute inset-0 bg-tarik-neon/10" />}
                                 </div>
                               ))}
                             </div>
                           </div>
                         );
                       })}
                    </div>
                  </div>
                </div>
              )}

              {sidebarTab === 'settings' && (
                <div className="p-5 space-y-8">
                   <div className="space-y-4">
                     <h4 className="text-[11px] font-bold text-white tracking-widest flex items-center gap-2">
                       <Cloud className="w-4 h-4 text-tarik-neon" /> Multi-Cloud Connect
                     </h4>
                     <p className="text-xs text-tarik-text-muted leading-relaxed">
                       Configure global API keys for high-tier model accessibility. All keys remain local.
                     </p>
                   </div>
                   
                   <div className="space-y-4">
                      {PROVIDERS.map(p => (
                        <div key={p.id} className="space-y-2">
                           <div className="flex items-center justify-between">
                              <span className="text-[10px] font-mono text-white/40">{p.envVar}</span>
                              <CheckCircle2 className="w-3 h-3 text-green-500 opacity-20" />
                           </div>
                           <input 
                             type="password"
                             placeholder={`Enter ${p.name} Key...`}
                             className="ide-input bg-tarik-bg border-white/10 placeholder:text-white/10 focus:border-tarik-neon h-9 text-[11px]"
                           />
                        </div>
                      ))}
                   </div>
                </div>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Editor Tabs Bar */}
        <div className="h-10 glass border-b border-white/5 flex items-center px-2 overflow-x-auto no-scrollbar gap-1 relative z-10 shadow-lg">
           {files.filter(f => f.isOpen).map(file => (
             <div 
               key={file.id}
               onClick={() => setActiveFileId(file.id)}
               className={cn(
                 "h-[30px] flex items-center px-4 rounded-md cursor-pointer text-[12px] transition-all relative border border-transparent whitespace-nowrap",
                 activeFileId === file.id ? "bg-white/5 text-tarik-neon border-white/5" : "text-white/40 hover:bg-white/5 hover:text-white"
               )}
             >
               <FileIcon language={file.language} />
               <span className="ml-2.5 font-medium">{file.name}</span>
               <button 
                 onClick={(e) => { e.stopPropagation(); setFiles(files.filter(f => f.id !== file.id)); }}
                 className="ml-3 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
               >
                 <X className="w-3 h-3" />
               </button>
             </div>
           ))}
        </div>

        {/* Dynamic Workspace Area */}
        <div className="flex-1 flex min-h-0 relative">
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
             {/* Monaco Editor Container */}
             <div className="flex-1 bg-tarik-bg relative">
                {activeFile ? (
                   <Editor
                     theme="vs-dark"
                     language={activeFile.language}
                     value={activeFile.content}
                     onChange={(val) => {
                       setFiles(prev => prev.map(f => f.id === activeFileId ? { ...f, content: val || '' } : f));
                     }}
                     options={{
                       minimap: { enabled: true },
                       fontSize: 14,
                       fontFamily: 'JetBrains Mono',
                       lineNumbers: 'on',
                       roundedSelection: false,
                       scrollBeyondLastLine: false,
                       readOnly: false,
                       automaticLayout: true,
                       padding: { top: 20 },
                       cursorSmoothCaretAnimation: 'on',
                       smoothScrolling: true,
                       cursorBlinking: 'smooth',
                     }}
                   />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-tarik-bg">
                     <div className="relative mb-8">
                       <Layout className="w-24 h-24 text-white/5" />
                       <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-tarik-neon animate-pulse" />
                     </div>
                     <h2 className="text-2xl font-bold text-white mb-3">Tarik Intelligent IDE</h2>
                     <p className="text-sm text-white/40 max-w-xs leading-relaxed italic">
                        Select a file or prompt the AI to generate a full production-ready project.
                     </p>
                     <div className="mt-8 flex gap-4">
                        <button className="ide-btn-primary gap-2.5 shadow-neon">
                           <Github className="w-4 h-4" /> Import Project
                        </button>
                        <button className="ide-btn gap-2.5 text-xs font-bold text-white">
                           <Command className="w-4 h-4" /> Start Exploration
                        </button>
                     </div>
                  </div>
                )}
             </div>

             {/* Terminal Panel Area */}
             <AnimatePresence>
               {isTerminalOpen && (
                 <motion.div 
                   initial={{ height: 0 }}
                   animate={{ height: 240 }}
                   exit={{ height: 0 }}
                   className="ide-pane border-t border-white/10 flex flex-col bg-[#0D0F12] shadow-2xl relative z-20"
                 >
                   <div className="h-9 border-b border-white/5 flex items-center justify-between px-4">
                      <div className="flex gap-6 items-center">
                         <span className="text-[10px] font-black uppercase tracking-[0.2em] text-tarik-neon">INTELLIGENT TERMINAL</span>
                         <div className="flex gap-4 text-[11px] font-medium text-white/30 italic">
                            <span className="hover:text-white cursor-pointer transition-colors">stdout</span>
                            <span className="hover:text-white cursor-pointer transition-colors">network</span>
                            <span className="hover:text-white cursor-pointer transition-colors">model-logs</span>
                         </div>
                      </div>
                      <button onClick={() => setIsTerminalOpen(false)} className="text-white/20 hover:text-white"><X className="w-4 h-4" /></button>
                   </div>
                   <div className="flex-1 p-4 ide-scroll font-mono text-[11px] leading-relaxed select-text">
                      <div className="flex gap-2 mb-2">
                        <span className="text-tarik-neon font-bold">tarik-engine:</span> 
                        <span className="text-white/60 italic">Attaching to provider ${selectedProvider.name.toLowerCase()}...</span>
                      </div>
                      <div className="flex gap-2 mb-2">
                        <span className="text-tarik-neon font-bold">tarik-engine:</span> 
                        <span className="text-white/60">Selected model ${selectedModel.name} is currently running at ${modelStatus?.[selectedProvider.id]?.latency || '??' }ms latency.</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-yellow-400 font-bold">system-log:</span> 
                        <span className="text-yellow-400/50">Listening for project generation requests...</span>
                      </div>
                   </div>
                 </motion.div>
               )}
             </AnimatePresence>
          </div>

          {/* AI Intelligent Chat Panel */}
          <AnimatePresence>
            {isChatOpen && (
              <motion.aside
                initial={{ width: 0 }}
                animate={{ width: 440 }}
                exit={{ width: 0 }}
                className="ide-pane border-l border-white/5 flex flex-col overflow-hidden bg-[#161B22]/50 backdrop-blur-2xl relative z-30 shadow-[-20px_0_40px_rgba(0,0,0,0.4)]"
              >
                {/* Chat Header */}
                <div className="h-12 border-b border-white/5 flex items-center justify-between px-5 bg-black/10">
                   <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-2 h-2 rounded-full animate-ping", 
                        isLoading ? "bg-tarik-neon" : "bg-green-500"
                      )} />
                      <span className="text-[11px] font-bold uppercase tracking-widest flex items-center gap-2">
                        <Bot className="w-3.5 h-3.5 text-tarik-neon" /> 
                        {isBestAIMode ? 'SMART SELECTION' : selectedProvider.name}
                      </span>
                   </div>
                   <button onClick={() => setIsChatOpen(false)} className="p-1 hover:bg-white/5 rounded-md"><X className="w-4 h-4" /></button>
                </div>

                <div className="flex-1 ide-scroll p-6 space-y-6">
                  {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-60">
                       <div className="relative">
                          <Bot className="w-16 h-16 text-tarik-neon/20" />
                          <Sparkles className="absolute -top-2 -right-2 w-6 h-6 text-tarik-neon animate-pulse" />
                       </div>
                       <div className="space-y-2">
                          <h3 className="text-lg font-bold text-white uppercase tracking-tight">How can Tarik assist?</h3>
                          <p className="text-xs max-w-[240px] leading-relaxed font-medium">
                            "Create a modern login page using Tailwind"
                            <br />
                            "Refactor active function for performance"
                          </p>
                       </div>
                    </div>
                  )}

                  {messages.map((msg, i) => (
                    <div key={i} className={cn(
                      "flex flex-col gap-3 group animate-in slide-in-from-bottom-2 duration-300",
                      msg.role === 'model' ? "fade-in" : ""
                    )}>
                      <div className="flex items-center justify-between">
                         <div className="flex items-center gap-2.5">
                            <div className={cn(
                              "w-6 h-6 rounded-lg flex items-center justify-center font-bold text-[10px]",
                              msg.role === 'model' ? "bg-tarik-neon text-black" : "bg-white/10 text-white"
                            )}>
                               {msg.role === 'model' ? 'T' : 'U'}
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-tighter opacity-50">
                               {msg.role === 'model' ? (msg.modelInfo?.name || 'Tarik AI') : 'Developer'}
                            </span>
                         </div>
                         <span className="text-[9px] opacity-20 group-hover:opacity-100 transition-opacity">Just now</span>
                      </div>
                      
                      <div className={cn(
                        "p-4 rounded-2xl text-xs leading-relaxed font-medium",
                        msg.role === 'model' 
                          ? "bg-white/[0.03] border border-white/5 text-white shadow-xl" 
                          : "bg-tarik-neon/5 border border-tarik-neon/20 text-tarik-neon"
                      )}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                           {msg.content}
                        </ReactMarkdown>
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex items-center gap-3 text-[10px] text-tarik-neon/60 animate-pulse font-black uppercase tracking-widest">
                       <RotateCcw className="w-4 h-4 animate-spin" /> Thinking v{selectedModel.bench}...
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Chat Input */}
                <div className="p-5 border-t border-white/5 bg-black/20">
                   <form onSubmit={handleAIChat} className="relative group">
                      <div className="absolute inset-0 bg-tarik-neon/5 blur-xl group-focus-within:bg-tarik-neon/10 transition-all opacity-0 group-focus-within:opacity-100" />
                      <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleAIChat(e);
                          }
                        }}
                        placeholder={isBestAIMode ? "SMART AI: Ask anything..." : `Ask ${selectedModel.name}...`}
                        className="ide-input min-h-[50px] max-h-48 pr-12 pt-3 bg-[#0D0F12] border-white/5 focus:border-tarik-neon relative z-10 font-medium"
                      />
                      <button 
                        type="submit"
                        disabled={isLoading || !input.trim()}
                        className="absolute right-3 bottom-3 z-20 p-2 rounded-xl bg-tarik-neon text-black disabled:opacity-20 hover:scale-105 active:scale-95 transition-all shadow-neon"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                   </form>
                   <p className="mt-3 text-[9px] text-center text-white/20 italic font-medium uppercase tracking-[0.2em]">
                      AI-generated code may require architectural review
                   </p>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {!isChatOpen && (
            <button 
              onClick={() => setIsChatOpen(true)}
              className="absolute right-6 bottom-12 w-14 h-14 bg-tarik-neon text-black rounded-full flex items-center justify-center shadow-neon hover:scale-110 active:scale-95 transition-all z-50 group overflow-hidden"
            >
               <motion.div initial={false} animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 4, ease: "linear" }} className="absolute inset-0 border-2 border-dashed border-black/20 rounded-full scale-[0.8]" />
               <Zap className="w-7 h-7 fill-black relative z-10" />
            </button>
          )}
        </div>
      </div>
      
      {/* Real-time Status Bar */}
      <footer className="h-7 glass border-t border-white/5 fixed bottom-0 left-0 right-0 z-[60] flex items-center px-4 justify-between text-[11px] font-bold bg-[#0D0F12]/90 backdrop-blur-md">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-tarik-neon"><ChevronRight className="w-3.5 h-3.5" /> BRANCH: main</div>
          <div className="h-3 w-[1px] bg-white/10" />
          <div className="flex items-center gap-2 text-white/50 group cursor-pointer hover:text-white">
             <Code className="w-3.5 h-3.5" /> JS CONFIG
          </div>
        </div>

        <div className="flex items-center gap-6 text-white/40 uppercase tracking-widest text-[9px]">
           <div className="flex items-center gap-2 scale-90">
              <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]" />
              <span className="text-white font-black">CLOUD LINKED</span>
           </div>
           
           <div className="flex items-center gap-3 border-l border-white/10 pl-6 h-full">
              <div className="flex flex-col items-end">
                 <span className={cn(
                   "font-black tracking-[0.1em] transition-colors",
                   isLoading ? "text-tarik-neon animate-pulse" : "text-white/60"
                 )}>
                   {selectedModel.name.toUpperCase()}
                 </span>
                 <span className="text-[8px] opacity-40 leading-none">AUTO: {isBestAIMode ? 'ON' : 'OFF'}</span>
              </div>
              <div className={cn(
                "w-9 h-9 rounded-full flex items-center justify-center border transition-all",
                isLoading ? "border-tarik-neon bg-tarik-neon/10 animate-spin-slow" : "border-white/10"
              )}>
                 <Bot className={cn("w-4 h-4", isLoading ? "text-tarik-neon" : "text-white/20")} />
              </div>
           </div>
        </div>
      </footer>
    </div>
  );
}

function IDEActivityIcon({ icon, active, onClick }: { icon: React.ReactNode, active: boolean, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "p-2.5 transition-all relative group",
        active ? "text-tarik-neon" : "text-white/30 hover:text-white"
      )}
    >
      <div className={cn(
        "absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-tarik-neon shadow-neon rounded-r-full transition-all",
        active ? "opacity-100" : "opacity-0"
      )} />
      {icon && <span className="[&>svg]:w-[22px] [&>svg]:h-[22px]">{icon}</span>}
      {!active && <div className="absolute left-full ml-3 px-2 py-1 bg-tarik-surface border border-white/5 rounded text-[10px] font-bold text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 uppercase tracking-widest">
         Sidebar Tab
      </div>}
    </button>
  );
}

function FileIcon({ language }: { language: string }) {
  if (language === 'python') return <FileCode className="w-4 h-4 text-yellow-500" />;
  if (language === 'typescript' || language === 'javascript') return <FileCode className="w-4 h-4 text-tarik-neon" />;
  if (language === 'json') return <FileJson className="w-4 h-4 text-orange-500" />;
  if (language === 'css') return <FileCode className="w-4 h-4 text-blue-400" />;
  return <FileText className="w-4 h-4 text-white/30" />;
}

