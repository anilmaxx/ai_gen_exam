import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import StudentDashboard from './pages/StudentDashboard';
import ExamRoom from './pages/ExamRoom';
import FacultyDashboard from './pages/FacultyDashboard';

function MainApp() {
  const { user, loading, getAuthHeaders } = useAuth();
  const [activeAttemptId, setActiveAttemptId] = useState(null);
  const [activeExamId, setActiveExamId] = useState(null);

  // Check if student has an active exam attempt already running
  useEffect(() => {
    if (user && user.role === 'student') {
      const checkActiveAttempt = async () => {
        try {
          const response = await fetch('/api/attempts/active', {
            headers: getAuthHeaders()
          });
          if (response.ok) {
            const data = await response.json();
            if (data && data.attempt) {
              setActiveAttemptId(data.attempt.id || data.attempt._id);
            }
          }
        } catch (err) {
          console.error('Failed to check active attempts:', err);
        }
      };
      checkActiveAttempt();
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-primary-fixed border-t-primary rounded-full animate-spin"></div>
          <span className="material-symbols-outlined absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary text-xl">school</span>
        </div>
        <p className="mt-4 text-headline-sm font-bold text-primary tracking-wide">EduQuest AI</p>
        <p className="mt-1 text-label-sm text-on-surface-variant/70 uppercase tracking-widest font-semibold">Academic Precision</p>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  // Route student
  if (user.role === 'student') {
    if (activeAttemptId) {
      return (
        <ExamRoom 
          attemptId={activeAttemptId} 
          onFinish={() => {
            setActiveAttemptId(null);
            setActiveExamId(null);
          }} 
        />
      );
    }
    return (
      <StudentDashboard 
        onStartExam={(examId, attemptId) => {
          setActiveAttemptId(attemptId);
          setActiveExamId(examId);
        }} 
      />
    );
  }

  // Route faculty
  return <FacultyDashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
