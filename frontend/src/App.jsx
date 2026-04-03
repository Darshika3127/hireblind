import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState } from 'react';
import Login from './pages/Login';
import Admin from './pages/Admin';
import Recruiter from './pages/Recruiter';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(localStorage.getItem('role'));

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setToken(null);
    setRole(null);
  };

  return (
    <Router>
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/20 blur-[120px] mix-blend-screen pointer-events-none"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-600/20 blur-[120px] mix-blend-screen pointer-events-none"></div>
        
        <nav className="border-b border-white/10 glassmorphism relative z-10 sticky top-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-400 bg-clip-text text-transparent tracking-tight">HireBlind</h1>
            {token && (
              <div className="flex items-center gap-4">
                <span className="text-xs text-gray-400 outline outline-1 outline-white/10 px-2 py-1 rounded uppercase tracking-widest font-semibold">{role}</span>
                <button onClick={logout} className="text-sm px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/10">Logout</button>
              </div>
            )}
          </div>
        </nav>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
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
