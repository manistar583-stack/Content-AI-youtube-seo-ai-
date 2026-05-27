import React, { useState } from 'react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail
} from 'firebase/auth';
import { auth } from './firebase';
import { Mail, KeyRound, AlertCircle, RefreshCw, LogIn, UserPlus } from 'lucide-react';

export function AuthPrompt({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError(null);
      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(auth, provider);
      if (credential.user) {
        onAuthenticated();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to sign in with Google');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }
    
    setLoading(true);
    setError(null);
    setVerificationSent(false);

    try {
      if (isRegistering) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(userCredential.user);
        setVerificationSent(true);
        setError("Account created! Please check your email to verify your account before proceeding.");
        setIsRegistering(false);
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        if (!userCredential.user.emailVerified) {
          setError("Please verify your email address. We sent a verification link to your email.");
          await sendEmailVerification(userCredential.user);
          setVerificationSent(true);
          return;
        }
        onAuthenticated();
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      setError("Please enter your email address to reset password.");
      return;
    }
    try {
      setLoading(true);
      await sendPasswordResetEmail(auth, email);
      setResetSent(true);
      setError("Password reset email sent.");
    } catch (err: any) {
      setError(err.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#0A0B0E] border border-[#1A1C23] p-6 max-w-md w-full shadow-2xl relative overflow-hidden">
        {/* Top visual accent */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 to-red-900" />
        
        <div className="flex flex-col items-center mb-8 mt-2 text-center">
            <div className="w-12 h-12 bg-red-600 rounded flex items-center justify-center font-bold text-white tracking-widest text-2xl mb-4 shadow-[0_0_20px_rgba(220,38,38,0.3)]">C</div>
            <h2 className="text-xl font-bold tracking-tight text-white uppercase flex items-center">
                CONTENT <span className="text-red-500 ml-1">AI</span> 
            </h2>
            <p className="text-slate-400 text-xs mt-2 font-mono max-w-[260px]">Authenticate to access SEO optimization & analytics</p>
        </div>

        {error && (
          <div className={`p-3 text-[11px] font-mono mb-4 flex items-start gap-2 \${verificationSent || resetSent ? 'bg-green-500/10 text-green-400 border border-green-500/30' : 'bg-red-500/10 text-red-400 border border-red-500/30'}`}>
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleEmailAuth} className="flex flex-col gap-4 mb-4">
          <div className="flex gap-2 w-full">
            <button 
              type="button" 
              onClick={() => setIsRegistering(false)} 
              className={`flex-1 py-2 text-xs font-mono uppercase tracking-widest transition-colors \${!isRegistering ? 'bg-[#1F222B] text-white border border-[#2A2E39]' : 'bg-transparent text-slate-500 hover:text-slate-300'}`}
            >
              Sign In
            </button>
            <button 
              type="button" 
              onClick={() => setIsRegistering(true)} 
              className={`flex-1 py-2 text-xs font-mono uppercase tracking-widest transition-colors \${isRegistering ? 'bg-[#1F222B] text-white border border-[#2A2E39]' : 'bg-transparent text-slate-500 hover:text-slate-300'}`}
            >
              Sign Up
            </button>
          </div>

          <div className="flex flex-col gap-3">
             <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full bg-[#0F1117] border border-[#1F222B] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-600 outline-none focus:border-red-500/50 transition-colors"
                />
             </div>
             <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full bg-[#0F1117] border border-[#1F222B] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-600 outline-none focus:border-red-500/50 transition-colors"
                />
             </div>
          </div>
          
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-[#1A1C23] hover:bg-[#2A2E39] border border-[#2A2E39] text-white font-mono text-xs uppercase tracking-widest py-3 transition-colors flex justify-center items-center gap-2 mt-2 disabled:opacity-50"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : isRegistering ? <><UserPlus className="w-4 h-4" /> Create Account</> : <><LogIn className="w-4 h-4" /> Sign In</>}
          </button>
        </form>

        {!isRegistering && (
           <div className="text-center mb-6">
             <button type="button" onClick={handleResetPassword} className="text-[10px] text-slate-500 hover:text-slate-300 transition-colors font-mono uppercase tracking-widest">Forgot Password?</button>
           </div>
        )}

        <div className="relative flex items-center justify-center my-6">
           <div className="absolute inset-0 flex items-center">
             <div className="w-full border-t border-[#1F222B]"></div>
           </div>
           <div className="relative bg-[#0A0B0E] px-4 font-mono text-[9px] uppercase tracking-widest text-slate-600">Secure SSO</div>
        </div>

        <button 
          onClick={handleGoogleSignIn} 
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-[#0F1117] hover:bg-[#1A1C23] border border-[#1F222B] hover:border-slate-600 text-slate-300 hover:text-white py-3 transition-colors disabled:opacity-50 text-xs font-mono tracking-widest uppercase"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Continue with Google
        </button>

      </div>
    </div>
  );
}
