import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { API_ENDPOINTS } from '../api';

const pageVariants = {
  initial: { opacity: 0, y: 30 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -30 }
};

const pageTransition = {
  type: 'spring',
  stiffness: 100,
  damping: 20,
  duration: 0.5
};

const LoanApplication = () => {
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  const [loanId, setLoanId] = useState('');
  const navigate = useNavigate();

  const handleAmountChange = (e) => {
    const value = e.target.value;
    if (value === '' || (/^\d*\.?\d*$/.test(value) && parseFloat(value) <= 1000000)) {
      setAmount(value);
    }
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    try {
      const token = localStorage.getItem('token');
      const parsedAmount = parseFloat(amount);
      if (parsedAmount < 100 || parsedAmount > 1000000) {
        setError('Loan amount must be between 100 and 1,000,000.');
        return;
      }
      const response = await axios.post(
        API_ENDPOINTS.APPLY_LOAN,
        { amount: parsedAmount, purpose, dueDate },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setLoanId(response.data._id);
      navigate('/loans');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit loan application');
    }
  };

  return (
    <motion.div variants={pageVariants} initial="initial" animate="in" exit="out" transition={pageTransition}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-5 bg-white">
        <h2 className="text-2xl font-bold mb-4 md:mb-5 text-center md:text-left">Apply for a Loan</h2>
        <div className="bg-white shadow-md rounded-lg p-3 md:p-4 max-w-xl mx-auto">
          {error && <div className="bg-red-100 text-red-700 p-3 rounded-md mb-3">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Loan ID</label>
              <input
                type="text"
                value={loanId || 'Generated upon submission'}
                readOnly
                className="w-full border rounded-md p-2 bg-gray-100 cursor-not-allowed"
              />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Loan Amount ($)</label>
              <input
                type="number"
                min="100"
                max="1000000"
                step="0.01"
                value={amount}
                onChange={handleAmountChange}
                placeholder="Enter amount (100-1,000,000)"
                required
                className="w-full border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
              <p className="text-xs text-gray-500 mt-1">Amount must be between 100 and 1,000,000.</p>
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Purpose</label>
              <textarea
                rows={3}
                value={purpose}
                onChange={e => setPurpose(e.target.value)}
                placeholder="Enter loan purpose"
                required
                className="w-full border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                required
                className="w-full border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-primary-green"
              />
            </div>
            <button type="submit" className="w-full md:w-auto bg-primary-green text-white px-4 py-2 rounded-md hover:bg-opacity-90 transition duration-300">
              Submit Application
            </button>
          </form>
        </div>
      </div>
    </motion.div>
  );
};

export default LoanApplication;