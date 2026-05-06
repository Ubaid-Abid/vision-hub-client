import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Save, ShieldCheck, User, Camera, 
  Trash2, Globe, CheckCircle2, AlertCircle, GitCommit 
} from 'lucide-react';

interface ProfileProps {
  user: any;
  token: string | null;
  onUpdateUser: (newData: any) => void;
}

const Profile: React.FC<ProfileProps> = ({ user, token, onUpdateUser }) => {
  const navigate = useNavigate();
  const classicPlaceholder = 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y';

  const [formData, setFormData] = useState({
    username: user?.username || '',
    bio: user?.bio || '',
    password: '',
    profile_picture: user?.profile_picture === classicPlaceholder ? '' : user?.profile_picture || ''
  });

  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null);
  const [contributions, setContributions] = useState<any[]>([]);

  const showToast = (msg: string, type: 'success'|'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const fetchGraph = async () => {
      try {
        const res = await axios.get('https://vision-hub-api.onrender.com/api/users/contributions', { 
          headers: { Authorization: `Bearer ${token}` } 
        });
        setContributions(res.data);
      } catch(e) { console.error("Sync Error"); }
    };
    if (token) fetchGraph();
  }, [token]);

  // Generate last 365 days correctly (local time)
  const days = Array.from({length: 365}).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (364 - i));
      return d.toLocaleDateString('en-CA'); // Force YYYY-MM-DD
  });

  const contribMap = contributions.reduce((acc, curr) => { 
    // SQL returns 'yyyy-mm-dd', we map it directly
    acc[curr.date] = curr.count; 
    return acc; 
  }, {} as Record<string, number>);

  const handleSave = async () => {
    try {
      const pictureToSave = formData.profile_picture || classicPlaceholder;
      await axios.put('https://vision-hub-api.onrender.com/api/users/profile', {
        ...formData, profile_picture: pictureToSave
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      onUpdateUser({ username: formData.username, bio: formData.bio, profile_picture: pictureToSave });
      showToast("System Update Successful.", "success");
    } catch (err) { showToast("Update Failed.", "error"); }
  };

  const avatarSeeds = ['Felix', 'Aneka', 'Buddy', 'Max', 'Caleb', 'Zoe', 'Loki', 'Sasha'];

  return (
    <div className="min-h-screen bg-[#020617] text-slate-300 font-sans selection:bg-blue-500/30 relative">
      {toast && (
        <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[1000] flex items-center gap-3 px-6 py-4 rounded-2xl border shadow-2xl animate-in slide-in-from-top-5 duration-300 ${toast.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span className="text-[10px] font-black uppercase tracking-widest">{toast.msg}</span>
        </div>
      )}

      <div className="max-w-7xl w-full mx-auto p-8 pb-32">
        <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-slate-500 hover:text-blue-400 mb-10 transition-colors font-mono text-xs uppercase tracking-widest group">
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform"/> RETURN_TO_DASHBOARD
        </button>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {/* Avatar Section */}
          <div className="space-y-6">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-3xl blur opacity-25 group-hover:opacity-75 transition duration-1000"></div>
              <img src={formData.profile_picture || classicPlaceholder} className="relative w-full aspect-square rounded-3xl border-2 border-blue-500/30 bg-slate-900 shadow-2xl object-cover" alt="Profile" />
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 opacity-0 group-hover:opacity-100 rounded-3xl transition-all pointer-events-none">
                <Camera className="text-white" />
              </div>
            </div>
            
            <div className="bg-slate-900/50 p-6 rounded-2xl border border-white/5">
              <div className="grid grid-cols-4 gap-2">
                {avatarSeeds.map(seed => (
                  <button key={seed} type="button" onClick={() => setFormData(prev => ({...prev, profile_picture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`}))} className={`rounded-lg overflow-hidden border transition-all ${formData.profile_picture.includes(seed) ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-white/5 hover:border-white/20'}`}>
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`} alt="seed" />
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setFormData(prev => ({...prev, profile_picture: ''}))} className="w-full mt-6 flex items-center justify-center gap-2 py-2.5 text-[9px] font-bold text-red-400 hover:bg-red-400/10 rounded-xl transition-all uppercase tracking-tighter">
                <Trash2 size={12} /> Remove Picture
              </button>
            </div>
          </div>

          {/* Form Section */}
          <div className="md:col-span-2 space-y-10">
            <section className="border-b border-white/5 pb-8">
              <h2 className="text-3xl font-bold text-white mb-2 tracking-tight flex items-center gap-3"><Globe size={28} className="text-blue-500" /> Public Profile</h2>
              <p className="text-slate-500 text-sm">Update your mainframe identity. Changes sync across the network immediately.</p>
            </section>

            <div className="space-y-8">
              <div className="space-y-2">
                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest flex items-center gap-2"><User size={12}/> Identifier (Username)</label>
                <input type="text" value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} className="w-full bg-slate-950 border border-white/10 rounded-xl px-5 py-4 text-white focus:border-blue-500/50 outline-none transition-all shadow-inner" />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Bio_Sequence</label>
                <textarea value={formData.bio} onChange={(e) => setFormData({...formData, bio: e.target.value})} className="w-full bg-slate-950 border border-white/10 rounded-xl px-5 py-4 text-white focus:border-blue-500/50 outline-none h-40 resize-none transition-all shadow-inner" />
              </div>

              <div className="flex gap-4 pt-10">
                <button type="button" onClick={() => navigate('/dashboard')} className="flex-1 py-4 border border-white/10 text-slate-500 font-bold rounded-2xl text-[10px] hover:bg-white/5 transition-all uppercase tracking-widest">Discard</button>
                <button type="button" onClick={handleSave} className="flex-[2] bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-xl shadow-blue-900/40 transition-all active:scale-95 text-[10px] uppercase tracking-widest"><Save size={18}/> Commit Changes</button>
              </div>
            </div>
          </div>
        </div>

        {/* --- FULL WIDTH CONTRIBUTION HEATMAP --- */}
        <div className="mt-20 pt-10 border-t border-white/5 w-full">
            <h3 className="text-xl font-bold text-white mb-8 flex items-center gap-3">
                <GitCommit className="text-green-500" /> Contribution Activity
            </h3>
            <div className="bg-slate-950/40 p-10 rounded-[2.5rem] border border-white/5 shadow-2xl">
                <div className="overflow-x-auto custom-scrollbar pb-6">
                    <div className="grid grid-flow-col gap-2 w-max" style={{ gridTemplateRows: 'repeat(7, 1fr)' }}>
                        {days.map(date => {
                            const count = contribMap[date] || 0;
                            let bg = 'bg-slate-800/30';
                            if (count === 1) bg = 'bg-green-900/80';
                            if (count === 2) bg = 'bg-green-700';
                            if (count >= 3) bg = 'bg-green-500';
                            
                            return (
                                <div 
                                    key={date} 
                                    title={`${count} commits on ${date}`} 
                                    className={`w-5 h-5 rounded-[4px] ${bg} transition-all hover:ring-2 hover:ring-blue-400 cursor-pointer hover:scale-125 z-10`}
                                ></div>
                            );
                        })}
                    </div>
                </div>
                
                <div className="flex items-center justify-between mt-8 border-t border-white/5 pt-8">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-600/10 rounded-2xl border border-blue-500/20">
                            <GitCommit size={20} className="text-blue-400" />
                        </div>
                        <div>
                            <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">Annual Mainframe Activity</p>
                            <p className="text-2xl font-black text-white leading-none mt-1">
                                {contributions.reduce((acc, c) => acc + c.count, 0)} <span className="text-xs text-green-400 font-bold uppercase ml-1">Commits</span>
                            </p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-4 px-6 py-3 bg-slate-900/50 rounded-2xl border border-white/5">
                        <span className="text-[10px] text-slate-500 font-mono uppercase">Vibe Check:</span>
                        <div className="flex gap-2">
                            <div className="w-5 h-5 bg-slate-800/30 rounded-[4px]"></div>
                            <div className="w-5 h-5 bg-green-900/80 rounded-[4px]"></div>
                            <div className="w-5 h-5 bg-green-700 rounded-[4px]"></div>
                            <div className="w-5 h-5 bg-green-500 rounded-[4px]"></div>
                        </div> 
                        <span className="text-[10px] text-slate-500 font-mono uppercase">Busy</span>
                    </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;