
import React, { useState } from 'react';
import { User, Lock, ArrowRight, UserPlus, Bot, ShieldCheck, CreditCard, Sparkles, AlertCircle } from 'lucide-react';

interface AuthScreenProps {
  onLogin: (username: string) => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Admin Credentials
  const ADMIN_USERNAME = 'Abhishek';
  const ADMIN_PASSWORD = 'Siddanna';

  // Fix: handlePaidValidation now correctly triggers the selection and returns success state
  const handlePaidValidation = async () => {
    setIsLoading(true);
    try {
      // @ts-ignore - aistudio is provided by the global environment
      await window.aistudio.openSelectKey();
      // Per instructions, assume success after triggering the dialog to mitigate race conditions
      return true;
    } catch (e) {
      setError('Verification failed. A paid project is required.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser || !trimmedPass) {
      setError('Please fill in your credentials!');
      return;
    }

    const isAdmin = trimmedUser === ADMIN_USERNAME && trimmedPass === ADMIN_PASSWORD;

    if (isAdmin) {
      // Admin bypasses payment check
      onLogin(trimmedUser);
      return;
    }

    // For non-admins, check paid status.
    // If hasSelectedApiKey() returns false, we prompt for a key and then proceed immediately
    // to avoid potential race conditions where hasSelectedApiKey() might not update instantly.
    // @ts-ignore - aistudio is provided by the global environment
    const isPaid = await window.aistudio.hasSelectedApiKey();
    if (!isPaid) {
      try {
        // @ts-ignore - aistudio is provided by the global environment
        await window.aistudio.openSelectKey();
        // Assume the key selection was successful and proceed to login logic.
      } catch (err) {
        setError('A paid project key is required to proceed.');
        return;
      }
    }

    const users = JSON.parse(localStorage.getItem('robo_users') || '{}');

    if (isRegistering) {
      if (trimmedUser.toLowerCase() === ADMIN_USERNAME.toLowerCase()) {
        setError('This name is reserved for the Admin!');
        return;
      }
      
      if (users[trimmedUser]) {
        setError('This name is already taken!');
      } else {
        users[trimmedUser] = trimmedPass;
        localStorage.setItem('robo_users', JSON.stringify(users));
        onLogin(trimmedUser);
      }
    } else {
      if (users[trimmedUser] && users[trimmedUser] === trimmedPass) {
        onLogin(trimmedUser);
      } else {
        setError('Invalid credentials.');
      }
    }
  };

  return (
    <div className="h-full flex flex-col items-center justify-center p-8 bg-slate-900 relative overflow-hidden">
      {/* Premium background effects */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-500 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-500 rounded-full blur-[120px]"></div>
      </div>

      <div className="w-full max-w-md z-10 bg-white/5 backdrop-blur-xl p-8 rounded-[3rem] border border-white/10 shadow-2xl">
        <div className="text-center mb-10">
          <div className="inline-block p-5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl shadow-2xl mb-6 transform hover:scale-110 transition-transform cursor-default">
            <Bot className="w-14 h-14 text-white" />
          </div>
          <h1 className="text-4xl font-brand text-white mb-2 tracking-tight">YantraDynamics <span className="text-indigo-400">Pro</span></h1>
          <div className="flex justify-center gap-2">
            <span className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">Hardware Controller</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-4">
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 w-5 h-5 transition-colors" />
              <input
                type="text"
                placeholder="Pilot Name"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-white/5 border-2 border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white font-bold focus:border-indigo-500/50 focus:bg-white/10 outline-none transition-all placeholder:text-slate-600"
              />
            </div>

            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 w-5 h-5 transition-colors" />
              <input
                type="password"
                placeholder="Access Key"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border-2 border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white font-bold focus:border-indigo-500/50 focus:bg-white/10 outline-none transition-all placeholder:text-slate-600"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-rose-400 text-xs font-bold bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-4 flex flex-col gap-3">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-brand text-xl py-5 rounded-2xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isRegistering ? 'Register Pilot' : 'Launch System'}
              <ArrowRight className="w-6 h-6" />
            </button>

            {/* Non-Admin Subscription Unlock */}
            {username.trim() !== ADMIN_USERNAME && (
              <button
                type="button"
                onClick={handlePaidValidation}
                className="w-full bg-white/5 hover:bg-white/10 text-emerald-400 border border-emerald-500/30 font-bold py-3 rounded-2xl flex items-center justify-center gap-2 transition-all group"
              >
                <CreditCard className="w-4 h-4 group-hover:animate-bounce" />
                <span className="text-xs uppercase tracking-widest">Verify Paid Project</span>
                <Sparkles className="w-3 h-3 text-amber-400" />
              </button>
            )}
          </div>
        </form>

        <div className="mt-8 text-center flex flex-col gap-4">
          <button
            onClick={() => { setIsRegistering(!isRegistering); setError(''); }}
            className="text-slate-400 font-bold text-sm hover:text-white transition-colors"
          >
            {isRegistering ? 'Already have a pilot ID? Log in' : 'First mission? Create ID'}
          </button>
          
          <div className="pt-4 border-t border-white/5 flex items-center justify-center gap-6 opacity-40">
            <div className="flex items-center gap-1.5 text-[10px] text-indigo-400 font-black uppercase tracking-tighter">
              <ShieldCheck className="w-3.5 h-3.5" /> Admin Secure
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-black uppercase tracking-tighter">
              <Sparkles className="w-3.5 h-3.5" /> Pro Only
            </div>
          </div>
        </div>
      </div>
      
      {/* Help Link for non-admins as per billing requirements */}
      <a 
        href="https://ai.google.dev/gemini-api/docs/billing" 
        target="_blank" 
        rel="noopener noreferrer"
        className="mt-8 text-slate-500 text-[10px] hover:text-slate-300 transition-colors uppercase tracking-widest font-bold border-b border-slate-700 pb-0.5"
      >
        Subscription Billing Info
      </a>
    </div>
  );
};

export default AuthScreen;
