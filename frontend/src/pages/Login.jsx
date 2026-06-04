import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, register, error: authError } = useAuth();
  
  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    setLoading(true);

    if (!email || !password || (isRegister && !name)) {
      setValidationError('Please fill in all fields.');
      setLoading(false);
      return;
    }

    try {
      if (isRegister) {
        await register(name, email, password, role);
      } else {
        await login(email, password);
      }
    } catch (err) {
      console.error('Authentication error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-8 bg-surface selection:bg-secondary-fixed-dim">
      
      {/* Auth Container */}
      <main className="w-full max-w-container-max grid md:grid-cols-2 bg-surface-container-lowest rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] overflow-hidden min-h-[700px] border border-outline-variant/30">
        
        {/* Left Side: Educational Imagery & Branding */}
        <section className="hidden md:flex flex-col justify-between p-12 bg-primary relative overflow-hidden text-on-primary">
          {/* Decorative Background Pattern */}
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-0 right-0 w-96 h-96 bg-secondary rounded-full -mr-48 -mt-48 blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-tertiary rounded-full -ml-48 -mb-48 blur-3xl"></div>
          </div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-8">
              <span className="material-symbols-outlined text-[40px] text-secondary-fixed" style={{ fontVariationSettings: "'FILL' 1" }}>school</span>
              <h1 className="font-headline-md text-headline-md tracking-tight font-black">EduQuest AI</h1>
            </div>
            <div className="space-y-4">
              <h2 className="font-headline-lg text-headline-lg leading-tight max-w-md font-bold">Empowering academic precision through intelligent automation.</h2>
              <p className="font-body-lg text-body-lg text-on-primary/80 max-w-sm">Join a community of students and faculty leveraging AI to streamline assessments and enhance learning outcomes.</p>
            </div>
          </div>
          
          <div className="relative z-10">
            <div className="bg-primary-container/80 p-6 rounded-xl border border-white/10 backdrop-blur-sm">
              <div className="flex gap-4 items-center mb-4">
                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-on-primary/20 bg-slate-300">
                  <img 
                    alt="Testimonial User" 
                    className="w-full h-full object-cover" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuA4IspPx49TFXG-chCb6CxIerbBysd0cs3V_7NCfVGM5Ma6mHmO3W68EIW2Iz0usNUl54dSIbT9p_yOM1BAl-2FTVAa6AXe18gDpzSHw9_oj0mh1HWOXK3UJKRnT_9yoFd4kUMzLxwhTh-iRrBxuW4s9vJpv98kASCxY_p-w6QqhVuRE6vleEfZ1Wg7BIGmHo7bmgktx5IRWPNYI8lQIAhzXt17lPu-WFAHMKu1-9HQDCEaqfA-ByyucXwWhsT9m2JbJrxAMtf9lQ4"
                  />
                </div>
                <div>
                  <p className="font-label-md text-label-md text-on-primary font-bold">Dr. Sarah Jenkins</p>
                  <p className="font-label-sm text-label-sm text-on-primary/60">Dean of Sciences</p>
                </div>
              </div>
              <p className="italic font-body-md text-body-md text-on-primary/90">"The MCQ generation tool has reduced our faculty's administrative load by 40%, allowing more time for direct student mentorship."</p>
            </div>
          </div>
          
          {/* Background Image Overlay */}
          <img 
            className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-overlay pointer-events-none" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBTE9qXIlpuiMQgYFZ9lNSZNNc-C-BHZ6kmM8YiCA19AXyCey-VilswyGOPzIxeU7EbAGEZKR0OFZpim_crXtBScGddDH_BhR4QWU6_zHIHdhfM4_qXxVmO-bx6kaD66KymK1SQhN6o48_WOAdI0pN1A5qVkRwsHYcJ61D44ReVbQwg_Uu09u_cX3VYr70q8NTzl3AanheyzgAjXyZS-botLjjj6OUJgCeohCoLVEaBPZ9A1AR4qPsFY9tozkzZweIoJkcGHiD1Jys" 
            alt="University interior library"
          />
        </section>
        
        {/* Right Side: Auth Forms */}
        <section className="flex flex-col p-8 md:p-16 overflow-y-auto justify-center">
          <div className="w-full max-w-sm mx-auto flex flex-col h-full justify-center">
            
            {/* Logo Mobile Only */}
            <div className="md:hidden flex items-center gap-2 mb-8 justify-center">
              <span className="material-symbols-outlined text-primary text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>school</span>
              <h1 className="font-headline-md text-headline-md text-primary tracking-tight font-black">EduQuest AI</h1>
            </div>
            
            {/* Tabs */}
            <div className="relative flex mb-8 bg-surface-container-low rounded-lg p-1">
              <button 
                type="button"
                className={`relative z-10 flex-1 py-2 font-label-md text-label-md transition-colors duration-300 ${!isRegister ? 'text-primary font-bold' : 'text-on-surface-variant'}`}
                onClick={() => { setIsRegister(false); setValidationError(''); }}
              >
                Login
              </button>
              <button 
                type="button"
                className={`relative z-10 flex-1 py-2 font-label-md text-label-md transition-colors duration-300 ${isRegister ? 'text-primary font-bold' : 'text-on-surface-variant'}`}
                onClick={() => { setIsRegister(true); setValidationError(''); }}
              >
                Register
              </button>
              
              <div 
                className="active-tab-indicator absolute top-1 left-1 w-[calc(50%-4px)] h-[calc(100%-8px)] bg-surface-container-lowest rounded-md shadow-sm border border-outline-variant/30"
                style={{ 
                  transform: isRegister ? 'translateX(100%)' : 'translateX(0)',
                  transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
                }}
              ></div>
            </div>
            
            {/* Form */}
            <form className="space-y-5" onSubmit={handleSubmit}>
              
              {/* Role Selection */}
              <div className="space-y-2">
                <label className="font-label-md text-label-md text-on-surface-variant font-medium block">Select Your Role</label>
                <div className="grid grid-cols-2 gap-4">
                  
                  <label className="cursor-pointer group">
                    <input 
                      type="radio" 
                      name="role" 
                      className="peer hidden" 
                      checked={role === 'student'} 
                      onChange={() => setRole('student')}
                    />
                    <div className="flex items-center justify-center gap-2 p-3 rounded-lg border border-outline-variant bg-surface-container-low peer-checked:border-secondary peer-checked:bg-secondary-fixed transition-all group-hover:bg-surface-container">
                      <span className={`material-symbols-outlined text-[20px] ${role === 'student' ? 'text-primary' : 'text-on-surface-variant'}`}>school</span>
                      <span className={`font-label-md text-label-md ${role === 'student' ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>Student</span>
                    </div>
                  </label>
                  
                  <label className="cursor-pointer group">
                    <input 
                      type="radio" 
                      name="role" 
                      className="peer hidden" 
                      checked={role === 'faculty'} 
                      onChange={() => setRole('faculty')}
                    />
                    <div className="flex items-center justify-center gap-2 p-3 rounded-lg border border-outline-variant bg-surface-container-low peer-checked:border-secondary peer-checked:bg-secondary-fixed transition-all group-hover:bg-surface-container">
                      <span className={`material-symbols-outlined text-[20px] ${role === 'faculty' ? 'text-primary' : 'text-on-surface-variant'}`}>person</span>
                      <span className={`font-label-md text-label-md ${role === 'faculty' ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>Faculty</span>
                    </div>
                  </label>
                  
                </div>
              </div>
              
              {/* Error messages */}
              {(authError || validationError) && (
                <div className="p-3 bg-error-container text-on-error-container text-label-sm font-semibold rounded-lg border border-error/20">
                  <span className="material-symbols-outlined text-sm mr-2 align-middle">error</span>
                  {authError || validationError}
                </div>
              )}

              {/* Registration Fields (Name) */}
              {isRegister && (
                <div className="space-y-1.5 animate-fadeIn">
                  <label className="font-label-md text-label-md text-on-surface-variant font-medium block" htmlFor="name">Full Name</label>
                  <input 
                    className="w-full h-11 px-4 rounded-lg border border-outline-variant focus:border-secondary focus:ring-1 focus:ring-secondary bg-surface outline-none transition-all placeholder:text-outline-variant/60" 
                    id="name" 
                    placeholder="John Doe" 
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}
              
              {/* Common Fields */}
              <div className="space-y-1.5">
                <label className="font-label-md text-label-md text-on-surface-variant font-medium block" htmlFor="email">Email Address</label>
                <input 
                  className="w-full h-11 px-4 rounded-lg border border-outline-variant focus:border-secondary focus:ring-1 focus:ring-secondary bg-surface outline-none transition-all placeholder:text-outline-variant/60" 
                  id="email" 
                  placeholder="name@university.edu" 
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-label-md text-label-md text-on-surface-variant font-medium block" htmlFor="password">Password</label>
                  {!isRegister && (
                    <a className="font-label-sm text-label-sm text-secondary hover:underline" href="#">Forgot Password?</a>
                  )}
                </div>
                <input 
                  className="w-full h-11 px-4 rounded-lg border border-outline-variant focus:border-secondary focus:ring-1 focus:ring-secondary bg-surface outline-none transition-all placeholder:text-outline-variant/60" 
                  id="password" 
                  placeholder="••••••••" 
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {/* Actions */}
              <button 
                className="w-full h-11 bg-primary text-on-primary font-label-md text-label-md rounded-lg hover:opacity-90 active:scale-[0.98] transition-all shadow-md mt-4 flex items-center justify-center font-bold disabled:opacity-50"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Processing...
                  </span>
                ) : (
                  isRegister ? 'Create Account' : 'Sign In'
                )}
              </button>
            </form>
            
            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-outline-variant/50"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-surface-container-lowest text-on-surface-variant/80 font-label-sm text-label-sm">Or continue with</span>
              </div>
            </div>
            
            {/* Social Logins */}
            <div className="grid grid-cols-2 gap-4">
              <button 
                type="button"
                onClick={() => { setEmail('student@eduquest.edu'); setPassword('password123'); setRole('student'); }}
                className="flex items-center justify-center gap-2 h-11 rounded-lg border border-outline-variant bg-surface hover:bg-surface-container-low transition-all active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-sm text-primary">school</span>
                <span className="font-label-md text-label-md text-on-surface-variant font-medium">Demo Student</span>
              </button>
              <button 
                type="button"
                onClick={() => { setEmail('sarah.jenkins@eduquest.edu'); setPassword('password123'); setRole('faculty'); }}
                className="flex items-center justify-center gap-2 h-11 rounded-lg border border-outline-variant bg-surface hover:bg-surface-container-low transition-all active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-sm text-secondary">person</span>
                <span className="font-label-md text-label-md text-on-surface-variant font-medium">Demo Faculty</span>
              </button>
            </div>

            <footer className="mt-8 text-center">
              <p className="font-label-sm text-label-sm text-on-surface-variant/60">
                By continuing, you agree to EduQuest's <a className="text-secondary hover:underline" href="#">Terms of Service</a> and <a class="text-secondary hover:underline" href="#">Privacy Policy</a>.
              </p>
            </footer>

          </div>
        </section>
        
      </main>
    </div>
  );
}
