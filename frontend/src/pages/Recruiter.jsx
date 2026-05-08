import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { AlertTriangle, Award, CheckCircle2, Eye, FileText, RefreshCw, ShieldAlert, UploadCloud, X } from 'lucide-react';
import { API_BASE_URL } from '../api';

const parseTags = (value) => {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const getBiasTone = (score = 0) => {
  if (score > 50) return 'danger';
  if (score > 25) return 'warning';
  return 'success';
};

export default function Recruiter() {
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [sideBySide, setSideBySide] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef(null);

  const token = localStorage.getItem('token');
  const selectedJobDetails = jobs.find((job) => String(job.id) === String(selectedJob));
  const comparisonStats = candidates.length > 0
    ? {
        topScore: Math.max(...candidates.map((candidate) => candidate.score || 0)),
        averageScore: Math.round(candidates.reduce((sum, candidate) => sum + (candidate.score || 0), 0) / candidates.length),
        averageBias: Math.round(candidates.reduce((sum, candidate) => sum + (candidate.bias_score || 0), 0) / candidates.length),
      }
    : null;

  const fetchJobs = useCallback(async () => {
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const res = await axios.get(`${API_BASE_URL}/jobs/`, { headers });
      setJobs(res.data);
      setError('');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Could not load active jobs. Make sure the backend API is running on port 8000.');
    }
  }, [token]);

  const fetchCandidates = useCallback(async () => {
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const res = await axios.get(`${API_BASE_URL}/upload/candidates/${selectedJob}`, { headers });
      setCandidates(res.data);
      setError('');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Could not load candidates for this job.');
    }
  }, [selectedJob, token]);

  useEffect(() => {
    // Initial data hydration is intentionally handled here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    const refreshJobs = () => {
      void fetchJobs();
    };
    window.addEventListener('focus', refreshJobs);
    return () => window.removeEventListener('focus', refreshJobs);
  }, [fetchJobs]);

  useEffect(() => {
    // Refreshing the shortlist is tied to the active requisition.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (selectedJob) void fetchCandidates();
  }, [fetchCandidates, selectedJob]);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!selectedJob) return alert('Select a job first');
    if (files.length === 0) return;

    setIsUploading(true);
    setError('');
    setSuccess('');
    let completed = 0;
    const failedFiles = [];
    setUploadProgress(0);

    for (const file of files) {
      const headers = { Authorization: `Bearer ${token}` };
      const formData = new FormData();
      formData.append('file', file);
      try {
        await axios.post(`${API_BASE_URL}/upload/resume/${selectedJob}`, formData, { headers });
      } catch (err) {
        console.error('Upload error', err);
        failedFiles.push(`${file.name}: ${err.response?.data?.detail || 'Upload failed'}`);
      }
      completed++;
      setUploadProgress(Math.round((completed / files.length) * 100));
    }

    setIsUploading(false);
    await fetchCandidates();
    if (failedFiles.length > 0) {
      setError(failedFiles.join(' | '));
    } else {
      setSuccess(`${files.length} resume${files.length === 1 ? '' : 's'} uploaded successfully.`);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const revealIdentity = async (id) => {
    if (!window.confirm('EU AI ACT WARNING: Revealing candidate identity introduces potential bias. This action will be permanently recorded in the audit log. Do you wish to proceed?')) return;

    try {
      const headers = { Authorization: `Bearer ${token}` };
      const res = await axios.post(`${API_BASE_URL}/upload/candidates/${id}/reveal`, {}, { headers });
      setCandidates(candidates.map((c) => (c.id === id ? { ...c, revealed: true, real_name: res.data.real_name } : c)));
    } catch (err) {
      console.error(err);
    }
  };

  const overrideRank = async (id) => {
    const reason = window.prompt('EU AI ACT REQUIREMENT: Please provide a detailed reason for overriding the AI-generated ranking.');
    if (!reason) return;

    try {
      const headers = { Authorization: `Bearer ${token}` };
      const formData = new URLSearchParams();
      formData.append('reason', reason);

      await axios.post(`${API_BASE_URL}/upload/candidates/${id}/override`, formData, {
        headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      alert('Override logged successfully for compliance.');
    } catch (err) {
      console.error(err);
    }
  };

  const endSession = async () => {
    if (!window.confirm('EU AI ACT REQUIREMENT: This will permanently purge all PII and Original Resumes for this session. Continue?')) return;
    try {
      const headers = { Authorization: `Bearer ${token}` };
      await axios.post(`${API_BASE_URL}/upload/session/end/${selectedJob}`, {}, { headers });
      alert('Session ended. PII successfully purged from the database.');
      fetchCandidates();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      {sideBySide && (
        <div className="modal-backdrop">
          <div className="modal-panel">
            <div className="modal-header">
              <div>
                <h2 className="section-title flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-primary" /> Judge's Privilege View
                </h2>
                <p className="section-subtitle">Original extraction vs PII-anonymised text with comparison signals.</p>
              </div>
              <button onClick={() => setSideBySide(null)} className="icon-button" aria-label="Close modal">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="comparison-strip">
              <div>
                <span>Match</span>
                <strong>{sideBySide.score}/100</strong>
              </div>
              <div>
                <span>AI Confidence</span>
                <strong>{sideBySide.confidence_score}%</strong>
              </div>
              <div>
                <span>Bias Signal</span>
                <strong className={`tone-${getBiasTone(sideBySide.bias_score)}`}>{sideBySide.bias_score || 0}%</strong>
              </div>
            </div>
            <div className="compare-grid">
              <div className="compare-pane">
                <h3 className="pane-title danger-text">Original Resume (Contains PII)</h3>
                <div className="text-block">{sideBySide.original_text || 'No original text available. PII may have been purged.'}</div>
              </div>
              <div className="compare-pane">
                <h3 className="pane-title">Anonymised Resume (Algorithm View)</h3>
                <div className="text-block">{sideBySide.anonymised_text}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-8 pb-12">
        <div className="page-heading">
          <div>
            <span className="eyebrow">Recruiter workspace</span>
            <h2>Blind shortlist review</h2>
            <p>Upload resumes, compare anonymised evidence, and keep identity reveals intentional.</p>
          </div>
          <div className="stat-strip">
            <div>
              <strong>{jobs.length}</strong>
              <span>Active jobs</span>
            </div>
            <div>
              <strong>{candidates.length}</strong>
              <span>Candidates</span>
            </div>
          </div>
        </div>

        {error && <div className="notice notice-danger">{error}</div>}
        {success && <div className="notice notice-success">{success}</div>}

        <div className="glass-card control-card">
          <div className="flex-1">
            <label className="form-label">Active Screening Session</label>
            <select
              value={selectedJob}
              onChange={(e) => setSelectedJob(e.target.value)}
              className="form-input cursor-pointer"
            >
              <option value="">Select a Job Requisition</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>
            {jobs.length === 0 && (
              <p className="section-subtitle mt-2">No jobs found yet. Publish one from the admin page, then refresh.</p>
            )}
          </div>
          <button type="button" onClick={fetchJobs} className="btn btn-ghost">
            <RefreshCw className="h-4 w-4" /> Refresh Jobs
          </button>
          {selectedJob && (
            <button onClick={endSession} className="btn btn-danger">
              <ShieldAlert className="h-5 w-5" /> End Session & Purge PII
            </button>
          )}
        </div>

        {selectedJob && (
          <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="glass-card upload-card">
              <input
                type="file"
                multiple
                accept=".pdf,.docx"
                className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                onChange={handleUpload}
                disabled={isUploading}
                ref={fileInputRef}
              />
              <UploadCloud className="mx-auto mb-5 h-14 w-14 text-primary" />
              <h3 className="section-title">Bulk Upload Resumes</h3>
              <p className="section-subtitle mb-6">Drop or choose PDF/DOCX files to generate a shortlist.</p>

              {isUploading ? (
                <>
                  <div className="progress-track">
                    <div className="progress-bar" style={{ width: `${uploadProgress}%` }} />
                  </div>
                  <p className="mt-3 text-xs font-bold uppercase tracking-widest text-primary">{uploadProgress}% Processing</p>
                </>
              ) : (
                <span className="meta-pill">Ready for upload</span>
              )}
            </div>

            <div className="glass-card">
              <div className="mb-6 flex flex-col gap-3 border-b border-subtle pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="section-title flex items-center gap-3">
                  <Award className="h-6 w-6 text-primary" /> Blind Shortlist
                </h3>
                  <p className="section-subtitle">
                    {selectedJobDetails
                      ? `Comparing candidates for ${selectedJobDetails.title}.`
                      : 'Candidates ranked without demographic identifiers.'}
                  </p>
                </div>
              </div>

              {comparisonStats && (
                <div className="comparison-strip mb-6">
                  <div>
                    <span>Top Match</span>
                    <strong>{comparisonStats.topScore}/100</strong>
                  </div>
                  <div>
                    <span>Average Match</span>
                    <strong>{comparisonStats.averageScore}/100</strong>
                  </div>
                  <div>
                    <span>Average Bias</span>
                    <strong className={`tone-${getBiasTone(comparisonStats.averageBias)}`}>{comparisonStats.averageBias}%</strong>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {candidates.length === 0 ? (
                  <div className="empty-state">
                    No candidates processed yet. Upload resumes to generate a shortlist.
                  </div>
                ) : (
                  candidates.map((candidate, idx) => {
                    const tags = parseTags(candidate.explainability_tags);
                    const isTopMatch = idx === 0;
                    const scoreGap = comparisonStats ? comparisonStats.topScore - (candidate.score || 0) : 0;
                    const averageDelta = comparisonStats ? (candidate.score || 0) - comparisonStats.averageScore : 0;
                    const biasTone = getBiasTone(candidate.bias_score);

                    return (
                      <article key={candidate.id} className={`candidate-card ${isTopMatch ? 'candidate-card-top' : ''}`}>
                        <div className="candidate-main">
                          <div>
                            <div className="candidate-title-row">
                              <span className="rank-number">#{idx + 1}</span>
                              <h4>{candidate.revealed ? candidate.real_name : candidate.anonymous_code}</h4>
                              {candidate.revealed && <span className="status-chip status-danger">Identity revealed</span>}
                            </div>

                            <div className="tag-row">
                              {tags.map((tag, i) => (
                                <span key={i} className="tag-chip">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="score-box">
                            <strong>{candidate.score}</strong>
                            <span>Match Score</span>
                            <small>AI Confidence: {candidate.confidence_score}%</small>
                          </div>
                        </div>

                        <div className="comparison-metrics">
                          <div>
                            <span>Rank Gap</span>
                            <strong>{scoreGap === 0 ? 'Top match' : `${scoreGap} pts behind #1`}</strong>
                          </div>
                          <div>
                            <span>Vs Average</span>
                            <strong className={averageDelta >= 0 ? 'tone-success' : 'tone-danger'}>
                              {averageDelta >= 0 ? '+' : ''}{averageDelta} pts
                            </strong>
                          </div>
                          <div>
                            <span>Bias Signal</span>
                            <strong className={`tone-${biasTone}`}>{candidate.bias_score || 0}%</strong>
                          </div>
                        </div>

                        <div className="candidate-actions">
                          <button onClick={() => setSideBySide(candidate)} className="btn btn-soft">
                            <FileText className="h-4 w-4" /> Judge's Privilege View
                          </button>

                          {!candidate.revealed && (
                            <button onClick={() => revealIdentity(candidate.id)} className="btn btn-ghost">
                              <Eye className="h-4 w-4" /> Reveal Identity
                            </button>
                          )}
                          <button onClick={() => overrideRank(candidate.id)} className="btn btn-warning ml-auto">
                            <AlertTriangle className="h-4 w-4" /> Override Ranking
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
