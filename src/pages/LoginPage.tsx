import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from '../components/ui/BrandLogo';

export const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

export const AppleIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
  </svg>
);

export const AuthShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen w-full bg-[#F2F3F6] flex items-center justify-center p-4 sm:p-6 lg:p-10">
    <div className="w-full max-w-[900px] min-h-[560px] bg-white rounded-[28px] shadow-[0_24px_70px_-15px_rgba(0,0,0,0.14)] border border-neutral-200/80 overflow-hidden grid md:grid-cols-[43%_57%]">
      {/* Left Brand Panel (Black + Abstract Silver Waves) */}
      <div className="relative bg-[#09090B] text-white flex flex-col items-center justify-center px-8 py-12 text-center overflow-hidden min-h-[260px]">
        <img
          src="/src/assets/images/login_silver_waves_1798180739165.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-bottom opacity-90 pointer-events-none select-none"
        />
        <div className="relative z-10 flex flex-col items-center max-w-[280px] -mt-6">
          <BrandLogo className="w-16 h-16 text-white mb-5" />
          <h1 className="font-display font-bold text-[30px] leading-[1.12] tracking-tight text-white">
            AI Career
            <br />
            Platform
          </h1>
          <p className="mt-3.5 text-[14px] font-medium text-neutral-100 tracking-wide">
            Analyze. Learn. Match. Get Hired.
          </p>
          <p className="mt-6 text-[13px] text-neutral-400 leading-relaxed max-w-[230px]">
            Your AI technology career companion.
          </p>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="relative bg-white flex flex-col justify-center px-7 py-10 sm:px-12 sm:py-12">
        <div className="absolute top-7 right-7 text-neutral-900 pointer-events-none" aria-hidden="true">
          <Sparkles className="w-6 h-6" strokeWidth={1.75} />
        </div>
        {children}
      </div>
    </div>
  </div>
);

export const LoginPage: React.FC = () => {
  const { signInGoogle, signInEmail, resetPassword, enterDemoMode, toast } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPasswordStep, setShowPasswordStep] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<'google' | 'email' | 'reset' | 'demo' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setLoading('google');
    try {
      await signInGoogle();
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(
        msg.includes('popup-closed')
          ? 'Sign-in popup was closed before completing.'
          : msg.includes('unauthorized-domain')
            ? 'This domain is not authorized yet in Firebase Auth settings.'
            : 'Unable to complete Google sign-in. You can also try Demo Mode below.'
      );
    } finally {
      setLoading(null);
    }
  };

  const handleApple = () => {
    setError(null);
    setNotice(
      'Apple Sign-In is not enabled in this Firebase project yet. Enable the Apple provider in Firebase Console Authentication > Sign-in method, or use Continue with Google.'
    );
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!showPasswordStep) {
      setShowPasswordStep(true);
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading('email');
    try {
      await signInEmail(trimmed, password);
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not enabled in this Firebase project. Enable it in Firebase Console or use Continue with Google.'
        );
      } else if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
        setError('Invalid email or password. Please check your credentials or create an account.');
      } else {
        setError('Could not sign in with email right now. Please try Continue with Google.');
      }
    } finally {
      setLoading(null);
    }
  };

  const handleForgot = async () => {
    setError(null);
    setNotice(null);
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter your email address first to send a password reset link.');
      return;
    }
    setLoading('reset');
    try {
      await resetPassword(email.trim());
      setNotice('Password reset instructions were sent if an account exists for that email.');
      toast('Reset email requested.', 'info');
    } catch {
      setError('Password reset requires Email/Password Auth enabled in Firebase Console.');
    } finally {
      setLoading(null);
    }
  };

  const handleDemo = async () => {
    setLoading('demo');
    try {
      await enterDemoMode();
      navigate('/dashboard');
    } finally {
      setLoading(null);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-[340px] mx-auto">
        <div className="text-center mb-7">
          <h2 className="font-display font-bold text-[30px] tracking-tight text-neutral-950 leading-tight">
            Welcome Back!
          </h2>
          <p className="mt-1.5 text-[14.5px] text-neutral-500">
            Sign in to continue your journey
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading !== null}
            className="w-full h-12 px-5 rounded-full border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-900 text-[14px] font-semibold flex items-center justify-center gap-3 transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)] disabled:opacity-60"
          >
            {loading === 'google' ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleIcon />}
            Continue with Google
          </button>

          <button
            type="button"
            onClick={handleApple}
            disabled={loading !== null}
            className="w-full h-12 px-5 rounded-full border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-900 text-[14px] font-semibold flex items-center justify-center gap-3 transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)] disabled:opacity-60"
          >
            <AppleIcon />
            Continue with Apple
          </button>
        </div>

        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-neutral-200" />
          <span className="text-xs font-medium text-neutral-400">or</span>
          <div className="flex-1 h-px bg-neutral-200" />
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3" noValidate>
          <div className="relative">
            <Mail className="w-[17px] h-[17px] text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              aria-label="Email address"
              className="w-full h-12 pl-11 pr-4 rounded-full border border-neutral-200 bg-white text-[14px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10 transition"
            />
          </div>

          {showPasswordStep && (
            <div className="space-y-1.5">
              <div className="relative">
                <Lock className="w-[17px] h-[17px] text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  aria-label="Password"
                  className="w-full h-12 pl-11 pr-11 rounded-full border border-neutral-200 bg-white text-[14px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex justify-end px-2">
                <button
                  type="button"
                  onClick={handleForgot}
                  disabled={loading === 'reset'}
                  className="text-xs font-medium text-neutral-500 hover:text-neutral-900"
                >
                  Forgot password?
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 leading-snug">
              {error}
            </p>
          )}

          {notice && (
            <p className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-xl px-3.5 py-2.5 leading-snug">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={loading !== null}
            className="w-full h-12 rounded-full bg-[#0B0B0E] hover:bg-neutral-800 text-white text-[14.5px] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {loading === 'email' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                {showPasswordStep ? 'Sign in' : 'Continue'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-[13px] text-neutral-500">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-semibold text-neutral-950 hover:underline">
            Sign up
          </Link>
        </p>

        <div className="mt-5 pt-4 border-t border-neutral-100 text-center">
          <button
            type="button"
            onClick={handleDemo}
            disabled={loading !== null}
            className="text-xs font-medium text-neutral-500 hover:text-neutral-900 underline underline-offset-4 transition-colors"
          >
            {loading === 'demo' ? 'Opening demo...' : 'Preview in Demo Mode (sample local data)'}
          </button>
        </div>
      </div>
    </AuthShell>
  );
};
