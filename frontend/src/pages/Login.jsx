import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { UserCircle2, Lock } from 'lucide-react';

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
        await axios.post('http://localhost:8000/auth/register', { email, password, role: role });
      }
      const res = await axios.post('http://localhost:8000/auth/login', { email, password, role: 'ignored' });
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
    <div className="flex items-center justify-center min-h-[85vh]">
      <div className="glass-card w-full max-w-[420px] p-10 animate-float">
        <div className="text-center mb-10">
          <h2 className="text-4xl font-extrabold mb-3 tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">
            Welcome Back
          </h2>
          <p className="text-gray-400/80 text-[15px] font-medium tracking-wide">
            Sign in to your bias-free hiring portal
          </p>
        </div>
        
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl mb-6 text-sm text-center font-medium shadow-inner shadow-red-500/10">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2 text-left">
            <label className="block text-sm font-semibold text-gray-300 ml-1">Email Address</label>
            <div className="relative group">
              <UserCircle2 className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-gray-500 group-focus-within:text-primary transition-colors duration-300" />
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white text-[15px] placeholder:text-gray-600 focus:outline-none focus:border-primary/50 focus:bg-white/10 focus:ring-4 focus:ring-primary/10 transition-all duration-300"
                placeholder="recruiter@example.com"
                required
              />
            </div>
          </div>
          <div className="space-y-2 text-left">
            <label className="block text-sm font-semibold text-gray-300 ml-1">Password</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-gray-500 group-focus-within:text-primary transition-colors duration-300" />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white text-[15px] placeholder:text-gray-600 focus:outline-none focus:border-primary/50 focus:bg-white/10 focus:ring-4 focus:ring-primary/10 transition-all duration-300"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          {isRegister && (
            <div className="space-y-2 text-left animate-in fade-in slide-in-from-top-2 duration-300">
              <label className="block text-sm font-semibold text-gray-300 ml-1">Select Role</label>
              <select 
                value={role} 
                onChange={(e) => setLocalRole(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 px-4 text-white text-[15px] focus:outline-none focus:border-primary/50 focus:bg-white/10 focus:ring-4 focus:ring-primary/10 appearance-none transition-all cursor-pointer"
              >
                <option value="recruiter" className="bg-gray-900 text-white">Recruiter</option>
                <option value="admin" className="bg-gray-900 text-white">Administrator (Admin)</option>
              </select>
            </div>
          )}

          <div className="pt-2">
            <button type="submit" className="w-full bg-gradient-to-r from-primary to-[#ff3b89] hover:from-primary/90 hover:to-[#ff3b89]/90 text-white shadow-lg shadow-primary/25 hover:shadow-primary/40 font-bold rounded-xl py-3.5 text-[15px] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]">
              {isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </div>
        </form>

        <div className="mt-8 text-center text-[14px] text-gray-400 font-medium">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}
          <button 
            type="button" 
            onClick={() => setIsRegister(!isRegister)} 
            className="ml-2 text-transparent bg-clip-text bg-gradient-to-r from-primary to-[#ff3b89] hover:underline font-bold tracking-wide"
          >
            {isRegister ? 'Sign In' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
}
