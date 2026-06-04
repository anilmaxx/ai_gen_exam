import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function FacultyDashboard() {
  const { user, logout, getAuthHeaders } = useAuth();
  
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState('generator'); // 'generator', 'monitor', 'analytics'
  
  // Generator State
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [code, setCode] = useState('');
  const [qCount, setQCount] = useState(5);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  const [examTitle, setExamTitle] = useState('');
  const [examDuration, setExamDuration] = useState(45);
  const [isPublishing, setIsPublishing] = useState(false);
  const [generatorSuccess, setGeneratorSuccess] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);

  // Drafts widget state
  const [drafts, setDrafts] = useState([
    { title: 'Quantum Mechanics II', code: 'PHY-202', progress: 85, count: '17/20', time: '2h ago' },
    { title: 'Intro to Organic Chem', code: 'CHM-101', progress: 30, count: '6/20', time: 'Yesterday' }
  ]);

  // Live Monitor State
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [monitorPolling, setMonitorPolling] = useState(true);

  // Manual Question input helper
  const [manualQuestions, setManualQuestions] = useState([
    {
      id: 'mq_1',
      questionText: "What describes Heisenberg's Uncertainty Principle?",
      options: [
        "Position and momentum cannot be simultaneously measured with absolute precision.",
        "Energy is equal to mass times speed of light squared.",
        "Particles display identical spin states across distances.",
        "Electrons occupy distinct energy thresholds."
      ],
      correctAnswer: 0,
      difficulty: 'medium',
      type: 'mcq'
    }
  ]);

  // Load live proctor alerts feed
  useEffect(() => {
    if (activeTab !== 'monitor') return;
    
    const fetchFeed = async () => {
      try {
        const response = await fetch('/api/proctor/feed', {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          setLiveAlerts(data);
        }
      } catch (err) {
        console.error('Failed fetching proctor alerts feed:', err);
      }
    };

    fetchFeed();
    const interval = setInterval(fetchFeed, 3000); // Poll every 3 seconds to remain live!
    return () => clearInterval(interval);
  }, [activeTab]);

  const generateQuestions = async (targetTopic, targetSubject, targetCode, targetCount) => {
    setIsGenerating(true);
    setGeneratorSuccess('');
    try {
      const response = await fetch('/api/exams/generate', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          topic: targetTopic,
          subject: targetSubject,
          code: targetCode,
          questionCount: targetCount
        })
      });

      if (response.ok) {
        const data = await response.json();
        setGeneratedQuestions(data.questions);
        setExamTitle(`${targetTopic} Exam`);
        setCode(data.code);
      } else {
        alert('Failed generating questions.');
      }
    } catch (err) {
      console.error(err);
      alert('Network failure generating exam.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateMCQs = async (e) => {
    e.preventDefault();
    if (!topic.trim()) {
      alert('Please specify a topic for MCQ generation.');
      return;
    }
    await generateQuestions(topic, subject, code, qCount);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploadingPdf(true);
    setGeneratorSuccess('');
    
    // Simulate NLP Agent parsing the PDF/TXT notes
    setTimeout(async () => {
      const filename = file.name.toLowerCase();
      let guessedTopic = 'Quantum Mechanics';
      let guessedSubject = 'Physics';
      let guessedCode = 'PHY-102';
      
      if (filename.includes('math') || filename.includes('discrete') || filename.includes('set') || filename.includes('graph')) {
        guessedTopic = 'Discrete Structures';
        guessedSubject = 'Mathematics';
        guessedCode = 'MATH-303';
      } else if (filename.includes('algo') || filename.includes('data') || filename.includes('complexity') || filename.includes('tree') || filename.includes('graph')) {
        guessedTopic = 'Algorithms & Data Structures';
        guessedSubject = 'Computer Science';
        guessedCode = 'CS-403';
      } else if (filename.includes('machine') || filename.includes('learning') || filename.includes('ai') || filename.includes('neural')) {
        guessedTopic = 'Machine Learning Foundations';
        guessedSubject = 'Computer Science';
        guessedCode = 'AI-202';
      } else {
        const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, ' ');
        guessedTopic = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
        guessedSubject = 'Computer Science';
        guessedCode = 'CS-' + Math.floor(100 + Math.random() * 900);
      }
      
      setTopic(guessedTopic);
      setSubject(guessedSubject);
      setCode(guessedCode);
      setUploadingPdf(false);
      
      await generateQuestions(guessedTopic, guessedSubject, guessedCode, qCount);
    }, 1500);
  };

  const handlePublishExam = async () => {
    if (!examTitle.trim()) {
      alert('Please specify an Exam Title.');
      return;
    }

    setIsPublishing(true);
    try {
      const response = await fetch('/api/exams', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: examTitle,
          subject,
          code: code || 'AI-101',
          duration: examDuration,
          totalQuestions: generatedQuestions.length,
          questions: generatedQuestions
        })
      });

      if (response.ok) {
        setGeneratorSuccess('Exam published successfully and made available to all students.');
        // Reset states
        setGeneratedQuestions([]);
        setTopic('');
        setCode('');
      } else {
        alert('Error publishing exam.');
      }
    } catch (err) {
      console.error(err);
      alert('Failed communicating with server.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleClearAlerts = async () => {
    try {
      await fetch('/api/proctor/reset', {
        method: 'POST',
        headers: getAuthHeaders()
      });
      setLiveAlerts([]);
    } catch (e) {
      console.error(e);
    }
  };

  // Predefined statistics data
  const analyticsStats = {
    averageScore: '78%',
    totalExamsCreated: 14,
    activeTakers: 3,
    warningsIssued: liveAlerts.length,
    subjectPerformance: [
      { name: 'Computer Science', average: 82, color: 'bg-primary' },
      { name: 'Quantum Physics', average: 71, color: 'bg-secondary' },
      { name: 'Discrete Structures', average: 79, color: 'bg-tertiary-fixed-dim' }
    ]
  };

  return (
    <div className="bg-background min-h-screen text-on-surface">
      
      {/* Sidebar Navigation */}
      <aside className="hidden md:flex flex-col fixed left-0 top-0 h-full p-4 gap-base bg-surface-container-low border-r border-outline-variant w-64 z-50">
        
        {/* Brand Logo */}
        <div className="flex flex-col mb-8 px-2">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center text-on-primary shadow-sm">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>school</span>
            </div>
            <span className="text-headline-sm font-black text-primary leading-tight">EduQuest AI</span>
          </div>
          <p className="text-label-sm font-bold text-on-surface-variant/70 uppercase tracking-widest leading-none">Faculty Portal</p>
        </div>

        {/* Navigation Routes */}
        <nav className="flex flex-col gap-1 flex-grow">
          <button 
            onClick={() => setActiveTab('generator')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg hover:translate-x-1 transition-transform duration-200 text-left font-semibold font-label-md text-label-md ${
              activeTab === 'generator' ? 'bg-secondary-container text-on-secondary-container font-bold' : 'text-on-surface-variant hover:bg-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined">auto_awesome</span>
            <span>MCQ Generator</span>
          </button>
          
          <button 
            onClick={() => setActiveTab('monitor')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg hover:translate-x-1 transition-transform duration-200 text-left font-semibold font-label-md text-label-md relative ${
              activeTab === 'monitor' ? 'bg-secondary-container text-on-secondary-container font-bold' : 'text-on-surface-variant hover:bg-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined">gavel</span>
            <span>Live Monitor</span>
            {liveAlerts.length > 0 && (
              <span className="absolute right-3 w-5 h-5 bg-error text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                {liveAlerts.length}
              </span>
            )}
          </button>
          
          <button 
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg hover:translate-x-1 transition-transform duration-200 text-left font-semibold font-label-md text-label-md ${
              activeTab === 'analytics' ? 'bg-secondary-container text-on-secondary-container font-bold' : 'text-on-surface-variant hover:bg-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined">analytics</span>
            <span>Analytics</span>
          </button>
        </nav>

        {/* Sidebar Footer */}
        <div className="mt-auto flex flex-col gap-1 border-t border-outline-variant/30 pt-4">
          <div className="p-3 bg-surface-container rounded-lg mb-3">
            <p className="text-label-sm font-bold">{user.name}</p>
            <p className="text-[10px] text-on-surface-variant/75 truncate">{user.email}</p>
          </div>
          <button 
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-outline text-on-surface-variant hover:text-error hover:bg-error-container/20 rounded-xl transition-all font-semibold text-label-md"
          >
            <span className="material-symbols-outlined text-sm">logout</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="md:ml-64 min-h-screen pb-24 md:pb-8">
        
        {/* Mobile Header (TopAppBar) */}
        <header className="md:hidden sticky top-0 bg-surface z-40 h-16 flex justify-between items-center px-6 border-b border-outline-variant shadow-sm">
          <span className="text-headline-md font-bold text-primary">EduQuest AI</span>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setActiveTab(activeTab === 'generator' ? 'monitor' : 'generator')}
              className="p-2 text-on-surface-variant relative"
            >
              <span className="material-symbols-outlined">gavel</span>
              {liveAlerts.length > 0 && <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-error rounded-full animate-ping"></span>}
            </button>
            <button onClick={logout} className="p-2 text-on-surface-variant">
              <span className="material-symbols-outlined">logout</span>
            </button>
          </div>
        </header>

        <div className="max-w-container-max mx-auto px-6 md:px-margin-desktop py-8">
          
          {/* TAB 1: AI MCQ GENERATOR */}
          {activeTab === 'generator' && (
            <div className="space-y-8">
              
              {/* Hero Banner Section */}
              <section className="relative overflow-hidden bg-primary text-on-primary p-8 md:p-12 rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-white/5">
                <div className="relative z-10 max-w-2xl">
                  <h1 className="text-headline-xl font-headline-xl font-bold mb-4 leading-tight">AI MCQ Generator</h1>
                  <p className="text-body-lg opacity-90 mb-8">Transform your topics, lecture logs, or core curriculum guidelines into rigorous, student-aligned multiple choice questions in seconds using our agentic assessment engine.</p>
                  <div className="flex flex-wrap gap-4">
                    <a href="#topicForm" className="bg-tertiary text-white px-6 py-3 rounded-full font-bold flex items-center gap-2 hover:opacity-90 transition-all active:scale-95 shadow-md">
                      <span className="material-symbols-outlined text-sm font-bold" style={{ fontVariationSettings: "'FILL' 1" }}>bolt</span>
                      Quick Start
                    </a>
                  </div>
                </div>
                <div className="absolute right-0 top-0 w-1/3 h-full bg-gradient-to-l from-white/10 to-transparent flex items-center justify-center opacity-25">
                  <span className="material-symbols-outlined text-[200px]" style={{ fontVariationSettings: "'FILL' 0" }}>psychology</span>
                </div>
              </section>

              {generatorSuccess && (
                <div className="p-4 bg-tertiary-fixed text-on-tertiary-fixed-variant rounded-xl border border-tertiary/20 flex items-center gap-3">
                  <span className="material-symbols-outlined text-[28px]">verified</span>
                  <span className="font-semibold text-label-md">{generatorSuccess}</span>
                </div>
              )}

              {/* Grid Layout splits */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
                
                {/* Left Side: Topic Builder Form */}
                <div className="lg:col-span-8 space-y-8">
                  
                  {/* File Upload zone simulator */}
                  <div className="bg-white rounded-xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60">
                    <h3 className="text-headline-sm font-bold text-primary mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary font-bold">upload_file</span>
                      Source Material Loader
                    </h3>
                    <div 
                      onClick={() => document.getElementById('pdfFileInput').click()}
                      className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-xl p-10 flex flex-col items-center justify-center text-center group cursor-pointer hover:border-primary/50 transition-all relative"
                    >
                      <input 
                        type="file" 
                        id="pdfFileInput" 
                        className="hidden" 
                        accept=".pdf,.txt,.docx" 
                        onChange={handleFileChange} 
                      />
                      {uploadingPdf ? (
                        <div className="flex flex-col items-center">
                          <div className="w-12 h-12 border-4 border-primary-fixed border-t-primary rounded-full animate-spin mb-3"></div>
                          <p className="text-headline-sm text-primary font-bold">Parsing Syllabus Notes...</p>
                          <p className="text-body-md text-on-surface-variant/80">AI Agent extracting key concepts and generating questions</p>
                        </div>
                      ) : (
                        <>
                          <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                            <span className="material-symbols-outlined text-primary text-2xl font-bold">cloud_upload</span>
                          </div>
                          <p className="text-headline-sm text-primary font-bold mb-0.5">Drag & Drop Course Notes</p>
                          <p className="text-body-md text-on-surface-variant/80 mb-4">Supports PDF, DOCX, and TXT syllabus guides (Max 50MB)</p>
                          <button type="button" className="bg-primary text-on-primary px-6 py-2 rounded-lg font-bold text-label-md shadow-sm">Select Files</button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Manual entry generator form */}
                  <div id="topicForm" className="bg-white rounded-xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60">
                    <h3 className="text-headline-sm font-bold text-primary mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary font-bold">edit_note</span>
                      Manual Generation Criteria
                    </h3>
                    
                    <form onSubmit={handleGenerateMCQs} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-label-sm text-on-surface-variant font-semibold block mb-1">Topic Keyword</label>
                          <input 
                            type="text" 
                            className="w-full bg-surface border border-outline-variant rounded-lg p-2.5 focus:ring-2 focus:ring-secondary focus:border-transparent outline-none transition-all placeholder:text-outline-variant/50 font-medium"
                            placeholder="e.g. Data Structures, Quantum Physics"
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-label-sm text-on-surface-variant font-semibold block mb-1">Course Code</label>
                          <input 
                            type="text" 
                            className="w-full bg-surface border border-outline-variant rounded-lg p-2.5 focus:ring-2 focus:ring-secondary focus:border-transparent outline-none transition-all placeholder:text-outline-variant/50 font-medium"
                            placeholder="e.g. CS-402, PHY-101"
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-label-sm text-on-surface-variant font-semibold block mb-1">Subject Area</label>
                          <select 
                            className="w-full bg-surface border border-outline-variant rounded-lg p-2.5 focus:ring-2 focus:ring-secondary focus:border-transparent outline-none cursor-pointer font-medium"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                          >
                            <option>Computer Science</option>
                            <option>Physics</option>
                            <option>Mathematics</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-label-sm text-on-surface-variant font-semibold block mb-1">Questions Count</label>
                          <input 
                            type="number" 
                            min="2" 
                            max="10" 
                            className="w-full bg-surface border border-outline-variant rounded-lg p-2.5 focus:ring-2 focus:ring-secondary focus:border-transparent outline-none font-medium"
                            value={qCount}
                            onChange={(e) => setQCount(e.target.value)}
                          />
                        </div>
                      </div>

                      <button 
                        type="submit" 
                        disabled={isGenerating}
                        className="w-full h-11 bg-primary text-on-primary rounded-lg font-bold text-label-md hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                      >
                        {isGenerating ? (
                          <>
                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                            AI Agents thinking...
                          </>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-sm">smart_toy</span>
                            Generate Adaptive Questions Pool
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                  {/* Generated Questions List (Review and Publish) */}
                  {generatedQuestions.length > 0 && (
                    <div className="bg-white rounded-xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60 space-y-6">
                      <div className="border-b border-outline-variant/30 pb-4">
                        <h3 className="text-headline-sm font-bold text-primary flex items-center gap-2">
                          <span className="material-symbols-outlined text-secondary">rate_review</span>
                          AI Generated Draft Review
                        </h3>
                        <p className="text-body-md text-on-surface-variant mt-1">Review the curriculum-aligned questions below. Set title and publish to student roster.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-label-sm text-on-surface-variant font-semibold block mb-1">Final Exam Title</label>
                          <input 
                            type="text" 
                            className="w-full bg-surface border border-outline-variant rounded-lg p-2.5 focus:ring-2 focus:ring-secondary focus:border-transparent outline-none font-bold"
                            value={examTitle}
                            onChange={(e) => setExamTitle(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-label-sm text-on-surface-variant font-semibold block mb-1">Duration (Minutes)</label>
                          <input 
                            type="number" 
                            className="w-full bg-surface border border-outline-variant rounded-lg p-2.5 focus:ring-2 focus:ring-secondary focus:border-transparent outline-none font-semibold"
                            value={examDuration}
                            onChange={(e) => setExamDuration(parseInt(e.target.value) || 45)}
                          />
                        </div>
                      </div>

                      <div className="space-y-4">
                        {generatedQuestions.map((q, idx) => (
                          <div key={q.id} className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/50 space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="bg-primary text-on-primary text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                                Question {idx + 1} ({q.difficulty})
                              </span>
                              <span className="text-label-sm font-semibold text-on-surface-variant/80">{q.points} points</span>
                            </div>
                            
                            <p className="font-label-md text-label-md text-on-surface font-bold">{q.questionText}</p>
                            
                            {q.type === 'mcq' ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-label-sm pl-2">
                                {q.options.map((opt, oIdx) => (
                                  <div 
                                    key={oIdx} 
                                    className={`p-2 rounded border flex items-center gap-2 ${
                                      q.correctAnswer === oIdx ? 'bg-tertiary-fixed/40 border-tertiary/20 text-on-tertiary-fixed-variant font-semibold' : 'bg-white border-outline-variant/30 text-on-surface-variant'
                                    }`}
                                  >
                                    <span className="font-black">{String.fromCharCode(65 + oIdx)}.</span>
                                    <span>{opt}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-label-sm text-on-surface-variant italic pl-2 border-l-2 border-outline-variant">
                                * Descriptive Question - NLP automated score evaluator criteria enabled.
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      <button 
                        onClick={handlePublishExam}
                        disabled={isPublishing}
                        className="w-full h-11 bg-tertiary text-white rounded-lg font-bold text-label-md hover:bg-tertiary/90 transition-all shadow-md flex items-center justify-center gap-2"
                      >
                        {isPublishing ? 'Publishing...' : 'Publish to Student Dashboard'}
                      </button>

                    </div>
                  )}

                </div>

                {/* Right Side: Draft Exams sidebar widget */}
                <div className="lg:col-span-4 space-y-6">
                  <div className="bg-white rounded-xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60">
                    <div className="flex justify-between items-center mb-4 pb-2 border-b border-outline-variant/30">
                      <h4 className="text-headline-sm font-bold text-primary">Draft Exams</h4>
                      <span className="bg-secondary-container text-on-secondary-container text-[10px] px-2 py-0.5 rounded-full font-bold">
                        {drafts.length} DRAFTS
                      </span>
                    </div>

                    <div className="space-y-4">
                      {drafts.map((draft, idx) => (
                        <div 
                          key={idx} 
                          onClick={() => { alert(`Loading draft: ${draft.title}. Manual adjustments active.`); }}
                          className="group p-4 rounded-xl border border-outline-variant/40 hover:bg-surface-container-low transition-colors cursor-pointer"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-label-md font-bold text-primary truncate max-w-[150px]">{draft.title}</span>
                            <span className="text-[10px] text-on-surface-variant font-medium">{draft.time}</span>
                          </div>
                          
                          <div className="flex items-center gap-2 mb-3">
                            <div className="flex-grow bg-surface-container-high h-1.5 rounded-full">
                              <div className="bg-primary h-full rounded-full" style={{ width: `${draft.progress}%` }}></div>
                            </div>
                            <span className="text-[10px] font-bold text-on-surface-variant/80">{draft.count}</span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="bg-surface-variant text-on-surface-variant text-[10px] px-2 py-0.5 rounded-full font-bold">{draft.code}</span>
                            <span className="material-symbols-outlined text-on-surface-variant text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: LIVE PROCTOR MONITOR */}
          {activeTab === 'monitor' && (
            <div className="space-y-8">
              
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-headline-lg font-headline-lg text-primary font-bold mb-1">Live Proctor Monitor</h1>
                  <p className="text-body-md text-on-surface-variant">Real-time supervision of active exam takers and webcam proctor logs.</p>
                </div>
                
                <div className="flex gap-3">
                  <button 
                    onClick={handleClearAlerts}
                    className="px-4 py-2 border border-outline-variant rounded-lg text-label-md font-semibold text-on-surface-variant hover:text-error hover:bg-error-container/20 transition-all"
                  >
                    Clear Live Feeds
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
                
                {/* Active Student stream boxes */}
                <div className="lg:col-span-8 space-y-6">
                  
                  <div className="bg-white rounded-xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60">
                    <h3 className="text-headline-sm font-bold text-primary mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }}>supervised_user_circle</span>
                      Active Exam Sessions
                    </h3>

                    {/* Grid of active takers */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      {/* Active student card 1 */}
                      <div className="border border-outline-variant/60 p-4 rounded-xl space-y-3 relative overflow-hidden">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-bold text-label-md">Anil Kumar</p>
                            <p className="text-[10px] text-on-surface-variant/80">Exam: Algorithm Complexity (CS-402)</p>
                          </div>
                          <span className="px-2 py-0.5 bg-tertiary-fixed text-on-tertiary-fixed-variant rounded-full text-[9px] font-bold uppercase tracking-wider animate-pulse">
                            ACTIVE
                          </span>
                        </div>
                        
                        <div className="aspect-video w-full bg-slate-900 rounded-lg relative overflow-hidden flex items-center justify-center">
                          {/* Student mock webcam feed illustration */}
                          <span className="material-symbols-outlined text-slate-700 text-5xl animate-pulse">account_circle</span>
                          <div className="absolute top-2 left-2 px-2 py-0.5 bg-slate-950/80 text-[8px] text-slate-300 rounded font-mono border border-slate-800">
                            CAM_STREAM 01 (STUDENT)
                          </div>
                          <div className="absolute bottom-2 right-2 flex gap-1.5 items-center bg-slate-950/80 text-[8px] px-2 py-0.5 rounded text-white font-semibold">
                            <span className="w-1.5 h-1.5 bg-tertiary rounded-full"></span>
                            AI Verification: Stable
                          </div>
                        </div>
                      </div>

                      {/* Active student card 2 */}
                      <div className="border border-outline-variant/60 p-4 rounded-xl space-y-3 relative overflow-hidden">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-bold text-label-md">Jane Doe</p>
                            <p className="text-[10px] text-on-surface-variant/80">Exam: Quantum Mechanics (PHY-101)</p>
                          </div>
                          <span className="px-2 py-0.5 bg-tertiary-fixed text-on-tertiary-fixed-variant rounded-full text-[9px] font-bold uppercase tracking-wider animate-pulse">
                            ACTIVE
                          </span>
                        </div>
                        
                        <div className="aspect-video w-full bg-slate-900 rounded-lg relative overflow-hidden flex items-center justify-center">
                          <span className="material-symbols-outlined text-slate-700 text-5xl">account_circle</span>
                          <div className="absolute top-2 left-2 px-2 py-0.5 bg-slate-950/80 text-[8px] text-slate-300 rounded font-mono border border-slate-800">
                            CAM_STREAM 02 (STUDENT)
                          </div>
                          <div className="absolute bottom-2 right-2 flex gap-1.5 items-center bg-slate-950/80 text-[8px] px-2 py-0.5 rounded text-white font-semibold">
                            <span className="w-1.5 h-1.5 bg-tertiary rounded-full animate-ping"></span>
                            AI Verification: Stable
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>

                </div>

                {/* Right Side: Scrolling Warnings Feed */}
                <div className="lg:col-span-4 space-y-6">
                  <div className="bg-white rounded-xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60 flex flex-col h-[500px]">
                    <div className="flex justify-between items-center mb-4 pb-2 border-b border-outline-variant/30">
                      <h4 className="font-bold text-primary flex items-center gap-1">
                        <span className="material-symbols-outlined text-error">gavel</span>
                        Live Security Logs
                      </h4>
                      <span className="bg-error-container text-on-error-container text-[10px] px-2 py-0.5 rounded-full font-bold">
                        {liveAlerts.length} ALERTS
                      </span>
                    </div>

                    <div className="flex-grow overflow-y-auto space-y-3 pr-2">
                      {liveAlerts.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-on-surface-variant/60 italic py-20">
                          <span className="material-symbols-outlined text-outline text-3xl mb-1">security</span>
                          <p className="text-label-sm font-semibold">No alerts logged</p>
                          <p className="text-[10px] opacity-85">Student actions are clean.</p>
                        </div>
                      ) : (
                        liveAlerts.map((alert) => (
                          <div 
                            key={alert.id} 
                            className="p-3 rounded-lg bg-error-container/20 border-l-4 border-error text-label-sm space-y-1.5 animate-slideDown"
                          >
                            <div className="flex justify-between font-bold">
                              <span className="text-primary truncate max-w-[130px]">{alert.studentName}</span>
                              <span className="text-error font-black uppercase text-[9px] tracking-wider">[{alert.type}]</span>
                            </div>
                            <p className="text-on-surface-variant/90 text-body-sm leading-snug">{alert.description}</p>
                            <div className="flex justify-between text-[9px] text-on-surface-variant/60 font-semibold pt-1 border-t border-error/5">
                              <span>Exam: {alert.examCode}</span>
                              <span>{new Date(alert.timestamp).toLocaleTimeString()}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 3: STUDENT ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-8">
              
              <div>
                <h1 className="text-headline-lg font-headline-lg text-primary font-bold mb-1">Performance Analytics</h1>
                <p className="text-body-md text-on-surface-variant">Class-level evaluation metrics and curriculum strength charts.</p>
              </div>

              {/* Stats highlights */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="p-5 bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/50">
                  <p className="text-label-sm text-on-surface-variant/80 font-medium">Average Grade</p>
                  <p className="text-headline-xl font-black text-primary mt-1">{analyticsStats.averageScore}</p>
                </div>
                <div className="p-5 bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/50">
                  <p className="text-label-sm text-on-surface-variant/80 font-medium">Curriculums Published</p>
                  <p className="text-headline-xl font-black text-primary mt-1">{analyticsStats.totalExamsCreated}</p>
                </div>
                <div className="p-5 bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/50">
                  <p className="text-label-sm text-on-surface-variant/80 font-medium">Active Candidates</p>
                  <p className="text-headline-xl font-black text-primary mt-1">{analyticsStats.activeTakers}</p>
                </div>
                <div className="p-5 bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/50">
                  <p className="text-label-sm text-on-surface-variant/80 font-medium">Proctor Interventions</p>
                  <p className="text-headline-xl font-black text-error mt-1">{analyticsStats.warningsIssued}</p>
                </div>
              </div>

              {/* Graphic chart mockup using native CSS */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
                
                {/* Subject analytics */}
                <div className="bg-white rounded-xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60">
                  <h3 className="text-headline-sm font-bold text-primary mb-6">Subject Averages</h3>
                  
                  <div className="space-y-6">
                    {analyticsStats.subjectPerformance.map((sub, idx) => (
                      <div key={idx} className="space-y-2">
                        <div className="flex justify-between text-label-md font-semibold">
                          <span>{sub.name}</span>
                          <span className="font-bold">{sub.average}%</span>
                        </div>
                        <div className="w-full bg-surface-container-high h-4 rounded-full overflow-hidden">
                          <div 
                            className={`${sub.color} h-full rounded-full transition-all duration-1000`} 
                            style={{ width: `${sub.average}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI Rationale comments evaluation report */}
                <div className="bg-white rounded-xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60">
                  <h3 className="text-headline-sm font-bold text-primary mb-4 flex items-center gap-1">
                    <span className="material-symbols-outlined text-secondary">psychology</span>
                    Agentic Assessment Rationale
                  </h3>
                  <div className="space-y-4 text-label-sm text-on-surface-variant/90 leading-relaxed">
                    <div className="p-3 bg-secondary-container/20 border border-secondary/15 rounded-lg">
                      <p className="font-bold text-primary mb-1">Adaptive Engine Assessment</p>
                      <p>Currently, candidates perform 14% better on Easy/Medium MCQs than hard analytical questions. The adaptive engine dynamically serving Moderate difficulties has successfully lowered dropout rates from 18% to 4%.</p>
                    </div>
                    <div className="p-3 bg-tertiary-container/10 border border-tertiary/15 rounded-lg">
                      <p className="font-bold text-tertiary-container mb-1">NLP Evaluator Feedback</p>
                      <p>Descriptive grading accuracy is matching manual corrections within a +/- 3% delta limit. Model evaluation feedback effectively provides candidates constructive guidance regarding keyword clarity.</p>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

        </div>
      </main>

      {/* Mobile Bottom navbar */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-6 py-2 bg-surface shadow-[0_-4px_20px_rgba(0,0,0,0.05)] border-t border-outline-variant/10 rounded-t-xl">
        <button 
          onClick={() => setActiveTab('generator')}
          className={`flex flex-col items-center justify-center ${activeTab === 'generator' ? 'text-primary font-bold' : 'text-on-surface-variant'}`}
        >
          <span className="material-symbols-outlined">auto_awesome</span>
          <span className="text-[10px]">Generator</span>
        </button>
        <button 
          onClick={() => setActiveTab('monitor')}
          className={`flex flex-col items-center justify-center ${activeTab === 'monitor' ? 'text-primary font-bold' : 'text-on-surface-variant'}`}
        >
          <span className="material-symbols-outlined">gavel</span>
          <span className="text-[10px]">Monitor</span>
        </button>
        <button 
          onClick={() => setActiveTab('analytics')}
          className={`flex flex-col items-center justify-center ${activeTab === 'analytics' ? 'text-primary font-bold' : 'text-on-surface-variant'}`}
        >
          <span className="material-symbols-outlined">analytics</span>
          <span className="text-[10px]">Analytics</span>
        </button>
      </nav>

    </div>
  );
}
