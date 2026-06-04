import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard({ onStartExam }) {
  const { user, logout, getAuthHeaders } = useAuth();
  
  const [exams, setExams] = useState([]);
  const [history, setHistory] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState('All Subjects');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startingId, setStartingId] = useState(null);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        // Load active exams list
        const examsRes = await fetch('/api/exams', { headers: getAuthHeaders() });
        // Load attempt history
        const historyRes = await fetch('/api/attempts/history', { headers: getAuthHeaders() });

        if (examsRes.ok && historyRes.ok) {
          const examsData = await examsRes.json();
          const historyData = await historyRes.json();
          setExams(examsData);
          setHistory(historyData.filter(h => h.status === 'submitted'));
        } else {
          setError('Failed to fetch dashboard data.');
        }
      } catch (err) {
        console.error('Error loading student dashboard:', err);
        setError('Network error, please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const handleStartExam = async (examId) => {
    setStartingId(examId);
    try {
      const response = await fetch('/api/attempts/start', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ examId })
      });

      if (response.ok) {
        const data = await response.json();
        const attemptId = data.attempt.id || data.attempt._id;
        onStartExam(examId, attemptId);
      } else {
        alert('Could not start exam. Please verify connection.');
      }
    } catch (err) {
      console.error('Start exam failed:', err);
      alert('Error starting exam.');
    } finally {
      setStartingId(null);
    }
  };

  // Filter exams by subject
  const filteredExams = exams.filter(e => {
    if (subjectFilter === 'All Subjects') return true;
    return e.subject.toLowerCase() === subjectFilter.toLowerCase();
  });

  // Calculate student statistics
  const avgScore = history.length > 0
    ? Math.round(history.reduce((sum, h) => sum + (h.totalScore > 0 ? (h.score / h.totalScore) * 100 : 0), 0) / history.length)
    : 0;

  const passedCount = history.filter(h => {
    const pct = h.totalScore > 0 ? (h.score / h.totalScore) * 100 : 0;
    return pct >= 50;
  }).length;

  return (
    <div className="bg-background min-h-screen text-on-surface">
      
      {/* TopNavBar */}
      <header className="fixed top-0 left-0 w-full z-50 flex justify-between items-center px-6 md:px-margin-desktop h-16 bg-surface border-b border-outline-variant shadow-sm transition-all duration-300">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[32px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>school</span>
          <span className="text-headline-md font-headline-md font-black text-primary">EduQuest AI</span>
          <span className="hidden sm:inline bg-secondary-container text-on-secondary-container text-[10px] px-2 py-0.5 rounded-full font-bold ml-2">STUDENT</span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex gap-8 mr-4">
            <a className="text-primary border-b-2 border-primary pb-1 font-label-md text-label-md font-bold" href="#">Exams</a>
            <a className="text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md font-medium" href="#">Resources</a>
            <a className="text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md font-medium" href="#">Achievements</a>
          </div>
          
          <button className="p-2 hover:bg-surface-container-low rounded-full transition-colors relative">
            <span className="material-symbols-outlined text-on-surface-variant">notifications</span>
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full"></span>
          </button>
          
          <div className="flex items-center gap-3 border-l border-outline-variant pl-4">
            <div className="text-right hidden sm:block">
              <p className="text-label-md font-bold leading-tight">{user.name}</p>
              <p className="text-label-sm text-on-surface-variant/70 leading-none">{user.email}</p>
            </div>
            
            <button 
              onClick={logout} 
              title="Sign Out"
              className="flex items-center justify-center p-2 text-on-surface-variant hover:text-error hover:bg-error-container/20 rounded-full transition-all"
            >
              <span className="material-symbols-outlined">logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="max-w-container-max mx-auto pt-24 px-6 md:px-margin-desktop pb-24 md:pb-12">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-headline-lg font-headline-lg text-primary font-bold mb-1">Available Assessments</h1>
            <p className="text-body-md font-body-md text-on-surface-variant">Select an exam to begin. AI proctoring will require webcam access.</p>
          </div>
          
          {/* Subjects Filter Dropdown */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">filter_list</span>
              <select 
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="pl-9 pr-8 py-2 bg-white border border-outline-variant rounded-lg text-label-md font-label-md font-semibold appearance-none focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer"
              >
                <option>All Subjects</option>
                <option>Computer Science</option>
                <option>Physics</option>
                <option>Mathematics</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-primary-fixed border-t-primary rounded-full animate-spin"></div>
            <p className="mt-4 text-on-surface-variant font-medium">Loading assessments pool...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
            
            {/* Left Column: Active Exam Cards Grid */}
            <div className="lg:col-span-8 space-y-6">
              
              {filteredExams.length === 0 ? (
                <div className="bg-white rounded-xl border border-outline-variant p-10 text-center">
                  <span className="material-symbols-outlined text-outline text-5xl mb-3">quiz</span>
                  <p className="text-headline-sm font-bold text-primary">No active exams found</p>
                  <p className="text-body-md text-on-surface-variant/70 mt-1">There are no exams matching the selected subject right now.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredExams.map((exam) => (
                    <div 
                      key={exam.id || exam._id}
                      className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] p-6 flex flex-col hover:shadow-[0_10px_30px_rgba(0,0,0,0.1)] hover:border-primary-fixed border border-transparent transition-all duration-300 transform hover:-translate-y-1"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <span className="px-3 py-1 bg-secondary-fixed text-on-secondary-fixed text-label-sm font-label-sm rounded-full font-bold">{exam.code}</span>
                        <div className="flex items-center gap-1 text-on-tertiary-container">
                          <span className="material-symbols-outlined text-sm">schedule</span>
                          <span className="text-label-sm font-label-sm font-semibold">{exam.duration} mins</span>
                        </div>
                      </div>
                      
                      <h3 className="text-headline-md font-headline-md text-primary font-bold mb-2">{exam.title}</h3>
                      <p className="text-body-md font-body-md text-on-surface-variant/80 mb-6 flex-grow">
                        Curriculum: {exam.subject}. Structured with dynamic AI adaptive assessment controls.
                      </p>
                      
                      <div className="mt-auto flex items-center justify-between pt-4 border-t border-outline-variant/30">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-outline">description</span>
                          <span className="text-label-md font-label-md text-on-surface-variant font-medium">{exam.totalQuestions} Questions</span>
                        </div>
                        
                        <button 
                          onClick={() => handleStartExam(exam.id || exam._id)}
                          disabled={startingId !== null}
                          className="px-5 py-2 bg-primary text-white rounded-lg font-label-md text-label-md hover:bg-primary/95 active:scale-95 transition-all shadow-sm font-semibold disabled:opacity-50"
                        >
                          {startingId === (exam.id || exam._id) ? 'Entering...' : 'Start Exam'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Sidebar / Widgets */}
            <div className="lg:col-span-4 flex flex-col gap-gutter">
              
              {/* Completed Exams Progress Summary */}
              <div className="bg-primary-container text-on-primary-container rounded-xl shadow-lg p-6 relative overflow-hidden">
                <div className="absolute -right-10 -top-10 opacity-10">
                  <span className="material-symbols-outlined !text-[120px]">workspace_premium</span>
                </div>
                
                <h2 className="text-headline-md font-headline-md font-bold mb-4">Your Progress</h2>
                <div className="flex flex-col gap-4 relative z-10">
                  <div>
                    <div className="flex justify-between text-label-sm mb-1 font-semibold">
                      <span>Exam Completion Rate</span>
                      <span>85%</span>
                    </div>
                    <div className="h-2 bg-white/20 rounded-full">
                      <div className="h-full bg-tertiary-fixed-dim rounded-full transition-all" style={{ width: '85%' }}></div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm border border-white/5">
                      <p className="text-label-sm opacity-80 font-medium">Avg. Score</p>
                      <p className="text-headline-md font-black">{avgScore}%</p>
                    </div>
                    <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm border border-white/5">
                      <p className="text-label-sm opacity-80 font-medium">Passed</p>
                      <p className="text-headline-md font-black">{passedCount}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Upcoming Deadlines Panel */}
              <div className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] p-6 border border-outline-variant/60">
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-error font-bold">event</span>
                  <h2 className="text-headline-md font-headline-md text-primary font-bold">Deadlines</h2>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-3 bg-error-container/20 rounded-lg border-l-4 border-error">
                    <div className="flex-1">
                      <p className="text-label-md font-bold text-on-error-container">Algorithm Complexity Exam</p>
                      <p className="text-label-sm text-on-surface-variant font-medium">Closes in 4 hours</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 bg-surface-container-low rounded-lg border-l-4 border-outline">
                    <div className="flex-1">
                      <p className="text-label-md font-bold text-on-surface">Quantum Mechanics Quiz</p>
                      <p className="text-label-sm text-on-surface-variant font-medium">Tomorrow, 10:00 AM</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 bg-surface-container-low rounded-lg border-l-4 border-outline">
                    <div className="flex-1">
                      <p className="text-label-md font-bold text-on-surface">Discrete Structures Final</p>
                      <p className="text-label-sm text-on-surface-variant font-medium">June 08, 11:59 PM</p>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Completed Exams Log Table */}
        <section className="mt-12">
          <div className="flex items-center gap-2 mb-6">
            <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>history</span>
            <h2 className="text-headline-lg font-headline-lg text-primary font-bold">Completed Exams History</h2>
          </div>
          
          <div className="overflow-x-auto bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-outline-variant/60">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface font-bold">Exam Title</th>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface font-bold">Exam Code</th>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface font-bold">Completed Date</th>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface font-bold">Score Obtained</th>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface font-bold">Proctor Warnings</th>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface font-bold text-right">Result status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-10 text-center text-on-surface-variant/70 font-medium">
                      No completed exams records found. Start your first exam above!
                    </td>
                  </tr>
                ) : (
                  history.map((attempt) => {
                    const scorePct = attempt.totalScore > 0 ? Math.round((attempt.score / attempt.totalScore) * 100) : 0;
                    const pass = scorePct >= 50;
                    return (
                      <tr key={attempt.id || attempt._id} className="hover:bg-surface-container-low/40 transition-colors">
                        <td className="px-6 py-4 font-body-md text-body-md text-on-surface font-semibold">{attempt.exam.title}</td>
                        <td className="px-6 py-4 font-body-md text-body-md text-on-surface-variant font-medium">{attempt.exam.code}</td>
                        <td className="px-6 py-4 font-body-md text-body-md text-on-surface-variant">
                          {new Date(attempt.endTime || attempt.startTime).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 font-bold text-primary">
                          {attempt.score} / {attempt.totalScore} ({scorePct}%)
                        </td>
                        <td className="px-6 py-4 text-body-md font-medium text-error">
                          {attempt.proctorLogs ? attempt.proctorLogs.length : 0} alert(s)
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className={`px-3 py-1 rounded-full text-label-sm font-label-sm font-bold ${
                            pass ? 'bg-tertiary-fixed text-on-tertiary-fixed-variant' : 'bg-error-container text-on-error-container'
                          }`}>
                            {pass ? 'PASSED' : 'FAILED'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

      </main>
    </div>
  );
}
