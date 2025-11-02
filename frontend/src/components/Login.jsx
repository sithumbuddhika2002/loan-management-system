import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { API_ENDPOINTS } from '../api';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await axios.post(API_ENDPOINTS.LOGIN, { username, password });
      localStorage.setItem('token', res.data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'An error occurred');
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-white">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5 }}>
        <div className="bg-white shadow-lg rounded-lg p-6 w-96">
          <h2 className="text-center text-2xl font-bold mb-4 text-primary-green">Login to Loan System</h2>
          {error && <div className="bg-red-100 text-red-700 p-3 rounded-md mb-3">{error}</div>}
          <form onSubmit={handleLogin}>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Username</label>
              <input value={username} onChange={e => setUsername(e.target.value)} required className="w-full border rounded-full p-2 focus:outline-none focus:ring-2 focus:ring-primary-green" />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full border rounded-full p-2 focus:outline-none focus:ring-2 focus:ring-primary-green" />
            </div>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <button type="submit" className="w-full bg-primary-green text-white px-4 py-2 rounded-full hover:bg-opacity-90 transition duration-300">Login</button>
            </motion.div>
          </form>
          <p className="mt-3 text-center">Don't have an account? <a href="/register" className="text-primary-green hover:underline">Register</a></p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;