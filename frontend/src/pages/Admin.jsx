import { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, ShieldAlert } from 'lucide-react';

export default function Admin() {
  const [jobs, setJobs] = useState([]);
  const [logs, setLogs] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [activeTab, setActiveTab] = useState('jobs');

  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    try {
      const [jobsRes, logsRes] = await Promise.all([
        axios.get('http://localhost:8000/jobs/', { headers }),
        axios.get('http://localhost:8000/upload/audit_logs', { headers })
      ]);
      setJobs(jobsRes.data);
      setLogs(logsRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateJob = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:8000/jobs/', { title, description }, { headers });
      setTitle('');
      setDescription('');
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-4 border-b border-white/10 pb-2">
        <button 
          onClick={() => setActiveTab('jobs')} 
          className={`px-4 py-2 font-medium transition-colors ${activeTab === 'jobs' ? 'text-primary border-b-2 border-primary' : 'text-gray-400 hover:text-white'}`}
        >
          Job Definitions
        </button>
        <button 
          onClick={() => setActiveTab('compliance')} 
          className={`flex items-center gap-2 px-4 py-2 font-medium transition-colors ${activeTab === 'compliance' ? 'text-primary border-b-2 border-primary' : 'text-gray-400 hover:text-white'}`}
        >
          <ShieldAlert className="w-4 h-4" />
          EU AI Act Compliance Logs
        </button>
      </div>

      {activeTab === 'jobs' && (
        <div className="grid md:grid-cols-2 gap-8">
          <div className="glass-card">
            <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" /> Create New Job
            </h3>
            <form onSubmit={handleCreateJob} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Job Title</label>
                <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Job Description & Required Skills</label>
                <textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full h-32 bg-black/20 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-primary resize-none"
                  placeholder="e.g. Seeking a senior Python developer with 5+ years experience..."
                  required
                />
              </div>
              <button type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2 rounded-lg font-medium transition-colors w-full">
                Publish Job
              </button>
            </form>
          </div>
          
          <div className="glass-card">
            <h3 className="text-xl font-semibold mb-6">Active Job Requisitions</h3>
            <div className="space-y-4">
              {jobs.length === 0 ? (
                <p className="text-gray-400 text-sm italic">No jobs created yet.</p>
              ) : (
                jobs.map(job => (
                  <div key={job.id} className="p-4 rounded-xl border border-white/5 bg-white/[0.02]">
                    <h4 className="font-semibold text-lg">{job.title}</h4>
                    <p className="text-sm text-gray-400 mt-2 line-clamp-2">{job.description}</p>
                    <div className="mt-3 text-xs text-gray-500">
                      ID: #{job.id} | Created: {new Date(job.created_at).toLocaleDateString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'compliance' && (
        <div className="glass-card">
          <h3 className="text-xl font-semibold mb-6">Transparency & Audit Trail</h3>
          <p className="text-sm text-gray-400 mb-6 font-mono">Article 13 EU AI Act — Automated Logging of PII modification and overrides.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="text-xs uppercase bg-white/5 border-b border-white/10 text-gray-400">
                <tr>
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="px-6 py-3">Action Type</th>
                  <th className="px-6 py-3">Details / Processed Data</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-mono text-xs">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs uppercase tracking-wider ${log.action_type === 'PII_REMOVAL' ? 'bg-blue-500/10 text-blue-400' : log.action_type === 'RANK_OVERRIDE' ? 'bg-orange-500/10 text-orange-400' : 'bg-green-500/10 text-green-400'}`}>
                        {log.action_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs max-w-md truncate" title={log.details}>
                      {log.details}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan="3" className="px-6 py-8 text-center text-gray-500">No audit logs recorded yet.</td>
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
