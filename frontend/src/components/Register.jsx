import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { PersonPlus } from 'react-bootstrap-icons';
import { API_ENDPOINTS } from '../api';

const Register = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('customer');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    try {
      await axios.post(API_ENDPOINTS.REGISTER, { username, password, email, role });
      setSuccess(true);
      setTimeout(() => navigate('/'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'An error occurred');
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-white">
      <div className="w-full max-w-md mx-4">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5 }}>
          <div className="bg-white shadow-md rounded-lg p-6">
            <div className="text-center mb-4"><PersonPlus size={48} className="text-primary-green" /></div>
            <h2 className="text-center text-2xl font-bold mb-4 text-primary-green">Register</h2>
            {error && <div className="bg-red-100 text-red-700 p-3 rounded-md mb-3">{error}</div>}
            {success && <div className="bg-green-100 text-green-700 p-3 rounded-md mb-3">Registration successful! Redirecting...</div>}
            <form onSubmit={handleRegister}>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">Username</label>
                <input value={username} onChange={e => setUsername(e.target.value)} required className="w-full border rounded-full p-2 focus:outline-none focus:ring-2 focus:ring-primary-green" />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full border rounded-full p-2 focus:outline-none focus:ring-2 focus:ring-primary-green" />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full border rounded-full p-2 focus:outline-none focus:ring-2 focus:ring-primary-green" />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">Role</label>
                <select value={role} onChange={e => setRole(e.target.value)} className="w-full border rounded-full p-2 focus:outline-none focus:ring-2 focus:ring-primary-green">
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <motion.button
                type="submit"
                className="w-full bg-primary-green text-white px-4 py-2 rounded-full hover:bg-opacity-90 transition duration-300"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Register
              </motion.button>
            </form>
            <p className="mt-3 text-center">Already have an account? <a href="/" className="text-primary-green hover:underline">Login</a></p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Register;