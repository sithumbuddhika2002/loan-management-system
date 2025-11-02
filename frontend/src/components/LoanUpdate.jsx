import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Loader2, AlertCircle } from 'lucide-react';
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

const LoanUpdate = () => {
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchLoan = async () => {
      console.log('Fetching loan with ID:', id); // Debug loan ID
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(`${API_ENDPOINTS.LOANS}/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const loan = response.data;
        setAmount(loan.amount.toString());
        setPurpose(loan.purpose || '');
        setDueDate(loan.repaymentSchedule[0]?.date.split('T')[0] || '');
        setLoading(false);
      } catch (err) {
        const errorMsg = err.response?.data?.error || 'Failed to load loan details';
        setError(errorMsg);
        setLoading(false);
        if (err.response?.status === 404) {
          setTimeout(() => navigate('/loans'), 3000); // Redirect after 3 seconds
        }
      }
    };
    fetchLoan();
  }, [id, navigate]);

  const handleAmountChange = (e) => {
    const value = e.target.value;
    if (value === '' || (/^\d*\.?\d*$/.test(value) && parseFloat(value) <= 1000000)) {
      setAmount(value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const token = localStorage.getItem('token');
      const parsedAmount = parseFloat(amount);
      if (parsedAmount < 100 || parsedAmount > 1000000) {
        setError('Loan amount must be between 100 and 1,000,000.');
        return;
      }
      await axios.put(
        API_ENDPOINTS.UPDATE_LOAN(id),
        { amount: parsedAmount, purpose, dueDate },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate('/loans');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update loan');
    }
  };

  if (loading) {
    return (
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="in"
        transition={pageTransition}
        className="min-h-screen flex items-center justify-center"
      >
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-green-600" />
          <span className="text-gray-600 font-medium">Loading loan details...</span>
        </div>
      </motion.div>
    );
  }

  if (error && error.includes('Loan not found')) {
    return (
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="in"
        transition={pageTransition}
        className="min-h-screen flex items-center justify-center"
      >
        <div className="bg-red-100 text-red-700 p-4 rounded-md max-w-md text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <AlertCircle className="w-6 h-6" />
            <span>{error}</span>
          </div>
          <p className="text-sm">Redirecting to loans page...</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div variants={pageVariants} initial="initial" animate="in" exit="out" transition={pageTransition}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-5 bg-white">
        <h2 className="text-2xl font-bold mb-4 md:mb-5 text-center md:text-left">Update Loan</h2>
        <div className="bg-white shadow-md rounded-lg p-3 md:p-4 max-w-xl mx-auto">
          {error && (
            <div className="bg-red-100 text-red-700 p-3 rounded-md mb-3 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Loan ID</label>
              <input
                type="text"
                value={id}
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
              Update Loan
            </button>
          </form>
        </div>
      </div>
    </motion.div>
  );
};

export default LoanUpdate;