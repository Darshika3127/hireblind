import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Lock, UserCircle2 } from 'lucide-react';
import { API_BASE_URL } from '../api';

export default function Login({ setToken, setRole }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [role, setLocalRole] = useState('recruiter');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isRegister) {
        await axios.post(`${API_BASE_URL}/auth/register`, { email, password, role });
      }
      const res = await axios.post(`${API_BASE_URL}/auth/login`, { email, password, role: 'ignored' });
      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('role', res.data.role);
      setToken(res.data.access_token);
      setRole(res.data.role);
      navigate(res.data.role === 'admin' ? '/admin' : '/recruiter');
    } catch (err) {
      setError(err.response?.data?.detail || 'Authentication failed');
    }
  };

  return (
    <div className="auth-layout">
      <section className="auth-panel">
        <div className="auth-copy">
          <span className="eyebrow">Anonymous-first screening</span>
          <h2>{isRegister ? 'Create your workspace' : 'Welcome back'}</h2>
          <p>Keep hiring workflows focused on skills, evidence, and compliant review trails.</p>
          <div className="metric-row">
            <div>
              <strong>PII</strong>
              <span>redacted by default</span>
            </div>
            <div>
              <strong>Audit</strong>
              <span>every override logged</span>
            </div>
          </div>
        </div>

        <div className="glass-card auth-card">
          <div className="mb-8">
            <h3 className="section-title">{isRegister ? 'Sign up' : 'Sign in'}</h3>
            <p className="section-subtitle">Use your team account to continue.</p>
          </div>

          {error && <div className="notice notice-danger">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2 text-left">
              <label className="form-label">Email Address</label>
              <div className="relative">
                <UserCircle2 className="input-icon" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input pl-12"
                  placeholder="recruiter@example.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-2 text-left">
              <label className="form-label">Password</label>
              <div className="relative">
                <Lock className="input-icon" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input pl-12"
                  placeholder="Password"
                  required
                />
              </div>
            </div>

            {isRegister && (
              <div className="space-y-2 text-left">
                <label className="form-label">Select Role</label>
                <select
                  value={role}
                  onChange={(e) => setLocalRole(e.target.value)}
                  className="form-input cursor-pointer"
                >
                  <option value="recruiter">Recruiter</option>
                  <option value="admin">Administrator (Admin)</option>
                </select>
              </div>
            )}

            <button type="submit" className="btn btn-primary w-full justify-center">
              {isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-muted">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}
            <button
              type="button"
              onClick={() => setIsRegister(!isRegister)}
              className="link-button ml-2"
            >
              {isRegister ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
