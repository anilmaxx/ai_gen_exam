import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

export default function ExamRoom({ attemptId, onFinish }) {
  const { getAuthHeaders } = useAuth();
  
  // Exam State
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes default
  const [loading, setLoading] = useState(true);

  // Form State
  const [selectedOption, setSelectedOption] = useState(null);
  const [textResponse, setTextResponse] = useState('');
  const [submittingQ, setSubmittingQ] = useState(false);

  // Simulated Proctoring Alerts list (for displaying locally)
  const [localWarnings, setLocalWarnings] = useState([]);
  const [showWarningFlash, setShowWarningFlash] = useState(false);
  const [latestWarningText, setLatestWarningText] = useState('');

  // Results State
  const [showResult, setShowResult] = useState(false);
  const [resultData, setResultData] = useState(null);

  // Webcam References
  const videoRef = useRef(null);
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState(false);

  // Initialize Exam attempt
  useEffect(() => {
    const fetchExamState = async () => {
      try {
        setLoading(true);
        // Start/resume attempts API
        // For security, get existing active session or resume
        const response = await fetch('/api/attempts/active', {
          headers: getAuthHeaders()
        });

        if (response.ok) {
          const data = await response.json();
          if (data && data.attempt) {
            setAttempt(data.attempt);
            setTotalQuestions(data.totalQuestions);
            setCurrentIndex(data.attempt.questionsAnswered.length);
            
            // Resume/get next question
            const nextQRes = await fetch('/api/attempts/start', {
              method: 'POST',
              headers: getAuthHeaders(),
              body: JSON.stringify({ examId: data.attempt.exam.id })
            });

            if (nextQRes.ok) {
              const qData = await nextQRes.json();
              setCurrentQuestion(qData.nextQuestion);
              // Set timer
              const durationSec = data.attempt.exam.duration * 60;
              const elapsedSec = Math.floor((new Date() - new Date(data.attempt.startTime)) / 1000);
              setTimeLeft(Math.max(0, durationSec - elapsedSec));
            }
          }
        }
      } catch (err) {
        console.error('Failed loading exam session:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchExamState();
  }, [attemptId]);

  // Countdown timer
  useEffect(() => {
    if (showResult || loading || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, showResult, loading]);

  // Activate Webcam
  useEffect(() => {
    if (showResult) {
      stopWebcam();
      return;
    }

    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setWebcamActive(true);
        }
      } catch (err) {
        console.warn('Webcam permission denied or unavailable.', err);
        setWebcamError(true);
      }
    };

    startWebcam();

    return () => {
      stopWebcam();
    };
  }, [showResult]);

  // Stop WebCam Helper
  const stopWebcam = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setWebcamActive(false);
    }
  };

  // Simulate Proctoring Events in background
  useEffect(() => {
    if (showResult || loading || !attempt) return;

    const triggerMockProctorAlert = async () => {
      const alertTypes = [
        { type: 'LOOKING_AWAY', desc: 'Student looked away from screen for over 3 seconds.' },
        { type: 'TAB_SWITCH', desc: 'Browser tab switched or window focus lost.' },
        { type: 'NO_FACE_DETECTED', desc: 'Face not detected in camera frame.' }
      ];

      // Randomly pick one
      const picked = alertTypes[Math.floor(Math.random() * alertTypes.length)];
      
      // Dispatch alert to backend
      try {
        const response = await fetch('/api/proctor/alert', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            attemptId: attempt.id || attempt._id,
            type: picked.type,
            description: picked.desc
          })
        });

        if (response.ok) {
          // Trigger local state warnings visual
          setLatestWarningText(picked.desc);
          setShowWarningFlash(true);
          setLocalWarnings(prev => [...prev, { timestamp: new Date(), ...picked }]);

          // Hide warning flash after 4 seconds
          setTimeout(() => {
            setShowWarningFlash(false);
          }, 4500);
        }
      } catch (err) {
        console.error('Failed to post proctor alert:', err);
      }
    };

    // Schedule alerts at random times (e.g. every 35 to 80 seconds)
    const interval = setInterval(() => {
      if (Math.random() > 0.4) { // 60% chance to trigger
        triggerMockProctorAlert();
      }
    }, 45000);

    return () => clearInterval(interval);
  }, [attempt, showResult, loading]);

  // Handle descriptive tab switches
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.hidden && !showResult && attempt) {
        // Tab switch alert
        try {
          await fetch('/api/proctor/alert', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
              attemptId: attempt.id || attempt._id,
              type: 'TAB_SWITCH',
              description: 'Student switched tabs or minimized the browser screen.'
            })
          });
          
          setLatestWarningText('Tab switched or screen minimized.');
          setShowWarningFlash(true);
          setLocalWarnings(prev => [...prev, { timestamp: new Date(), type: 'TAB_SWITCH', desc: 'Tab switched' }]);
          setTimeout(() => setShowWarningFlash(false), 4500);
        } catch (e) {
          console.error(e);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [attempt, showResult]);

  // Format Timer Text
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleNextQuestion = async () => {
    if (selectedOption === null && currentQuestion.type === 'mcq' && !textResponse.trim() && currentQuestion.type === 'descriptive') {
      alert('Please enter or select an answer before proceeding.');
      return;
    }

    setSubmittingQ(true);
    try {
      const response = await fetch('/api/attempts/question', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          attemptId: attempt.id || attempt._id,
          questionId: currentQuestion.id,
          selectedOption,
          textResponse
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        // Reset answer fields
        setSelectedOption(null);
        setTextResponse('');

        if (data.finished) {
          // Submit the whole exam
          handleSubmitExam();
        } else {
          // Serve next question
          setCurrentQuestion(data.nextQuestion);
          setCurrentIndex(prev => prev + 1);
        }
      } else {
        alert('Error saving answer. Check server logs.');
      }
    } catch (err) {
      console.error(err);
      alert('Network failure saving response.');
    } finally {
      setSubmittingQ(false);
    }
  };

  const handleSubmitExam = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/attempts/${attempt.id || attempt._id}/submit`, {
        method: 'POST',
        headers: getAuthHeaders()
      });

      if (response.ok) {
        const result = await response.json();
        setResultData(result);
        setShowResult(true);
      } else {
        alert('Error finalizing exam.');
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to submit endpoint.');
    } finally {
      setLoading(false);
    }
  };

  // Difficulty badge styling
  const getDiffBadge = (diff) => {
    switch (diff) {
      case 'easy':
        return <span className="bg-tertiary-fixed text-on-tertiary-fixed-variant px-3 py-1 rounded-full text-label-sm font-bold uppercase">EASY</span>;
      case 'hard':
        return <span className="bg-error-container text-on-error-container px-3 py-1 rounded-full text-label-sm font-bold uppercase">HARD</span>;
      default:
        return <span className="bg-primary-fixed text-on-primary-fixed-variant px-3 py-1 rounded-full text-label-sm font-bold uppercase">MEDIUM</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-primary-fixed border-t-primary rounded-full animate-spin"></div>
        <p className="mt-4 text-on-surface-variant font-bold">Synchronizing Secure Exam State...</p>
      </div>
    );
  }

  // Result Summary View
  if (showResult && resultData) {
    const pct = resultData.totalScore > 0 ? Math.round((resultData.score / resultData.totalScore) * 100) : 0;
    const passed = pct >= 50;

    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-2xl bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60 overflow-hidden">
          
          <div className="bg-primary text-on-primary p-8 text-center relative">
            <span className="material-symbols-outlined text-[64px] text-tertiary-fixed mb-2 animate-pulse">task_alt</span>
            <h1 className="text-headline-lg font-headline-lg font-bold">Assessment Completed</h1>
            <p className="text-body-md opacity-80 mt-1">Your responses have been securely logged and analyzed in real-time.</p>
          </div>

          <div className="p-8 space-y-6">
            
            {/* Score Grid */}
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30">
                <p className="text-label-sm text-on-surface-variant/80 font-medium">Final Percentage</p>
                <p className={`text-headline-lg font-black mt-1 ${passed ? 'text-tertiary-container' : 'text-error'}`}>{pct}%</p>
              </div>
              <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30">
                <p className="text-label-sm text-on-surface-variant/80 font-medium">Points Earned</p>
                <p className="text-headline-lg font-black text-primary mt-1">{resultData.score} / {resultData.totalScore}</p>
              </div>
              <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30">
                <p className="text-label-sm text-on-surface-variant/80 font-medium">Proctor Warnings</p>
                <p className="text-headline-lg font-black text-error mt-1">{resultData.proctorLogs ? resultData.proctorLogs.length : 0}</p>
              </div>
            </div>

            {/* AI agent feedback comments */}
            <div className="bg-primary-container/20 border border-secondary/20 p-5 rounded-xl">
              <h3 className="font-label-md text-label-md text-primary font-bold mb-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-md">smart_toy</span> Agentic Evaluator Assessment
              </h3>
              <div className="space-y-3 divide-y divide-outline-variant/30">
                {resultData.questionsAnswered && resultData.questionsAnswered.map((ans, idx) => (
                  <div key={idx} className="pt-3 first:pt-0">
                    <p className="text-label-sm font-bold text-on-surface">Question {idx + 1}: {ans.questionText}</p>
                    <p className="text-body-md text-on-surface-variant/90 mt-1 italic">"{ans.feedback}"</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Proctor Alert History */}
            {resultData.proctorLogs && resultData.proctorLogs.length > 0 && (
              <div className="border border-error/20 bg-error-container/10 p-5 rounded-xl">
                <h3 className="font-label-md text-label-md text-error font-bold mb-2 flex items-center gap-1">
                  <span className="material-symbols-outlined text-md">gavel</span> Proctoring Alerts Logged
                </h3>
                <ul className="text-label-sm text-on-surface-variant/80 space-y-1">
                  {resultData.proctorLogs.map((log, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-bold text-error">[{log.type}]</span>
                      <span>{log.description}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-4 flex justify-center">
              <button 
                onClick={onFinish}
                className="px-8 py-3 bg-primary text-white rounded-lg font-label-md text-label-md font-bold hover:shadow-lg transition-all active:scale-95"
              >
                Return to Dashboard
              </button>
            </div>

          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background min-h-screen text-on-surface relative">
      
      {/* Real-time floating Warning Overlay */}
      {showWarningFlash && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md bg-error text-white p-4 rounded-xl shadow-2xl border border-error-container animate-bounce flex items-center gap-3">
          <span className="material-symbols-outlined text-[32px] animate-ping">warning</span>
          <div>
            <p className="font-headline-sm font-black uppercase text-label-sm tracking-wider">Security Alert Triggered</p>
            <p className="text-label-md opacity-90 font-medium">{latestWarningText}</p>
          </div>
        </div>
      )}

      {/* Header Bar */}
      <header className="fixed top-0 left-0 w-full z-40 flex justify-between items-center px-6 h-16 bg-surface border-b border-outline-variant shadow-sm">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>gavel</span>
          <span className="font-label-md text-label-md font-black text-primary tracking-wide">SECURE EXAM CONSOLE</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-1.5 bg-error-container/30 border border-error/20 text-error rounded-lg">
            <span className="material-symbols-outlined text-sm font-bold">timer</span>
            <span className="font-mono text-headline-sm font-black">{formatTime(timeLeft)}</span>
          </div>
        </div>
      </header>

      {/* Main Grid split */}
      <main className="max-w-container-max mx-auto pt-24 px-6 pb-12 grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        
        {/* Left Side: Exam Player */}
        <section className="lg:col-span-8 bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60 p-8 flex flex-col min-h-[500px]">
          
          {currentQuestion ? (
            <div className="flex-grow flex flex-col">
              
              {/* Question Header */}
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-outline-variant/30">
                <span className="text-label-md font-bold text-on-surface-variant uppercase tracking-widest">
                  Question {currentIndex + 1} of {totalQuestions}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-label-sm text-on-surface-variant/75 font-semibold">Engine difficulty:</span>
                  {getDiffBadge(currentQuestion.difficulty)}
                </div>
              </div>

              {/* Question Text */}
              <h2 className="text-headline-md font-headline-md text-primary font-bold mb-8 leading-snug">
                {currentQuestion.questionText}
              </h2>

              {/* Question Form Input */}
              <div className="flex-grow">
                {currentQuestion.type === 'mcq' ? (
                  <div className="space-y-4">
                    {currentQuestion.options.map((option, idx) => (
                      <label 
                        key={idx}
                        className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all ${
                          selectedOption === idx 
                            ? 'border-secondary bg-secondary-fixed/50 shadow-sm' 
                            : 'border-outline-variant hover:bg-surface-container-low'
                        }`}
                      >
                        <input 
                          type="radio" 
                          name="options" 
                          className="w-5 h-5 text-secondary border-outline focus:ring-secondary"
                          checked={selectedOption === idx}
                          onChange={() => setSelectedOption(idx)}
                        />
                        <span className="text-body-md font-semibold text-on-surface">
                          {String.fromCharCode(65 + idx)}. &nbsp; {option}
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="text-label-md text-on-surface-variant font-semibold">Type your descriptive answer below (evaluated by AI agent via NLP):</label>
                    <textarea
                      rows="6"
                      className="w-full bg-surface border border-outline-variant rounded-xl p-4 focus:ring-2 focus:ring-secondary focus:border-transparent outline-none transition-all placeholder:text-outline-variant/60"
                      placeholder="Type your explanation here. Be comprehensive to achieve maximum score."
                      value={textResponse}
                      onChange={(e) => setTextResponse(e.target.value)}
                    ></textarea>
                    <span className="text-label-sm text-on-surface-variant/70 font-semibold block text-right">
                      Character count: {textResponse.length}
                    </span>
                  </div>
                )}
              </div>

              {/* Actions Footer */}
              <div className="mt-8 pt-6 border-t border-outline-variant/30 flex justify-between items-center">
                <p className="text-label-sm text-on-surface-variant/70 font-medium">
                  * Dynamic adjustments based on correctness of this response.
                </p>
                
                <button 
                  onClick={handleNextQuestion}
                  disabled={submittingQ}
                  className="px-8 py-3 bg-secondary text-white rounded-lg font-label-md text-label-md font-bold hover:shadow-lg active:scale-95 transition-all flex items-center gap-2"
                >
                  {submittingQ ? 'Submitting...' : 'Submit & Next'}
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
              </div>

            </div>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center">
              <span className="material-symbols-outlined text-outline text-5xl mb-3 animate-spin">smart_toy</span>
              <p className="font-headline-sm text-primary font-bold">Constructing Adaptive Assessment Module...</p>
            </div>
          )}

        </section>

        {/* Right Side: Webcam Proctor Panel */}
        <section className="lg:col-span-4 space-y-6">
          
          {/* Webcam Box */}
          <div className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60 p-6 overflow-hidden">
            <h3 className="text-headline-sm font-bold text-primary mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-error" style={{ fontVariationSettings: "'FILL' 1" }}>videocam</span>
              Proctoring Feed
            </h3>
            
            <div className="aspect-video w-full bg-slate-950 rounded-xl overflow-hidden relative border border-slate-800">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className={`w-full h-full object-cover ${webcamActive ? 'block scale-x-[-1]' : 'hidden'}`}
              ></video>
              
              {!webcamActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                  <span className="material-symbols-outlined text-slate-600 text-5xl mb-2 animate-pulse">lock_open</span>
                  <p className="text-label-md text-slate-400 font-semibold uppercase tracking-wider">Webcam Simulator Active</p>
                  <p className="text-label-sm text-slate-500 mt-1 max-w-[200px]">Face detection agent monitoring active.</p>
                </div>
              )}

              {/* Status Indicator */}
              <div className="absolute top-3 left-3 px-3 py-1 bg-slate-900/90 text-white text-[10px] font-bold rounded-full flex items-center gap-1.5 backdrop-blur-sm border border-slate-700">
                <span className={`w-2 h-2 rounded-full ${webcamActive ? 'bg-tertiary-fixed animate-pulse' : 'bg-secondary animate-pulse'}`}></span>
                {webcamActive ? 'WEB_CAMERA ACTIVE' : 'SIMULATION MODE'}
              </div>
            </div>
            
            <p className="text-[11px] text-on-surface-variant/80 font-medium mt-3 leading-relaxed">
              * Note: The proctoring system tracks eye movement, facial presence, and window focus. Mall-practice alerts will be logged directly to the coordinator.
            </p>
          </div>

          {/* Local Alert Warnings Log widget */}
          <div className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60 p-6">
            <h4 className="font-label-md text-label-md text-primary font-bold mb-3">Live Monitoring Log</h4>
            <div className="space-y-3 max-h-[180px] overflow-y-auto pr-2">
              {localWarnings.length === 0 ? (
                <p className="text-label-sm text-on-surface-variant/60 font-medium italic">No safety warnings triggered. Keep focused.</p>
              ) : (
                localWarnings.map((log, idx) => (
                  <div key={idx} className="flex gap-2 text-label-sm">
                    <span className="text-outline">{log.timestamp.toLocaleTimeString()}</span>
                    <span className="text-error font-bold uppercase">{log.type}</span>
                    <span className="text-on-surface-variant">{log.desc}</span>
                  </div>
                ))
              )}
            </div>
          </div>

        </section>

      </main>
    </div>
  );
}
