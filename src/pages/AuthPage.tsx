import React, { useState } from 'react';
import { Mail, Lock, User, ArrowRight, Loader2, ShieldCheck, Eye, EyeOff, AlertCircle, ChevronLeft, Hexagon } from 'lucide-react';
import axios from 'axios';

const AuthPage: React.FC<{ onLoginSuccess: (token: string, user: any) => void }> = ({ onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
  });

  const clearError = () => { if (errorMsg) setErrorMsg(null); };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthenticating(true);
    setErrorMsg(null);

    try {
      const endpoint = isLogin ? '/api/login' : '/api/users';
      const response = await axios.post(`https://vision-hub-api.onrender.com${endpoint}`, formData);
      
      setTimeout(() => {
        if (response.data.token) {
         onLoginSuccess(response.data.token, response.data.user);
        } else {
          setIsLogin(true);
          setIsAuthenticating(false);
        }
      }, 2000);
    } catch (error: any) {
      setTimeout(() => {
        setIsAuthenticating(false);
        setErrorMsg(error.response?.data?.error || "ACCESS_DENIED");
        setFormData({ ...formData, password: '' });
      }, 1500);
    }
  };

  if (isAuthenticating) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#020617]">
        <div className="relative w-32 h-32 flex items-center justify-center">
            <div className="absolute inset-0 border-4 border-t-blue-500 border-r-transparent border-b-blue-500 border-l-transparent rounded-full animate-spin"></div>
            <ShieldCheck size={48} className="text-blue-400 animate-pulse" />
        </div>
        <h2 className="mt-10 text-blue-400 font-mono tracking-[0.4em] uppercase text-xs animate-pulse">Syncing Secure Node...</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#020617] p-4 relative overflow-hidden font-sans">
      
      {/* BACKGROUND ELEMENTS */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:45px_45px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-blue-600/5 via-transparent to-indigo-600/5"></div>
      </div>

      <div className="w-full max-w-md z-10">
        <div className={`relative bg-slate-950/90 backdrop-blur-3xl border ${errorMsg ? 'border-red-500/50' : 'border-blue-500/20'} p-10 rounded-[2.5rem] shadow-[0_0_50px_-12px_rgba(59,130,246,0.3)]`}>
          
          {/* RETURN OPTION (Only shows on Signup) */}
          {!isLogin && (
            <button 
              onClick={() => {setIsLogin(true); setErrorMsg(null);}}
              className="absolute top-8 left-8 text-slate-500 hover:text-blue-400 flex items-center gap-1 text-[10px] tracking-widest uppercase transition-colors font-bold"
            >
              <ChevronLeft size={14} /> Back
            </button>
          )}

          {/* FANCY LOGO CORE */}
          <div className="flex flex-col items-center mb-10">
            <div className="relative group cursor-pointer">
              {/* Rotating outer hexagon glow */}
              <div className="absolute -inset-4 bg-blue-600/20 rounded-full blur-2xl group-hover:bg-blue-500/40 transition duration-500"></div>
              
              <div className="relative w-20 h-20 flex items-center justify-center">
                <Hexagon size={80} strokeWidth={1} className="text-blue-500/30 absolute animate-[spin_10s_linear_infinite]" />
                <Hexagon size={60} strokeWidth={1.5} className="text-blue-400 absolute animate-[spin_6s_linear_infinite_reverse]" />
                <span className="text-blue-400 text-3xl font-black italic tracking-tighter z-10 drop-shadow-[0_0_8px_rgba(96,165,250,0.8)]">VH</span>
              </div>
            </div>
            
            <h1 className="text-white font-bold text-xl mt-4 tracking-[0.2em] uppercase">
                Vision<span className="text-blue-500">Hub</span>
            </h1>
            <div className="h-[1px] w-12 bg-gradient-to-r from-transparent via-blue-500 to-transparent mt-2"></div>
          </div>

          {errorMsg && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-[10px] font-mono uppercase animate-shake">
              <AlertCircle size={14} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
  {!isLogin && (
    <div className="relative group">
      <User className="absolute left-4 top-3.5 text-slate-600 group-focus-within:text-blue-400 transition-colors" size={16} />
      <input 
        type="text" required placeholder="Username" onFocus={clearError}
        className="w-full bg-slate-900/50 border border-white/5 rounded-2xl py-3.5 pl-12 pr-4 text-white text-sm focus:outline-none focus:border-blue-500/50 transition-all"
        value={formData.username}
        onChange={(e) => setFormData({...formData, username: e.target.value})}
      />
    </div>
  )}

  <div className="relative group">
    <Mail className="absolute left-4 top-3.5 text-slate-600 group-focus-within:text-blue-400 transition-colors" size={16} />
    <input 
      type="email" required placeholder="Email Address" onFocus={clearError}
      className="w-full bg-slate-900/50 border border-white/5 rounded-2xl py-3.5 pl-12 pr-4 text-white text-sm focus:outline-none focus:border-blue-500/50 transition-all"
      value={formData.email}
      onChange={(e) => setFormData({...formData, email: e.target.value})}
    />
  </div>

  <div className="relative group">
    <Lock className="absolute left-4 top-3.5 text-slate-600 group-focus-within:text-blue-400 transition-colors" size={16} />
    <input 
      type={showPassword ? "text" : "password"} required placeholder="Password" onFocus={clearError}
      className="w-full bg-slate-900/50 border border-white/5 rounded-2xl py-3.5 pl-12 pr-12 text-white text-sm focus:outline-none focus:border-blue-500/50 transition-all"
      value={formData.password}
      onChange={(e) => setFormData({...formData, password: e.target.value})}
    />
    <button 
      type="button" onClick={() => setShowPassword(!showPassword)}
      className="absolute right-4 top-3.5 text-slate-600 hover:text-blue-400 transition-colors"
    >
      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  </div>

  <button className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center gap-3 active:scale-[0.98] mt-6">
    <span className="tracking-widest text-xs uppercase">{isLogin ? "Sign In" : "Create Account"}</span>
    <ArrowRight size={16} />
  </button>
</form>

{/* Updated bottom buttons for clarity */}
<div className="mt-8 text-center border-t border-white/5 pt-6">
  <button 
    onClick={() => {setIsLogin(!isLogin); setErrorMsg(null);}}
    className="text-slate-500 text-[11px] tracking-widest font-medium hover:text-blue-400 transition-colors uppercase"
  >
    {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Log In"}
  </button>
</div>
          
        </div>
      </div>
    </div>
  );
};

export default AuthPage;