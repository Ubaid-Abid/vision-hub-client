import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  ArrowLeft, Folder, FileText, Search, Plus, X, GitCommit, Trash2, RefreshCcw,
  ChevronRight, Globe, GitPullRequest, Users, UserPlus, ShieldAlert, Trophy, UserX, AlertTriangle, GitBranch, CheckCircle2, AlertCircle
} from 'lucide-react';

const RepoDetail: React.FC<{user: any, token: string | null}> = ({ user, token }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [data, setData] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [currentFolder, setCurrentFolder] = useState<any>(null); 
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [reviewingPR, setReviewingPR] = useState<any>(null);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  const [isUpstreamModalOpen, setIsUpstreamModalOpen] = useState(false);
  const [trashItems, setTrashItems] = useState<any[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', content: '', type: 'file' });
  const [fileSearch, setFileSearch] = useState('');

  // ✨ NEW: In-App Notification & Confirmation System
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{title: string, msg: string, action: () => void, isDanger?: boolean, requireInput?: string} | null>(null);
  const [confirmInput, setConfirmInput] = useState('');

  const showToast = (msg: string, type: 'success'|'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    try {
      const res = await axios.get(`https://vision-hub-api.onrender.com/api/repos/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      setData(res.data);
      try { const fRes = await axios.get('https://vision-hub-api.onrender.com/api/friends', { headers: { Authorization: `Bearer ${token}` } }); setFriends(fRes.data); } catch (e) {}
      try { const lRes = await axios.get(`https://vision-hub-api.onrender.com/api/repos/${id}/leaderboard`, { headers: { Authorization: `Bearer ${token}` } }); setLeaderboard(lRes.data); } catch (e) {}
    } catch (err) { navigate('/dashboard'); }
  };

  const loadTrash = async () => {
    try {
      const res = await axios.get(`https://vision-hub-api.onrender.com/api/repos/${id}/trash`, { headers: { Authorization: `Bearer ${token}` } });
      setTrashItems(res.data);
      setIsTrashOpen(true);
    } catch (err) { showToast("Trash restricted.", "error"); }
  };

  useEffect(() => { loadData(); }, [id]);

  const handleFileOpen = async (file: any) => {
    try {
      const res = await axios.get(`https://vision-hub-api.onrender.com/api/files/${file.id}`, { headers: { Authorization: `Bearer ${token}` } });
      setSelectedFile(res.data);
    } catch (err) { showToast("Payload corrupted.", "error"); }
  };

  const handleCommit = async () => {
  if (!form.name) return showToast("System identifier required.", "error");
  try {
    await axios.post(`https://vision-hub-api.onrender.com/api/repos/${id}/commit`, { 
      ...form, parent_id: currentFolder?.id || null 
    }, { headers: { Authorization: `Bearer ${token}` } });
    
    setIsModalOpen(false);
    setForm({ name: '', content: '', type: 'file' });
    showToast("Commit executed.", "success");
    
    // 🛡️ THE FIX: Add 'await' so React waits for the freshest data before re-rendering
    await loadData(); 
  } catch (err: any) { showToast(err.response?.data?.error || "Commit failed.", "error"); }
};

  const handleInvite = async (friendId: number) => {
    try {
      await axios.post(`https://vision-hub-api.onrender.com/api/repos/${id}/contributors`, { friend_id: friendId }, { headers: { Authorization: `Bearer ${token}` } });
      setIsInviteOpen(false);
      showToast("Contributor added.", "success");
      loadData();
    } catch (err) { showToast("Invite sequence failed.", "error"); }
  };

  const handleRemoveContributor = (cId: number) => {
    setConfirmDialog({
      title: "Revoke Access",
      msg: "Are you sure you want to remove this contributor from the mainframe?",
      isDanger: true,
      action: async () => {
        try {
          await axios.delete(`https://vision-hub-api.onrender.com/api/repos/${id}/contributors/${cId}`, { headers: { Authorization: `Bearer ${token}` } });
          showToast("Access revoked.", "success");
          loadData();
        } catch (err) { showToast("Revocation failed.", "error"); }
      }
    });
  };

  const handleSoftDelete = (item: any) => {
    setConfirmDialog({
      title: "Move to Trash",
      msg: `Are you sure you want to delete "${item.name}"?`,
      isDanger: true,
      action: async () => {
        const type = item.type === 'folder' ? 'folders' : 'files';
        try {
          await axios.delete(`https://vision-hub-api.onrender.com/api/repos/${id}/${type}/${item.id}`, { headers: { Authorization: `Bearer ${token}` } });
          showToast("Moved to Recycle Bin.", "success");
          loadData();
        } catch (err) { showToast("Action failed.", "error"); }
      }
    });
  };

  const handlePermanentDeleteRepo = () => {
    setConfirmDialog({
      title: "Nuclear Option",
      msg: "This action will permanently purge the repository, all files, and history. This cannot be undone.",
      isDanger: true,
      requireInput: data.repo.name,
      action: async () => {
        try {
          await axios.delete(`https://vision-hub-api.onrender.com/api/repos/${id}`, { headers: { Authorization: `Bearer ${token}` } });
          navigate('/dashboard');
        } catch (err: any) { showToast("Purge failed.", "error"); }
      }
    });
  };

  const handleRestore = async (trashId: number) => {
    try {
      await axios.post(`https://vision-hub-api.onrender.com/api/repos/${id}/restore/${trashId}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      showToast("Node restored.", "success");
      loadTrash();
      loadData();
    } catch (err) { showToast("Restoration failed.", "error"); }
  };

  const handleFork = () => {
    setConfirmDialog({
      title: "Fork Repository",
      msg: "Copy this repository into your personal mainframe?",
      action: async () => {
        try {
          const res = await axios.post(`https://vision-hub-api.onrender.com/api/repos/${id}/fork`, {}, { headers: { Authorization: `Bearer ${token}` } });
          navigate(`/repo/${res.data.newRepoId}`);
        } catch (err) { showToast("Fork sequence failed.", "error"); }
      }
    });
  };

  // ✨ FIX 3: GitHub-Style Visibility Toggle
  const handleToggleVisibility = async () => {
    const newVis = data.repo.visibility === 'public' ? 'private' : 'public';
    setConfirmDialog({
      title: `Make ${newVis.toUpperCase()}`,
      msg: `Are you sure you want to change this repository to ${newVis}?`,
      action: async () => {
        try {
          await axios.put(`https://vision-hub-api.onrender.com/api/repos/${id}/visibility`, { visibility: newVis }, { headers: { Authorization: `Bearer ${token}` } });
          showToast(`Visibility set to ${newVis}.`, "success");
          loadData();
        } catch (err) { showToast("Failed to change visibility.", "error"); }
      }
    });
  };

  const handleUpstreamPR = async () => {
    try {
      await axios.post(`https://vision-hub-api.onrender.com/api/repos/${id}/upstream-pr`, {
        title: `Contribution from ${user.username}`,
        description: `Proposing changes from the forked branch of ${data.repo.name}`,
      }, { headers: { Authorization: `Bearer ${token}` } });
      showToast("Proposal sent to original owner!", "success");
      setIsUpstreamModalOpen(false);
    } catch (err) { showToast("Upstream submission failed.", "error"); }
  };

  const handleMerge = async (prId: number) => {
    try {
      await axios.post(`https://vision-hub-api.onrender.com/api/repos/${id}/merge/${prId}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      showToast("Merged into production.", "success");
      setReviewingPR(null);
      loadData();
    } catch (err) { showToast("Merge execution failure.", "error"); }
  };

  const handleReject = (prId: number) => {
    setConfirmDialog({
      title: "Reject Proposal",
      msg: "Permanently close and reject this pull request?",
      isDanger: true,
      action: async () => {
        try {
          await axios.post(`https://vision-hub-api.onrender.com/api/repos/${id}/reject/${prId}`, {}, { headers: { Authorization: `Bearer ${token}` } });
          showToast("Proposal rejected.", "success");
          setReviewingPR(null);
          loadData();
        } catch (err) { showToast("Rejection failed.", "error"); }
      }
    });
  };

  if (!data) return <div className="h-screen bg-[#020617] flex items-center justify-center text-blue-500 font-bold animate-pulse font-mono tracking-widest uppercase">Syncing_Mainframe...</div>;

  const currentUserId = user?.user_id || user?.id;
  const isOwner = data.repo?.owner_id === currentUserId;
  const isContributor = data.contributors?.some((c: any) => c.user_id === currentUserId);
  
  // 🛡️ THE FIX: Correct SQL column name for checking forks
  const isFork = !!data.repo?.forked_from_repo_id;
  
  const visibleItems = (data.items || []).filter((i: any) => i.parent === (currentFolder?.id || null) && i.name.toLowerCase().includes(fileSearch.toLowerCase()));

  return (
    <div className="h-screen bg-[#020617] text-slate-300 flex flex-col overflow-hidden font-sans selection:bg-blue-500/30 relative">
      
      {/* ✨ TOAST NOTIFICATION */}
      {toast && (
        <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[1000] flex items-center gap-3 px-6 py-4 rounded-2xl border shadow-2xl animate-in slide-in-from-top-5 fade-in duration-300 ${toast.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span className="text-[10px] font-black uppercase tracking-widest">{toast.msg}</span>
        </div>
      )}

      {/* ✨ CONFIRMATION DIALOG */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 backdrop-blur-md">
          <div className="absolute inset-0 bg-slate-950/80" onClick={() => setConfirmDialog(null)}></div>
          <div className="relative bg-slate-900 border border-white/10 w-full max-w-sm rounded-[2rem] p-8 shadow-2xl animate-in zoom-in-95">
            <h3 className={`text-lg font-bold mb-2 uppercase tracking-widest ${confirmDialog.isDanger ? 'text-red-500' : 'text-blue-500'}`}>{confirmDialog.title}</h3>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">{confirmDialog.msg}</p>
            
            {confirmDialog.requireInput && (
              <input type="text" placeholder={`Type "${confirmDialog.requireInput}" to confirm`} className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-red-500/50 outline-none text-xs font-mono mb-4 transition-all" onChange={(e) => setConfirmInput(e.target.value)} />
            )}

            <div className="flex gap-3">
              <button onClick={() => { setConfirmDialog(null); setConfirmInput(''); }} className="flex-1 py-3 text-[10px] uppercase font-bold text-slate-500 hover:text-white transition-all bg-slate-950 rounded-xl border border-white/5">Cancel</button>
              <button disabled={confirmDialog.requireInput ? confirmInput !== confirmDialog.requireInput : false} onClick={() => { confirmDialog.action(); setConfirmDialog(null); setConfirmInput(''); }} className={`flex-1 py-3 text-[10px] uppercase font-bold rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed ${confirmDialog.isDanger ? 'bg-red-600 text-white hover:bg-red-500' : 'bg-blue-600 text-white hover:bg-blue-500'}`}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      {/* NAVBAR */}
      <nav className="h-16 border-b border-white/5 bg-slate-950/50 flex items-center px-6 justify-between shrink-0 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-white/5 rounded-lg text-slate-500 transition-all"><ArrowLeft size={18}/></button>
          <div className="flex items-center text-sm font-mono">
            <span className="text-blue-500">{data.repo.owner_name}</span><span className="mx-2 text-slate-700">/</span><span className="text-white font-bold">{data.repo.name}</span>
            {currentFolder && <><ChevronRight size={14} className="mx-2 text-slate-700" /><span className="text-blue-400 font-bold">{currentFolder.name}</span></>}
            {isFork && <span className="ml-3 text-[9px] bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-full font-black border border-amber-500/20">FORKED</span>}
<button 
  onClick={() => isOwner && handleToggleVisibility()} 
  className={`ml-3 text-[9px] font-mono border px-2 py-0.5 rounded-full font-black uppercase transition-all ${isOwner ? 'hover:scale-105 cursor-pointer' : 'cursor-default'} ${data.repo?.visibility === 'public' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}
>
  {data.repo?.visibility}
</button>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {!isOwner && (
            <button onClick={handleFork} className="flex items-center gap-2 text-[10px] font-black uppercase bg-blue-600/20 text-blue-400 px-3 py-1.5 rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-lg shadow-blue-900/20">
              <GitBranch size={14}/> Fork Repo
            </button>
          )}
          {isOwner && (
            <button onClick={loadTrash} className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500 hover:text-red-400 transition-all">
              <Trash2 size={16}/> Recycle Bin
            </button>
          )}
        </div>
      </nav>

      <div className="flex flex-1 overflow-hidden">
        
        <aside className="w-72 border-r border-white/5 p-4 bg-slate-950/10 overflow-y-auto custom-scrollbar select-none">
          <div className="mb-8 p-3 flex items-center gap-3 bg-white/5 rounded-2xl border border-white/5">
            <img src={data.repo.owner_pfp || 'https://www.gravatar.com/avatar/0?d=mp&f=y'} className="w-10 h-10 rounded-full border-2 border-blue-500/20" alt="pfp" />
            <div><p className="text-white font-bold text-xs uppercase">Main_Root</p><p className="text-[10px] text-slate-500 font-mono">{data.repo.owner_name}</p></div>
          </div>
          <div className="space-y-1">
            <div onClick={() => {setCurrentFolder(null); setSelectedFile(null);}} className={`flex items-center gap-2 text-xs py-2 px-3 rounded-lg cursor-pointer transition-all ${currentFolder === null ? 'bg-blue-600/10 text-blue-400 font-bold' : 'text-slate-400 hover:bg-white/5'}`}><Globe size={14} /> Root Directory</div>
            {(data.items || []).filter((i:any) => i.parent === null).map((item: any) => (
              <div key={item.id} onClick={() => item.type === 'folder' ? (setCurrentFolder(item), setSelectedFile(null)) : handleFileOpen(item)} className="flex items-center gap-2 text-xs py-2 px-3 rounded-lg cursor-pointer hover:bg-white/5 text-slate-400">
                {item.type === 'folder' ? <Folder size={14} className="text-blue-500" /> : <FileText size={14} />}<span>{item.name}</span>
              </div>
            ))}
          </div>
        </aside>

        <main className="flex-1 p-8 overflow-y-auto custom-scrollbar relative">
          {selectedFile ? (
            <div className="h-full flex flex-col bg-slate-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95">
              <div className="p-4 bg-slate-950/50 border-b border-white/5 flex justify-between items-center">
                <span className="text-xs font-mono text-blue-400 uppercase tracking-widest">{selectedFile.name}</span>
                <button onClick={() => setSelectedFile(null)} className="p-1 hover:bg-white/10 rounded"><X size={18}/></button>
              </div>
              <pre className="p-8 text-sm font-mono text-slate-300 overflow-auto whitespace-pre h-full leading-relaxed">{selectedFile.content || "// Initialized. No payload data."}</pre>
            </div>
          ) : (
            <>
              <div className="flex justify-between items-center mb-8">
                <div className="relative w-80"><Search className="absolute left-3 top-2.5 text-slate-600" size={14} /><input type="text" placeholder="Search directory..." value={fileSearch} onChange={(e) => setFileSearch(e.target.value)} className="w-full bg-slate-900 border border-white/5 rounded-xl py-2 pl-10 text-xs text-white outline-none focus:border-blue-500/50 transition-all font-mono" /></div>
                <div className="flex gap-3">
                  {(isOwner || isContributor) && (
                    <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-blue-900/30 transition-all active:scale-95">
                      <Plus size={16} /> {isFork ? 'Commit to Fork' : (isOwner ? 'New Item' : 'Propose PR')}
                    </button>
                  )}
                  {isFork && isOwner && data.canUpstream && (
                    <button onClick={() => setIsUpstreamModalOpen(true)} className="bg-amber-500 hover:bg-amber-400 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-amber-900/30 transition-all active:scale-95">
                      <GitPullRequest size={16} /> Propose Upstream
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleItems.map((item: any) => (
                  <div key={item.id} className="bg-slate-900/40 border border-white/5 p-6 rounded-3xl hover:border-blue-500/30 transition-all cursor-pointer group relative shadow-inner">
                    <div className="flex items-center gap-4" onClick={() => item.type === 'folder' ? (setCurrentFolder(item), setSelectedFile(null)) : handleFileOpen(item)}>
                      {item.type === 'folder' ? <Folder className="text-blue-500" size={32}/> : <FileText className="text-slate-500 group-hover:text-white" size={32}/>}
                      <div><p className="text-sm font-bold text-white group-hover:text-blue-400">{item.name}</p><p className="text-[10px] text-slate-600 font-mono uppercase">{item.type}</p></div>
                    </div>
                    {isOwner && <button onClick={(e) => { e.stopPropagation(); handleSoftDelete(item); }} className="absolute top-4 right-4 p-2 text-slate-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><Trash2 size={16}/></button>}
                  </div>
                ))}
              </div>
            </>
          )}
        </main>

        <aside className="w-80 border-l border-white/5 p-6 space-y-10 overflow-y-auto bg-slate-950/20 custom-scrollbar">
          <div>
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-white/5 pb-2"><Trophy size={14}/> Top Contributors</h4>
            {leaderboard.map((lb: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-900 border border-white/5 rounded-xl mb-2">
                <div className="flex items-center gap-3"><span className={`text-[10px] font-black ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-slate-300' : 'text-slate-600'}`}>#{idx + 1}</span><span className="text-xs font-bold text-white">{lb.username}</span></div>
                <span className="bg-blue-600/20 text-blue-400 px-2 py-1 rounded text-[9px] font-mono font-bold">{lb.commits}</span>
              </div>
            ))}
          </div>

          <div>
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-white/5 pb-2"><GitPullRequest size={14}/> Pull Requests</h4>
            {data.pullRequests?.map((pr: any) => (
              <div key={pr.pr_id} onClick={() => isOwner && setReviewingPR(pr)} className="bg-slate-900 border border-yellow-500/20 p-4 rounded-2xl mb-3 hover:bg-slate-800 cursor-pointer transition-all">
                <p className="text-xs font-bold text-white mb-1">{pr.title}</p>
                <p className="text-[9px] text-yellow-500 uppercase font-black tracking-tighter">From: {pr.requester_name}</p>
              </div>
            ))}
          </div>

          <div>
            <div className="flex justify-between items-center mb-4 border-b border-white/5 pb-2"><h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><Users size={14}/> Contributors</h4>{isOwner && <button onClick={() => setIsInviteOpen(true)} className="text-blue-500 hover:text-white transition-colors"><UserPlus size={14}/></button>}</div>
            {data.contributors?.map((c: any) => (
              <div key={c.user_id} className="flex items-center justify-between group mb-4">
                <div className="flex items-center gap-3"><img src={c.profile_picture || 'https://www.gravatar.com/avatar/0?d=mp&f=y'} className="w-8 h-8 rounded-full border border-blue-500/20" alt="avatar"/><p className="text-xs font-bold text-white">{c.username}</p></div>
                {isOwner && <button onClick={() => handleRemoveContributor(c.user_id)} className="text-slate-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><UserX size={14} /></button>}
              </div>
            ))}
          </div>

          {isOwner && (
            <div className="mt-12 pt-6 border-t border-red-500/20">
              <h4 className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-4 flex items-center gap-2"><AlertTriangle size={12}/> Danger_Zone</h4>
              <button onClick={handlePermanentDeleteRepo} className="w-full py-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white border border-red-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Delete Repository</button>
            </div>
          )}
        </aside>
      </div>

      {/* --- OTHER MODALS (Upstream, Review, Trash, Commit, Invite) --- */}
      {isUpstreamModalOpen && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 backdrop-blur-md">
          <div className="absolute inset-0 bg-slate-950/80" onClick={() => setIsUpstreamModalOpen(false)}></div>
          <div className="relative bg-slate-900 border border-amber-500/30 w-full max-w-md rounded-[2.5rem] p-10 shadow-2xl animate-in zoom-in-95">
            <h2 className="text-xl font-bold text-white mb-6 uppercase tracking-widest flex items-center gap-2"><GitPullRequest className="text-amber-500" size={20}/> Upstream_Audit</h2>
            <p className="text-xs text-slate-400 mb-6 font-mono uppercase tracking-tighter italic">Proposing changes to the original source mainframe.</p>
            <button onClick={handleUpstreamPR} className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-4 rounded-xl uppercase tracking-widest text-[10px] shadow-lg shadow-amber-900/30 transition-all active:scale-95">Send to Original Owner</button>
          </div>
        </div>
      )}

      {reviewingPR && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 backdrop-blur-xl">
          <div className="absolute inset-0 bg-slate-950/90" onClick={() => setReviewingPR(null)}></div>
          <div className="relative bg-slate-900 border border-white/10 w-full max-w-5xl h-[80vh] rounded-[3rem] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-white/5 bg-slate-950/50 flex justify-between items-center">
              <div><h2 className="text-white font-bold text-lg flex items-center gap-2"><ShieldAlert className="text-yellow-500" size={20}/> Audit Proposal: {reviewingPR.title}</h2><p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Proposed by {reviewingPR.requester_name}</p></div>
              <button onClick={() => setReviewingPR(null)} className="p-2 hover:bg-white/5 rounded-full text-slate-500 transition-colors"><X size={20}/></button>
            </div>
            <div className="flex-1 overflow-auto p-8 bg-[#010409] font-mono text-sm custom-scrollbar"><pre className="text-blue-100 whitespace-pre-wrap break-all leading-relaxed">{reviewingPR.description}</pre></div>
            <div className="p-6 border-t border-white/5 bg-slate-950/50 flex gap-4">
              <button onClick={() => handleReject(reviewingPR.pr_id)} className="flex-1 py-4 text-slate-500 font-bold uppercase text-xs hover:text-white transition-all bg-slate-950 rounded-xl border border-white/5">Decline</button>
              <button onClick={() => handleMerge(reviewingPR.pr_id)} className="flex-[2] py-4 bg-green-600 text-white rounded-2xl font-bold uppercase text-xs hover:bg-green-500 transition-all shadow-lg shadow-green-900/20">Approve & Merge</button>
            </div>
          </div>
        </div>
      )}

      {isTrashOpen && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center p-6 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-slate-950/90" onClick={() => setIsTrashOpen(false)}></div>
          <div className="relative bg-slate-900 border border-white/10 w-full max-w-2xl rounded-[3rem] p-10 shadow-2xl">
            <div className="flex justify-between items-center mb-8"><h2 className="text-xl font-bold text-white flex items-center gap-3 uppercase tracking-widest"><Trash2 className="text-red-500"/> Recycle Bin</h2><button onClick={() => setIsTrashOpen(false)} className="p-2 hover:bg-white/5 rounded-full"><X size={20}/></button></div>
            <div className="space-y-4 max-h-[50vh] overflow-y-auto custom-scrollbar pr-2">
              {trashItems.map((t: any) => (
                <div key={t.trash_id} className="bg-slate-950/50 border border-white/5 p-4 rounded-2xl flex items-center justify-between group">
                  <div className="flex items-center gap-4">{t.item_type === 'folder' ? <Folder size={20} className="text-blue-500"/> : <FileText size={20} className="text-slate-500"/>}<div><p className="text-sm font-bold text-white">{t.name}</p><p className="text-[10px] text-slate-600 uppercase font-mono tracking-tighter">Deleted on {new Date(t.deleted_at).toLocaleDateString()}</p></div></div>
                  <button onClick={() => handleRestore(t.trash_id)} className="flex items-center gap-2 bg-blue-600/10 text-blue-400 px-4 py-2 rounded-xl text-[10px] font-bold uppercase hover:bg-blue-600 hover:text-white transition-all"><RefreshCcw size={14}/> Restore</button>
                </div>
              ))}
              {trashItems.length === 0 && <p className="text-center text-slate-600 py-10 font-mono text-xs uppercase tracking-widest opacity-40">Trash is empty</p>}
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="absolute inset-0 bg-slate-950/80" onClick={() => setIsModalOpen(false)}></div>
          <div className="relative bg-slate-900 border border-blue-500/20 w-full max-w-md rounded-[2.5rem] p-10 shadow-2xl animate-in zoom-in-95 duration-200">
             <h2 className="text-xl font-bold text-white mb-6 uppercase tracking-widest flex items-center gap-2"><GitCommit className="text-blue-500" size={20}/> {isFork ? 'Commit to Fork' : (isOwner ? 'Direct Commit' : 'Propose PR')}</h2>
             <div className="space-y-6">
                {!isOwner && <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-xl flex items-start gap-3"><ShieldAlert size={16} className="text-yellow-500 shrink-0 mt-0.5" /><p className="text-[10px] text-yellow-500 uppercase tracking-widest font-bold">Proposal Mode Active</p></div>}
                {currentFolder === null ? (
                  <div className="flex gap-2 p-1 bg-slate-950 rounded-xl border border-white/5">
                    <button onClick={() => setForm({...form, type: 'file'})} className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase transition-all ${form.type === 'file' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>File</button>
                    <button onClick={() => setForm({...form, type: 'folder'})} className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase transition-all ${form.type === 'folder' ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>Folder</button>
                  </div>
                ) : <div className="bg-blue-600/10 border border-blue-500/20 p-3 rounded-xl text-center text-[10px] font-mono text-blue-400 uppercase tracking-widest font-black">Targeting: {currentFolder.name}</div>}
                <input type="text" placeholder="Entry identifier..." className="w-full bg-slate-950 border border-white/5 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-all font-mono" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} />
                {form.type === 'file' && <textarea placeholder="Payload data..." className="w-full bg-slate-950 border border-white/5 rounded-xl p-4 text-sm text-white h-40 font-mono resize-none focus:outline-none focus:border-blue-500/50 custom-scrollbar" value={form.content} onChange={(e) => setForm({...form, content: e.target.value})} />}
                <button onClick={handleCommit} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl uppercase tracking-widest text-[10px] shadow-lg shadow-blue-900/30 transition-all active:scale-95">Execute</button>
             </div>
          </div>
        </div>
      )}

      {isInviteOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="absolute inset-0 bg-slate-950/80" onClick={() => setIsInviteOpen(false)}></div>
          <div className="relative bg-slate-900 border border-blue-500/20 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95">
            <h2 className="text-sm font-bold text-white mb-6 uppercase tracking-widest font-mono text-center">Grant_Access</h2>
            <div className="space-y-3 max-h-60 overflow-y-auto custom-scrollbar pr-2">
              {friends.length > 0 ? friends.map(f => (
                <div key={f.user_id} className="flex items-center justify-between p-3 bg-slate-950/50 rounded-xl border border-white/5 hover:border-blue-500/20 transition-all"><span className="text-xs text-white font-bold">{f.username}</span><button onClick={() => handleInvite(f.user_id)} className="bg-blue-600 text-[10px] font-black px-3 py-1.5 rounded-lg hover:bg-blue-500 transition-all active:scale-95 uppercase">Invite</button></div>
              )) : <p className="text-center text-slate-600 py-4 font-mono text-[10px] uppercase">No connections found</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RepoDetail;