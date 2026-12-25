import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AuthShell, GoogleIcon } from './LoginPage';

export const SignupPage: React.FC = () => {
  const { signInGoogle, signUpEmail, toast } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<'google' | 'signup' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setLoading('google');
    try {
      await signInGoogle();
      navigate('/dashboard');
    } catch {
      setError('Unable to sign up with Google right now. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading('signup');
    try {
      await signUpEmail(name.trim(), email.trim(), password);
      toast('Account created! Please check your email to verify your address.', 'success');
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-up is not enabled in this Firebase project yet. Enable it in Firebase Console or use Continue with Google.'
        );
      } else if (msg.includes('email-already-in-use')) {
        setError('An account with this email already exists. Please sign in instead.');
      } else {
        setError('Could not create your account right now. Try Continue with Google.');
      }
    } finally {
      setLoading(null);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-[340px] mx-auto">
        <div className="text-center mb-6">
          <h2 className="font-display font-bold text-[28px] tracking-tight text-neutral-950 leading-tight">
            Create Account
          </h2>
          <p className="mt-1.5 text-[14px] text-neutral-500">
            Start building your AI-powered tech career plan
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading !== null}
          className="w-full h-12 px-5 rounded-full border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-900 text-[14px] font-semibold flex items-center justify-center gap-3 transition-colors disabled:opacity-60"
        >
          {loading === 'google' ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleIcon />}
          Continue with Google
        </button>

        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-neutral-200" />
          <span className="text-xs font-medium text-neutral-400">or</span>
          <div className="flex-1 h-px bg-neutral-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div className="relative">
            <User className="w-[17px] h-[17px] text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              autoComplete="name"
              className="w-full h-11 pl-11 pr-4 rounded-full border border-neutral-200 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
            />
          </div>
          <div className="relative">
            <Mail className="w-[17px] h-[17px] text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              autoComplete="email"
              className="w-full h-11 pl-11 pr-4 rounded-full border border-neutral-200 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
            />
          </div>
          <div className="relative">
            <Lock className="w-[17px] h-[17px] text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create password (6+ chars)"
              autoComplete="new-password"
              className="w-full h-11 pl-11 pr-11 rounded-full border border-neutral-200 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 leading-snug">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading !== null}
            className="w-full h-12 rounded-full bg-[#0B0B0E] hover:bg-neutral-800 text-white text-[14.5px] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {loading === 'signup' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                Create Account
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-[13px] text-neutral-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-neutral-950 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
};
