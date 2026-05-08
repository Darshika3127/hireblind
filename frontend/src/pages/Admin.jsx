import { useCallback, useState } from 'react';
import axios from 'axios';
import { BriefcaseBusiness, Plus, ShieldAlert } from 'lucide-react';
import { API_BASE_URL } from '../api';

const getErrorMessage = (err, fallback) => {
  const detail = err.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => item?.msg || item?.message || JSON.stringify(item))
      .join(' ');
  }
  return err.response?.statusText || err.message || fallback;
};

export default function Admin() {
  const [jobs, setJobs] = useState([]);
  const [logs, setLogs] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [activeTab, setActiveTab] = useState('jobs');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [biasCheck, setBiasCheck] = useState(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const token = localStorage.getItem('token');
  const fetchData = useCallback(async () => {
    const headers = { Authorization: `Bearer ${token}` };
    let nextError = '';
    try {
      const jobsRes = await axios.get(`${API_BASE_URL}/jobs/`, { headers });
      setJobs(jobsRes.data);
    } catch (err) {
      console.error(err);
      nextError = getErrorMessage(err, 'Could not load active jobs. Make sure the backend API is running on port 8000.');
    }

    try {
      const logsRes = await axios.get(`${API_BASE_URL}/upload/audit_logs`, { headers });
      setLogs(logsRes.data);
    } catch (err) {
      console.error(err);
      if (!nextError) {
        nextError = getErrorMessage(err, 'Jobs loaded, but audit logs could not be loaded.');
      }
    }

    setError(nextError);
  }, [token]);

  const handleCheckBias = async () => {
    if (!description.trim()) {
      setError('Please enter a job description to check for bias.');
      return;
    }
    if (!token) {
      setError('No active session found. Please sign in again.');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    setError('');
    try {
      const res = await axios.post(`${API_BASE_URL}/jobs/check-bias`, { text: description }, { headers });
      setBiasCheck(res.data);
    } catch (err) {
      console.error('Bias check failed', err.response?.data || err.message || err);
      setError(getErrorMessage(err, 'Could not check bias. Make sure you are logged in.'));
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    const headers = { Authorization: `Bearer ${token}` };
    setError('');
    setSuccess('');
    setIsPublishing(true);
    try {
      await axios.post(`${API_BASE_URL}/jobs/`, { title, description }, { headers });
      setTitle('');
      setDescription('');
      setSuccess('Job published successfully.');
      await fetchData();
    } catch (err) {
      console.error(err);
      const detail = err.response?.data?.detail;
      setError(
        detail === 'Not enough permissions'
          ? 'Only admin accounts can publish jobs. Log in with an admin role or create an admin account.'
          : detail || 'Could not publish the job. Check that the backend is running and your session is still valid.'
      );
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Administrator</span>
          <h2>Hiring control center</h2>
          <p>Create requisitions and monitor compliance events from one focused workspace.</p>
        </div>
        <div className="stat-strip">
          <div>
            <strong>{jobs.length}</strong>
            <span>Active jobs</span>
          </div>
          <div>
            <strong>{logs.length}</strong>
            <span>Audit entries</span>
          </div>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button
          onClick={() => setActiveTab('jobs')}
          className={`tab ${activeTab === 'jobs' ? 'tab-active' : ''}`}
        >
          <BriefcaseBusiness className="h-4 w-4" />
          Job Definitions
        </button>
        <button
          onClick={() => setActiveTab('compliance')}
          className={`tab ${activeTab === 'compliance' ? 'tab-active' : ''}`}
        >
          <ShieldAlert className="h-4 w-4" />
          Compliance Logs
        </button>
      </div>

      {activeTab === 'jobs' && (
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="glass-card">
            <h3 className="section-title flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" /> Create New Job
            </h3>
            <p className="section-subtitle mb-6">Describe the role and required evidence clearly.</p>
            {error && <div className="notice notice-danger">{error}</div>}
            {success && <div className="notice notice-success">{success}</div>}
            <form onSubmit={handleCreateJob} className="space-y-4">
              <div>
                <label className="form-label">Job Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="form-input"
                  placeholder="Senior Backend Engineer"
                  required
                />
              </div>
              <div>
                <label className="form-label">Job Description & Required Skills</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="form-input min-h-36 resize-none"
                  placeholder="Responsibilities, must-have skills, nice-to-have signals..."
                  required
                />
                <button
                  type="button"
                  onClick={handleCheckBias}
                  className="mt-2 btn btn-secondary text-sm"
                  disabled={!description.trim()}
                >
                  <ShieldAlert className="h-4 w-4 mr-2" />
                  Check for Bias
                </button>
              </div>

              {biasCheck && (
                <div className={`p-4 rounded-lg border ${
                  biasCheck.bias_score > 50 ? 'bg-red-50 border-red-200' :
                  biasCheck.bias_score > 25 ? 'bg-yellow-50 border-yellow-200' :
                  'bg-green-50 border-green-200'
                }`}>
                  <div className="flex items-center gap-2 mb-2">
                    <ShieldAlert className={`h-5 w-5 ${
                      biasCheck.bias_score > 50 ? 'text-red-600' :
                      biasCheck.bias_score > 25 ? 'text-yellow-600' :
                      'text-green-600'
                    }`} />
                    <strong>Bias Analysis: {biasCheck.bias_score}/100</strong>
                  </div>
                  {Object.keys(biasCheck.bias_details).length > 0 ? (
                    <div>
                      <p className="text-sm mb-2">Potential bias detected in these categories:</p>
                      <ul className="text-sm space-y-1">
                        {Object.entries(biasCheck.bias_details).map(([category, terms]) => (
                          <li key={category} className="flex items-start gap-2">
                            <span className="font-medium capitalize">{category.replace('_', ' ')}:</span>
                            <span className="text-gray-700">{terms.join(', ')}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-sm text-green-700">No significant bias detected in the job description.</p>
                  )}
                  {biasCheck.recommendations && biasCheck.recommendations.length > 0 && (
                    <div className="mt-3">
                      <p className="text-sm font-medium mb-1">Recommendations:</p>
                      <ul className="text-sm space-y-1">
                        {biasCheck.recommendations.map((rec, idx) => (
                          <li key={idx} className="text-gray-700">• {rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              <button type="submit" className="btn btn-primary w-full justify-center" disabled={isPublishing}>
                {isPublishing ? 'Publishing...' : 'Publish Job'}
              </button>
            </form>
          </div>

          <div className="glass-card">
            <h3 className="section-title">Active Job Requisitions</h3>
            <div className="mt-6 space-y-3">
              {jobs.length === 0 ? (
                <div className="empty-state">No jobs created yet.</div>
              ) : (
                jobs.map((job) => (
                  <article key={job.id} className="list-card">
                    <div>
                      <h4>{job.title}</h4>
                      <p>{job.description}</p>
                      <div className="mt-2 flex items-center gap-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                          job.bias_score > 50 ? 'bg-red-100 text-red-800' :
                          job.bias_score > 25 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          <ShieldAlert className="h-3 w-3" />
                          Bias Score: {job.bias_score}/100
                        </span>
                        {job.bias_details !== '{}' && (
                          <details className="text-xs text-gray-600">
                            <summary className="cursor-pointer hover:text-gray-800">View bias details</summary>
                            <pre className="mt-1 whitespace-pre-wrap text-xs bg-gray-50 p-2 rounded">
                              {JSON.stringify(JSON.parse(job.bias_details), null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                    <span className="meta-pill">
                      #{job.id} · {new Date(job.created_at).toLocaleDateString()}
                    </span>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'compliance' && (
        <div className="glass-card">
          <h3 className="section-title">Transparency & Audit Trail</h3>
          <p className="section-subtitle mb-6">
            Article 13 EU AI Act: automated logging of PII modification and overrides.
          </p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Action Type</th>
                  <th>Details / Processed Data</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="font-mono text-xs">{new Date(log.timestamp).toLocaleString()}</td>
                    <td>
                      <span className={`status-chip status-${log.action_type.toLowerCase()}`}>
                        {log.action_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="max-w-md truncate font-mono text-xs" title={log.details}>
                      {log.details}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan="3" className="empty-cell">No audit logs recorded yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
