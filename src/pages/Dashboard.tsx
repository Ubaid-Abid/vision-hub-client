import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Search, Plus, Users, Globe, MapPin, LogOut, ChevronRight, 
  GitBranch, ShieldAlert, X, Check, UserX, MessageSquare, Send, Camera 
} from 'lucide-react';

interface DashboardProps {
  user: any;
  token: string | null;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, token, onLogout }) => {
  const navigate = useNavigate();
  
  // --- 1. DATA STATES ---
  const [repos, setRepos] = useState<any[]>([]); 
  const [localSearch, setLocalSearch] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');

  // --- 2. SOCIAL & MODAL STATES ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSocialOpen, setIsSocialOpen] = useState(false);
  const [socialTab, setSocialTab] = useState<'search' | 'requests' | 'friends'>('search');
  const [socialSearch, setSocialSearch] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [friendsList, setFriendsList] = useState<any[]>([]);
  const [requestCount, setRequestCount] = useState(0);
  const [confirmDialog, setConfirmDialog] = useState<{title: string, msg: string, action: () => void} | null>(null);

  // --- 3. CHAT STATES ---
  const [activeChat, setActiveChat] = useState<any>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- 4. REPO CREATION STATES ---
  const [newRepoName, setNewRepoName] = useState('');
  const [repoVisibility, setRepoVisibility] = useState('Public');

  // --- 5. DYNAMIC PROPS & PLACEHOLDERS ---
  const { bio: userBio, username: displayName, email: userEmail, profile_picture } = user || {};
  const currentUserId = user?.user_id || user?.id; // Needed for Fork check
  const classicPlaceholder = 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y';

  // --- DATA FETCHING ---
  const fetchRepos = async () => {
    try {
      const response = await axios.get('https://vision-hub-api.onrender.com/api/repos', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRepos(response.data);
    } catch (err) { console.error("Failed to load repositories."); }
  };

  const fetchRequestCount = async () => {
    try {
      const res = await axios.get('https://vision-hub-api.onrender.com/api/friends/requests/count', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequestCount(res.data.count);
    } catch (err) { console.error(err); }
  };

  const fetchPendingRequests = async () => {
    try {
      const res = await axios.get('https://vision-hub-api.onrender.com/api/friends/requests', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingRequests(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchFriends = async () => {
    try {
      const res = await axios.get('https://vision-hub-api.onrender.com/api/friends', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFriendsList(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchChatHistory = async (friendId: number) => {
    try {
      const res = await axios.get(`https://vision-hub-api.onrender.com/api/messages/${friendId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setChatMessages(res.data);
    } catch (err) { console.error(err); }
  };

  // --- HANDLERS ---
  const handleGlobalSearch = async (val: string) => {
    setGlobalSearch(val);
    
    // Clear local search so it doesn't hide the global results
    if (val.length > 0) {
        setLocalSearch(''); 
    }
    
    if (val.length < 2) { fetchRepos(); return; }
    try {
      const res = await axios.get(`https://vision-hub-api.onrender.com/api/repos/global?q=${val}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRepos(res.data);
    } catch (err) { console.error(err); }
  };

  const handleUserSearch = async (query: string) => {
    setSocialSearch(query);
    if (query.length < 2) return setSearchResults([]);
    try {
      const res = await axios.get(`https://vision-hub-api.onrender.com/api/users/search?q=${query}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSearchResults(res.data);
    } catch (err) { console.error(err); }
  };

  const handleCreateRepo = async () => {
    if (!newRepoName) return alert("Enter project name.");
    try {
      await axios.post('https://vision-hub-api.onrender.com/api/repos', 
        { name: newRepoName, visibility: repoVisibility.toLowerCase() }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setIsModalOpen(false);
      setNewRepoName('');
      fetchRepos();
    } catch (err) { alert("Failed to create repo."); }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !activeChat) return;
    try {
      await axios.post('https://vision-hub-api.onrender.com/api/messages', 
        { receiver_id: activeChat.user_id, content: newMessage }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewMessage('');
      fetchChatHistory(activeChat.user_id);
    } catch (err) { console.error(err); }
  };

  const handleResponse = async (requestId: number, status: string) => {
    try {
      await axios.put(`https://vision-hub-api.onrender.com/api/friends/requests/${requestId}`, 
        { status }, { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchPendingRequests();
      fetchRequestCount();
      if (status === 'accepted') fetchFriends();
    } catch (err) { alert("Action failed."); }
  };

  const handleFork = async (repoId: number) => {
    if (!window.confirm("Fork this repository to your account?")) return;
    try {
      const res = await axios.post(`https://vision-hub-api.onrender.com/api/repos/${repoId}/fork`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert("Project forked! Redirecting to your copy...");
      navigate(`/repo/${res.data.newRepoId}`);
    } catch (err) {
      alert("Forking failed. System busy.");
    }
  };

 // ✨ FIX 2: In-App Unfriend Confirmation
  const handleRemoveFriend = (friendId: number) => {
    setConfirmDialog({
      title: "Sever Connection",
      msg: "Are you sure you want to remove this user from your circle? This will revoke all shared repository accesses.",
      action: async () => {
        try {
          await axios.delete(`https://vision-hub-api.onrender.com/api/friends/${friendId}`, { headers: { Authorization: `Bearer ${token}` } });
          fetchFriends(); fetchRepos();
        } catch (err) { console.error("Failed to remove friend."); }
      }
    });
  };

  // ✨ FIX 2: Added Function to Send Friend Requests
  const handleSendRequest = async (receiverId: number) => {
    try {
      await axios.post('https://vision-hub-api.onrender.com/api/friends/request', { receiver_id: receiverId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Update local state to visually change the button to 'SENT'
      setSearchResults(prev => prev.map(u => u.user_id === receiverId ? { ...u, requestSent: true } : u));
    } catch (err) { alert("Failed to send request."); }
  };
  // --- EFFECTS ---
  useEffect(() => {
    if (token) { fetchRepos(); fetchRequestCount(); }
  }, [token, user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  useEffect(() => {
    let interval: any;
    if (activeChat) interval = setInterval(() => fetchChatHistory(activeChat.user_id), 3000);
    return () => clearInterval(interval);
  }, [activeChat]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-300 font-sans flex flex-col selection:bg-blue-500/30">
      
      {/* 🚀 CSS INJECTOR: DARK SCROLLBAR */}
      <style>{`
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: #020617; }
        ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: #334155; }
        * { scrollbar-width: thin; scrollbar-color: #1e293b #020617; }
      `}</style>

      {/* NAVBAR */}
      <nav className="h-16 border-b border-white/5 bg-slate-950/50 backdrop-blur-xl flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <span className="text-blue-400 font-black italic text-sm">VH</span>
          </div>
          <div className="flex flex-col">
  <span className="text-white font-black tracking-[0.3em] uppercase text-[10px] leading-none">
    Vision<span className="text-blue-500">Hub</span>
  </span>
  <span className="text-[7px] text-slate-500 font-mono tracking-[0.2em] mt-1">
    MAINFRAME_v2.0.6
  </span>
</div>
        </div>
        <div className="flex items-center gap-6">
           <button onClick={() => { setIsSocialOpen(true); setSocialTab('search'); }} className="relative group p-2 hover:bg-white/5 rounded-full transition-all">
             <Users size={20} className="text-slate-500 group-hover:text-blue-400 transition-colors" />
             {requestCount > 0 && <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-black w-4 h-4 flex items-center justify-center rounded-full border-2 border-[#020617] animate-pulse">{requestCount}</span>}
           </button>
           <button onClick={onLogout} className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-red-400 transition-colors uppercase tracking-widest">
             <LogOut size={14} /> Logout
           </button>
        </div>
      </nav>

      <div className="flex flex-1 overflow-hidden max-w-7xl w-full mx-auto">
        {/* SIDEBAR */}
        <aside className="w-80 p-8 border-r border-white/5 flex flex-col h-[calc(100vh-64px)] overflow-y-auto hidden md:block custom-scrollbar">
          
          <div onClick={() => navigate('/profile')} className="relative mb-6 group cursor-pointer w-full aspect-square">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full blur opacity-20 group-hover:opacity-60 transition duration-500"></div>
            <img 
              src={profile_picture || classicPlaceholder} 
              className="relative w-full h-full rounded-full border-2 border-white/5 bg-slate-900 group-hover:border-blue-500/50 transition-all object-cover" 
              alt="Avatar" 
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-all">
               <Camera size={24} className="text-white mb-1" />
               <span className="text-[9px] font-black text-white uppercase tracking-tighter text-center">Edit Profile</span>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-white tracking-tight">{displayName}</h2>
          <p className="text-slate-500 text-sm font-mono mb-4 italic">{userEmail}</p>
          <div className="bg-slate-900/50 p-4 rounded-2xl border border-white/5">
            <p className="text-xs text-slate-400 leading-relaxed font-light">{userBio || "No bio initialized."}</p>
          </div>
          <div className="mt-8 space-y-3 pt-8 border-t border-white/5 text-sm">
            {/* ✨ FIX 4: Total Repos Stats in Sidebar */}
          <div className="mt-8 pt-8 border-t border-white/5">
            <div className="flex gap-4 mb-6">
                <div className="flex flex-col"><span className="text-2xl font-black text-white">{repos.filter(r => r.owner_id === currentUserId).length}</span><span className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">My Repos</span></div>
                <div className="flex flex-col"><span className="text-2xl font-black text-blue-400">{repos.filter(r => r.owner_id !== currentUserId).length}</span><span className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Shared Access</span></div>
            </div>
            <div className="flex items-center gap-3 text-slate-400 text-sm"><MapPin size={16} /> Lahore, Pakistan</div>
          </div>
          </div>
        </aside>

        {/* MAIN REPO GRID */}
        <main className="flex-1 p-8 overflow-y-auto h-[calc(100vh-64px)] custom-scrollbar">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold text-white tracking-tight">Mainframe Projects</h1>
            <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all shadow-lg shadow-blue-900/20">
              <Plus size={16} /> New Repo
            </button>
          </div>

          {/* SEARCH RADAR */}
          <div className="flex flex-col md:flex-row gap-4 mb-10">
            <div className="relative flex-1 group">
              <Search className="absolute left-4 top-3 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={16} />
              <input type="text" placeholder="Filter my repositories..." value={localSearch} onChange={(e) => setLocalSearch(e.target.value)} autoComplete="off" className="w-full bg-slate-900 border border-white/5 rounded-2xl py-2.5 pl-12 pr-4 text-xs text-white focus:outline-none focus:border-blue-500/50 transition-all font-mono appearance-none" />
            </div>
            <div className="relative flex-1 group">
              <Globe className="absolute left-4 top-3 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={16} />
              <input type="text" placeholder="Search global mainframe..." value={globalSearch} onChange={(e) => handleGlobalSearch(e.target.value)} autoComplete="off" className="w-full bg-slate-900 border border-white/5 rounded-2xl py-2.5 pl-12 pr-4 text-xs text-white focus:outline-none focus:border-blue-500/50 transition-all font-mono appearance-none" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {repos
              .filter(repo => repo.name.toLowerCase().includes(localSearch.toLowerCase()))
              .map((repo) => (
              <div 
                key={repo.repo_id} 
                onClick={() => navigate(`/repo/${repo.repo_id}`)}
                className="bg-slate-900/40 border border-white/5 rounded-3xl p-6 hover:border-blue-500/30 transition-all group cursor-pointer"
              >
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-bold text-blue-400 flex items-center gap-2 group-hover:text-blue-300 transition-colors">
                    <GitBranch size={16} />
                    {repo.name}
                  </h3>
                  
                  {/* ✨ THE MISSING FORK BUTTON & VISIBILITY BADGE */}
                  <div className="flex items-center gap-2">
                    {repo.owner_id !== currentUserId && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleFork(repo.repo_id); }}
                        className="p-1.5 bg-blue-600/20 text-blue-400 rounded hover:bg-blue-600 hover:text-white transition-all"
                        title="Fork to My Mainframe"
                      >
                        <GitBranch size={14} />
                      </button>
                    )}
                    <span className="text-[9px] font-mono border border-white/5 px-2 py-0.5 rounded uppercase text-slate-500">
                      {repo.visibility}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 mb-4">
                  <Users size={12} className="text-slate-500" />
                  <div className="text-[10px] text-slate-400 font-mono tracking-tighter uppercase">
                    OWNER: <span className="text-blue-500/80">{repo.owner_name}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-white/5 pt-4">
                  <div className="text-[10px] text-slate-500 uppercase font-mono tracking-tighter">
                    INIT_DATE: {new Date(repo.created_at).toLocaleDateString()}
                  </div>
                  <ChevronRight size={14} className="text-slate-700 group-hover:text-blue-500 transition-all" />
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>

      {/* --- SOCIAL MODAL (SCAN, HANDSHAKES, CIRCLE) --- */}
      {isSocialOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={() => setIsSocialOpen(false)}></div>
          <div className="relative bg-slate-900 border border-white/10 w-full max-w-xl rounded-[2.5rem] overflow-hidden shadow-2xl animate-in zoom-in duration-200">
            <div className="flex border-b border-white/5 bg-slate-950/30">
              <button onClick={() => setSocialTab('search')} className={`flex-1 py-4 text-[10px] font-black tracking-widest uppercase transition-all ${socialTab === 'search' ? 'text-blue-400 bg-blue-400/5' : 'text-slate-500'}`}>Scan Network</button>
              <button onClick={() => { setSocialTab('requests'); fetchPendingRequests(); }} className={`flex-1 py-4 text-[10px] font-black tracking-widest uppercase transition-all ${socialTab === 'requests' ? 'text-blue-400 bg-blue-400/5' : 'text-slate-500'}`}>Handshakes</button>
              <button onClick={() => { setSocialTab('friends'); fetchFriends(); }} className={`flex-1 py-4 text-[10px] font-black tracking-widest uppercase transition-all ${socialTab === 'friends' ? 'text-blue-400 bg-blue-400/5' : 'text-slate-500'}`}>My Circle</button>
            </div>
            <div className="max-h-[400px] overflow-y-auto p-6 bg-slate-900/50 custom-scrollbar">
              {socialTab === 'search' && (
                <div className="space-y-6">
                  <input type="text" placeholder="Search usernames..." className="w-full bg-slate-950 border border-white/10 rounded-2xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500/50" value={socialSearch} onChange={(e) => handleUserSearch(e.target.value)} />
                  {searchResults.map(u => (
                    <div key={u.user_id} className="flex items-center justify-between p-4 bg-slate-950/40 rounded-2xl border border-white/5">
                      <div className="flex items-center gap-3"><img src={u.profile_picture || classicPlaceholder} className="w-10 h-10 rounded-full" alt="User" /><span className="text-white font-bold">{u.username}</span></div>
                      <button 
  onClick={() => !u.requestSent && handleSendRequest(u.user_id)} 
  disabled={u.requestSent}
  className={`text-[10px] font-bold px-4 py-2 rounded-xl transition-all ${u.requestSent ? 'bg-green-500/20 text-green-400 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-500'}`}
>
  {u.requestSent ? 'SENT' : 'ADD'}
</button>
                    </div>
                  ))}
                </div>
              )}
              {socialTab === 'requests' && (
                <div className="space-y-4">
                  {pendingRequests.map(req => (
                    <div key={req.request_id} className="flex items-center justify-between p-4 bg-slate-950/40 rounded-2xl border border-white/5">
                      <div className="flex items-center gap-3"><img src={req.profile_picture || classicPlaceholder} className="w-10 h-10 rounded-full" alt="User" /><span className="text-white font-bold">{req.username}</span></div>
                      <div className="flex gap-2">
                        <button onClick={() => handleResponse(req.request_id, 'accepted')} className="p-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500 transition-all"><Check size={16}/></button>
                        <button onClick={() => handleResponse(req.request_id, 'rejected')} className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500 transition-all"><UserX size={16}/></button>
                      </div>
                    </div>
                  ))}
                  {pendingRequests.length === 0 && <p className="text-center text-slate-600 py-10 font-mono text-xs uppercase tracking-widest opacity-40">No Signals Detected</p>}
                </div>
              )}
              {socialTab === 'friends' && (
  <div className="space-y-4">
    {friendsList.map(friend => (
      <div key={friend.user_id} className="flex items-center justify-between p-4 bg-slate-950/40 rounded-2xl border border-white/5 hover:border-blue-500/30 transition-all group">
        <div className="flex items-center gap-3">
          <img src={friend.profile_picture || classicPlaceholder} className="w-10 h-10 rounded-full" alt="Friend" />
          <div>
            <h4 className="text-white font-bold text-sm">{friend.username}</h4>
            <div className="flex items-center gap-1"><div className="w-1 h-1 bg-green-500 rounded-full animate-pulse"></div><span className="text-[9px] text-slate-500 uppercase">Sync Active</span></div>
          </div>
        </div>
        <div className="flex gap-2">
          {/* Message Button */}
          <button onClick={() => { setActiveChat(friend); fetchChatHistory(friend.user_id); setIsSocialOpen(false); }} className="p-2 bg-blue-500/10 text-blue-400 rounded-xl hover:bg-blue-600 hover:text-white transition-all"><MessageSquare size={16} /></button>
          {/* ✨ NEW: Remove Friend Button */}
          <button onClick={() => handleRemoveFriend(friend.user_id)} className="p-2 bg-red-500/10 text-red-400 rounded-xl hover:bg-red-600 hover:text-white transition-all"><UserX size={16} /></button>
        </div>
      </div>
    ))}
    {friendsList.length === 0 && <p className="text-center text-slate-600 py-10 font-mono text-xs uppercase tracking-widest opacity-40">Circle Empty</p>}
  </div>
)}
            </div>
          </div>
        </div>
      )}

      {/* --- CHAT OVERLAY --- */}
      {activeChat && (
        <div className="fixed bottom-6 right-6 w-80 h-[450px] bg-slate-900 border border-blue-500/30 rounded-3xl shadow-2xl flex flex-col z-[120] animate-in slide-in-from-bottom-5 duration-300">
          <div className="p-4 bg-slate-950 border-b border-white/5 flex justify-between items-center">
            <div className="flex items-center gap-2"><div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div><span className="text-white font-bold text-[10px] uppercase tracking-widest">{activeChat.username}</span></div>
            <button onClick={() => setActiveChat(null)} className="text-slate-500 hover:text-white transition-colors"><X size={16}/></button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-900/50 custom-scrollbar">
            {chatMessages.map((m, i) => {
              const isMe = m.sender_id === currentUserId;
              return (
                <div key={i} className={`flex w-full ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`relative max-w-[85%] px-4 py-2 rounded-2xl text-[11px] shadow-lg transition-all ${isMe ? 'bg-blue-600 text-white rounded-tr-none ml-8' : 'bg-slate-800 text-slate-300 rounded-tl-none mr-8 border border-white/5'}`}>
                    <p className="leading-relaxed">{m.content}</p>
                    <div className={`text-[8px] mt-1 opacity-50 font-mono ${isMe ? 'text-right' : 'text-left'}`}>
                      {new Date(m.sent_at).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true })}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>
          <div className="p-4 bg-slate-950 border-t border-white/5 flex gap-2">
            <input type="text" placeholder="Type..." className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} />
            <button onClick={handleSendMessage} className="bg-blue-600 p-2.5 rounded-xl text-white hover:bg-blue-500 transition-all"><Send size={16} /></button>
          </div>
        </div>
      )}

      {/* REPO MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="relative bg-slate-900 border border-blue-500/30 w-full max-w-md rounded-[2.5rem] p-10 shadow-2xl animate-in zoom-in duration-300">
            <h2 className="text-xl font-bold text-white mb-6 uppercase tracking-widest">New Repository</h2>
            <div className="space-y-6">
              <input type="text" placeholder="Project Name" className="w-full bg-slate-950 border border-white/5 rounded-2xl py-3.5 px-4 text-white text-sm focus:outline-none focus:border-blue-500/50" value={newRepoName} onChange={(e) => setNewRepoName(e.target.value)} />
              <div className="flex gap-2">
                {['Public', 'Private'].map(v => (
                  <button key={v} onClick={() => setRepoVisibility(v)} className={`flex-1 py-2 rounded-xl text-[10px] font-bold border transition-all ${repoVisibility === v ? 'bg-blue-600 border-blue-400 text-white' : 'bg-slate-950 border-white/5 text-slate-500'}`}>{v.toUpperCase()}</button>
                ))}
              </div>
              <button className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl active:scale-95 transition-all shadow-lg shadow-blue-900/30 uppercase tracking-widest text-[10px]" onClick={handleCreateRepo}>Create Mainframe</button>
            </div>
          </div>
        </div>
      )}
      {/* ✨ In-App Confirmation Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 backdrop-blur-md">
          <div className="absolute inset-0 bg-slate-950/80" onClick={() => setConfirmDialog(null)}></div>
          <div className="relative bg-slate-900 border border-white/10 w-full max-w-sm rounded-[2rem] p-8 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-red-500 mb-2 uppercase tracking-widest">{confirmDialog.title}</h3>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">{confirmDialog.msg}</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDialog(null)} className="flex-1 py-3 text-[10px] uppercase font-bold text-slate-500 hover:text-white transition-all bg-slate-950 rounded-xl border border-white/5">Cancel</button>
              <button onClick={() => { confirmDialog.action(); setConfirmDialog(null); }} className="flex-1 py-3 text-[10px] uppercase font-bold bg-red-600 text-white rounded-xl hover:bg-red-500 transition-all">Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;