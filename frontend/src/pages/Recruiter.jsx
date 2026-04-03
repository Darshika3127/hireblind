import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { UploadCloud, CheckCircle2, AlertTriangle, Eye, ShieldAlert, Award, FileText, X } from 'lucide-react';

export default function Recruiter() {
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [sideBySide, setSideBySide] = useState(null);
  const fileInputRef = useRef(null);

  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchJobs();
  }, []);

  useEffect(() => {
    if (selectedJob) fetchCandidates();
  }, [selectedJob]);

  const fetchJobs = async () => {
    try {
      const res = await axios.get('http://localhost:8000/jobs/', { headers });
      setJobs(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCandidates = async () => {
    try {
      const res = await axios.get(`http://localhost:8000/upload/candidates/${selectedJob}`, { headers });
      setCandidates(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!selectedJob) return alert('Select a job first');
    if (files.length === 0) return;

    setIsUploading(true);
    let completed = 0;
    setUploadProgress(0);

    for (const file of files) {
      const formData = new FormData();
      formData.append('file', file);
      try {
        await axios.post(`http://localhost:8000/upload/resume/${selectedJob}`, formData, { headers });
      } catch (err) {
        console.error("Upload error", err);
      }
      completed++;
      setUploadProgress(Math.round((completed / files.length) * 100));
    }

    setIsUploading(false);
    fetchCandidates();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const revealIdentity = async (id) => {
    if(!window.confirm('EU AI ACT WARNING: Revealing candidate identity introduces potential bias. This action will be permanently recorded in the audit log. Do you wish to proceed?')) return;
    
    try {
      const res = await axios.post(`http://localhost:8000/upload/candidates/${id}/reveal`, {}, { headers });
      setCandidates(candidates.map(c => c.id === id ? { ...c, revealed: true, real_name: res.data.real_name } : c));
    } catch (err) {
      console.error(err);
    }
  };

  const overrideRank = async (id) => {
    const reason = window.prompt("EU AI ACT REQUIREMENT: Please provide a detailed reason for overriding the AI-generated ranking.");
    if (!reason) return;

    try {
      const formData = new URLSearchParams();
      formData.append('reason', reason);
      
      await axios.post(`http://localhost:8000/upload/candidates/${id}/override`, formData, {
         headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' } 
      });
      alert('Override logged successfully for compliance.');
    } catch (err) {
      console.error(err);
    }
  };

  const endSession = async () => {
    if (!window.confirm("EU AI ACT REQUIREMENT: This will permanently purge all PII and Original Resumes for this session. Continue?")) return;
    try {
      await axios.post(`http://localhost:8000/upload/session/end/${selectedJob}`, {}, { headers });
      alert("Session ended. PII successfully purged from the database.");
      fetchCandidates();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
    {sideBySide && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
        <div className="bg-gray-900 border border-white/20 rounded-2xl w-full max-w-6xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
          <div className="flex items-center justify-between p-6 border-b border-white/10 bg-black/40">
             <div>
                <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                  <ShieldAlert className="w-5 h-5 text-primary" /> Judge's Privilege View
                </h2>
                <p className="text-sm text-gray-400 mt-1">Side-by-side comparison of original extraction vs PII-anonymised text.</p>
             </div>
             <button onClick={() => setSideBySide(null)} className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors">
               <X className="w-5 h-5" />
             </button>
          </div>
          <div className="flex-1 grid grid-cols-2 overflow-hidden">
            <div className="p-6 overflow-y-auto border-r border-white/10">
              <h3 className="text-[13px] font-black uppercase tracking-widest text-[#ff3b89] mb-4">Original Resume (Contains PII)</h3>
              <div className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed bg-black/50 p-6 rounded-xl border border-white/5">{sideBySide.original_text || "No original text available. PII may have been purged."}</div>
            </div>
            <div className="p-6 overflow-y-auto">
               <h3 className="text-[13px] font-black uppercase tracking-widest text-primary mb-4">Anonymised Resume (Algorithm View)</h3>
               <div className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed bg-black/50 p-6 rounded-xl border border-white/5">{sideBySide.anonymised_text}</div>
            </div>
          </div>
        </div>
      </div>
    )}
    
    <div className="space-y-10 pb-12 animate-in fade-in duration-500">
      <div className="glass-card flex flex-col md:flex-row items-center gap-6 p-8 relative overflow-visible">
        <div className="flex-1 w-full relative z-10">
          <label className="block text-sm font-semibold text-gray-300 mb-2 ml-1 tracking-wide">Active Screening Session</label>
          <select 
            value={selectedJob} 
            onChange={(e) => setSelectedJob(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white text-[15px] focus:outline-none focus:border-primary/50 focus:bg-white/10 focus:ring-4 focus:ring-primary/10 appearance-none transition-all shadow-inner shadow-black/20 cursor-pointer"
          >
            <option value="" className="bg-gray-900">-- Select a Job Requisition --</option>
            {jobs.map(j => <option key={j.id} value={j.id} className="bg-gray-900">{j.title}</option>)}
          </select>
        </div>
        {selectedJob && (
          <div className="flex-shrink-0">
             <button onClick={endSession} className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 px-6 py-4 rounded-xl font-bold transition-all flex items-center gap-2">
               <ShieldAlert className="w-5 h-5" /> End Session & Purge PII
             </button>
          </div>
        )}
      </div>

      {selectedJob && (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <div className="glass-card text-center border-dashed border-2 border-white/10 hover:border-primary/50 hover:bg-white/[0.06] transition-all duration-300 p-10 relative group h-full flex flex-col justify-center">
              <input 
                type="file" 
                multiple 
                accept=".pdf,.docx"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                onChange={handleUpload}
                disabled={isUploading}
                ref={fileInputRef}
              />
              <UploadCloud className="w-14 h-14 text-primary mx-auto mb-5 group-hover:scale-110 transition-transform duration-500 opacity-80 group-hover:opacity-100" />
              <h3 className="font-extrabold text-xl mb-2 text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 tracking-tight">Bulk Upload Resumes</h3>
              <p className="text-sm text-gray-400 font-medium mb-6">Click or drag PDF/DOCX here (Min. 5)</p>
              
              {isUploading && (
                <div className="w-full bg-white/5 rounded-full h-2 mb-3 overflow-hidden shadow-inner">
                  <div className="bg-gradient-to-r from-primary to-[#ff3b89] h-full rounded-full transition-all duration-300 relative overflow-hidden" style={{ width: `${uploadProgress}%` }}>
                    <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                  </div>
                </div>
              )}
              {isUploading && <p className="text-xs font-bold text-primary tracking-widest uppercase">{uploadProgress}% Processing...</p>}
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="glass-card p-8 h-full">
              <div className="flex justify-between items-end mb-8 border-b border-white/10 pb-5">
                <div>
                  <h3 className="text-2xl font-extrabold flex items-center gap-3 text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 tracking-tight">
                    <Award className="w-7 h-7 text-primary" /> Blind Shortlist
                  </h3>
                  <p className="text-[15px] font-medium text-gray-400 mt-2">Candidates ranked objectively without demographic bias.</p>
                </div>
              </div>

              <div className="space-y-5">
                {candidates.length === 0 ? (
                  <div className="text-center py-16 text-gray-500 font-medium bg-white/[0.01] rounded-2xl border border-white/5 border-dashed">
                    No candidates processed yet. <br/>Upload resumes to generate a shortlist.
                  </div>
                ) : (
                  candidates.map((candidate, idx) => {
                    const tags = JSON.parse(candidate.explainability_tags || '[]');
                    const isTopMatch = idx === 0;
                    
                    return (
                      <div key={candidate.id} className={`relative p-6 rounded-2xl border transition-all duration-300 ${isTopMatch ? 'border-primary/30 bg-primary/[0.03] shadow-[0_0_20px_rgba(118,56,235,0.05)] hover:bg-primary/[0.05]' : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.04]'}`}>
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <div className="flex items-center gap-4 mb-3">
                              <span className={`text-3xl font-black ${isTopMatch ? 'text-primary/70' : 'text-white/20'}`}>#{idx + 1}</span>
                              <h4 className="text-xl font-bold text-white tracking-wide">
                                {candidate.revealed ? candidate.real_name : candidate.anonymous_code}
                              </h4>
                              {candidate.revealed && <span className="text-[11px] font-bold tracking-wider bg-red-500/10 text-red-400 px-2.5 py-1 rounded-md outline outline-1 outline-red-500/30">IDENTITY REVEALED</span>}
                            </div>
                            
                            <div className="flex flex-wrap gap-2 mt-4">
                              {tags.map((tag, i) => (
                                <span key={i} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-300 text-xs font-semibold flex items-center gap-1 hover:border-primary/50 transition-colors cursor-default">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                          
                          <div className="text-right">
                            <div className={`text-4xl font-black text-transparent bg-clip-text ${isTopMatch ? 'bg-gradient-to-br from-primary to-[#ff3b89]' : 'bg-gradient-to-br from-white to-gray-500'}`}>
                              {candidate.score}
                            </div>
                            <div className="text-[11px] uppercase tracking-widest text-gray-500 font-bold mt-2">Match Score</div>
                            <div className="mt-3 inline-block bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg">
                               <div className="text-xs text-primary font-bold">AI Confidence: {candidate.confidence_score}%</div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-6 pt-5 border-t border-white/5 flex items-center gap-3">
                          <button onClick={() => setSideBySide(candidate)} className="flex items-center gap-2 text-[13px] font-bold bg-primary/10 hover:bg-primary/20 border border-primary/20 text-primary px-4 py-2 rounded-lg transition-colors group">
                            <FileText className="w-4 h-4" /> Judge's Privilege View
                          </button>
                          
                          {!candidate.revealed && (
                            <button onClick={() => revealIdentity(candidate.id)} className="flex items-center gap-2 text-[13px] font-bold bg-white/5 hover:bg-white/10 border border-white/5 text-white px-4 py-2 rounded-lg transition-colors group">
                              <Eye className="w-4 h-4 text-gray-400 group-hover:text-primary transition-colors" /> Reveal Identity
                            </button>
                          )}
                          <button onClick={() => overrideRank(candidate.id)} className="flex items-center gap-2 text-[13px] font-bold text-gray-400 hover:text-orange-400 bg-transparent hover:bg-orange-500/10 px-4 py-2 rounded-lg transition-all ml-auto group border border-transparent hover:border-orange-500/30">
                            <AlertTriangle className="w-4 h-4" /> Override Ranking
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
