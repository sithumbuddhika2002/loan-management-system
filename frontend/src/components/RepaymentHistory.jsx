import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, AlertCircle, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { API_ENDPOINTS } from '../api';

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -20 }
};

const pageTransition = {
  type: 'spring',
  stiffness: 100,
  damping: 15,
  duration: 0.6
};

const rowVariants = {
  initial: { opacity: 0, x: -20 },
  animate: { opacity: 1, x: 0 }
};

const statusColors = {
  completed: { bg: 'bg-emerald-100', text: 'text-emerald-800', dot: 'bg-green-500' },
  failed: { bg: 'bg-red-100', text: 'text-red-800', dot: 'bg-red-500' }
};

const RepaymentHistory = () => {
  const [repayments, setRepayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/');
      return;
    }
    try {
      const decoded = jwtDecode(token);
      if (decoded.role !== 'admin') {
        navigate('/dashboard');
        return;
      }
      if (!API_ENDPOINTS.REPAYMENTS) {
        setError('Repayment API endpoint is not configured.');
        setLoading(false);
        return;
      }
      axios.get(`http://localhost:5000${API_ENDPOINTS.REPAYMENTS}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          setRepayments(res.data);
          setLoading(false);
        })
        .catch(err => {
          console.error('Error fetching repayments:', err);
          setError(`Failed to load repayment history: ${err.response?.data?.error || err.message}`);
          setLoading(false);
        });
    } catch (error) {
      console.error('Invalid token:', error);
      localStorage.removeItem('token');
      navigate('/');
    }
  }, [navigate]);

  if (loading) {
    return (
      <motion.div 
        variants={pageVariants} 
        initial="initial" 
        animate="in" 
        transition={pageTransition}
        className="min-h-screen bg-white flex items-center justify-center p-4"
      >
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary-green" />
          <span className="text-gray-600 font-medium">Loading repayment history...</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      variants={pageVariants} 
      initial="initial" 
      animate="in" 
      exit="out" 
      transition={pageTransition}
      className="min-h-screen bg-white"
    >
      <div className="max-w-full mx-auto px-2 sm:px-4 lg:px-6 py-4 sm:py-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-4 sm:mb-6">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-primary-green" />
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary-green">
              Repayment History
            </h1>
          </div>
          <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">
            {repayments.length} {repayments.length === 1 ? 'repayment' : 'repayments'} recorded
          </p>
        </motion.div>

        {/* Error Alert */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 sm:mb-6 bg-red-50 border-l-4 border-red-500 rounded-lg p-3 sm:p-4"
            >
              <div className="flex items-center gap-2 sm:gap-3">
                <AlertCircle className="w-4 sm:w-5 h-4 sm:h-5 text-red-500 flex-shrink-0" />
                <span className="text-red-800 text-sm sm:text-base">{error}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Repayment Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
          <div className="flex items-center gap-3 mb-4 sm:mb-6">
            <FileText className="w-6 h-6 text-primary-green" />
            <h3 className="text-lg sm:text-xl font-semibold text-gray-900">All Repayments</h3>
          </div>
          {repayments.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] table-auto">
                <thead className="bg-primary-green text-white">
                  <tr>
                    <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Customer</th>
                    <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Loan ID</th>
                    <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Amount Paid</th>
                    <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Date</th>
                    <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {repayments.map((repayment, index) => (
                    <motion.tr 
                      key={repayment._id}
                      variants={rowVariants}
                      initial="initial"
                      animate="animate"
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-gray-50 transition-colors duration-200"
                    >
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 text-sm text-gray-900">
                        {repayment.loanId?.userId?.username || 'Unknown'}
                      </td>
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 text-sm text-gray-900">
                        {repayment.loanId?._id || repayment.loanId}
                      </td>
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 text-sm text-gray-900">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <span className="text-base font-bold">Rs</span>
                          <span className="ml-1">{repayment.amount.toFixed(2)}</span>
                        </span>
                      </td>
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 text-sm text-gray-900">
                        {repayment.date 
                          ? new Date(repayment.date).toLocaleDateString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short'
                            })
                          : 'N/A'}
                      </td>
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 text-sm">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${statusColors[repayment.status]?.bg || 'bg-gray-100'} ${statusColors[repayment.status]?.text || 'text-gray-800'}`}>
                          <span className={`w-2 h-2 rounded-full mr-2 ${statusColors[repayment.status]?.dot || 'bg-gray-500'}`} />
                          {repayment.status === 'completed' ? <CheckCircle className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                          {repayment.status ? repayment.status.charAt(0).toUpperCase() + repayment.status.slice(1) : 'Unknown'}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-gray-300 mx-auto" />
              <p className="text-gray-500 mt-2 text-sm sm:text-base">No repayment history available.</p>
            </div>
          )}
        </div>

        {/* Summary */}
        {repayments.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 sm:mt-6 p-3 sm:p-4 bg-white rounded-lg border border-gray-200"
          >
            <p className="text-xs sm:text-sm text-gray-600 text-center sm:text-left">
              Showing {repayments.length} {repayments.length === 1 ? 'repayment' : 'repayments'}
            </p>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default RepaymentHistory;