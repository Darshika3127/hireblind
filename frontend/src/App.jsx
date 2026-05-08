import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import Login from './pages/Login';
import Admin from './pages/Admin';
import Recruiter from './pages/Recruiter';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(localStorage.getItem('role'));
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setToken(null);
    setRole(null);
  };

  return (
    <Router>
      <div className="app-shell">
        <nav className="app-nav">
          <div className="app-container nav-inner">
            <div>
              <p className="brand-kicker">Bias-aware hiring</p>
              <h1 className="brand-title">HireBlind</h1>
            </div>
            <div className="nav-actions">
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="theme-toggle"
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                <span className="theme-toggle-track">
                  <span className="theme-toggle-thumb">
                    {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                  </span>
                </span>
                <span className="hidden sm:inline">{theme === 'dark' ? 'Dark' : 'Light'}</span>
              </button>
              {token && (
                <>
                  <span className="role-pill">{role}</span>
                  <button onClick={logout} className="btn btn-ghost">
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </>
              )}
            </div>
          </div>
        </nav>

        <main className="app-container page-content">
          <Routes>
            <Route path="/login" element={!token ? <Login setToken={setToken} setRole={setRole} /> : <Navigate to={role === 'admin' ? '/admin' : '/recruiter'} />} />
            <Route path="/admin" element={token && role === 'admin' ? <Admin /> : <Navigate to="/login" />} />
            <Route path="/recruiter" element={token && role === 'recruiter' ? <Recruiter /> : <Navigate to="/login" />} />
            <Route path="/" element={<Navigate to="/login" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
