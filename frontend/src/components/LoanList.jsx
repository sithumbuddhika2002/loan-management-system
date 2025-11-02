import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Download, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Clock, 
  User, 
  FileText, 
  Loader2,
  Edit,
  Trash2 
} from 'lucide-react';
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

const statusColors = {
  pending: { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-200', dot: 'bg-yellow-500' },
  active: { bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-200', dot: 'bg-green-500' },
  rejected: { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200', dot: 'bg-red-500' },
  default: { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-200', dot: 'bg-orange-500' },
  paid: { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200', dot: 'bg-blue-500' }
};

const LoanList = () => {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [role, setRole] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredLoans, setFilteredLoans] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/');
      return;
    }
    try {
      const decoded = jwtDecode(token);
      setRole(decoded.role);
      const endpoint = decoded.role === 'admin' ? API_ENDPOINTS.LOANS : API_ENDPOINTS.MY_LOANS;
      axios.get(endpoint, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => {
          setLoans(res.data);
          setFilteredLoans(res.data);
          setLoading(false);
        })
        .catch(err => {
          setError('Failed to fetch loans: ' + (err.response?.data?.error || err.message));
          setLoading(false);
        });
    } catch (error) {
      console.error('Invalid token:', error);
      localStorage.removeItem('token');
      navigate('/');
    }
  }, [navigate]);

  useEffect(() => {
    const filtered = loans.filter(loan => {
      const term = searchTerm.toLowerCase();
      return (
        loan._id.toLowerCase().includes(term) ||
        String(loan.amount).includes(term) ||
        loan.purpose?.toLowerCase().includes(term) ||
        (role === 'admin' && loan.userId?.username.toLowerCase().includes(term))
      );
    });
    setFilteredLoans(filtered);
  }, [searchTerm, loans, role]);

  const handleApprove = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(API_ENDPOINTS.APPROVE_LOAN(id), {}, { headers: { Authorization: `Bearer ${token}` } });
      setLoans(loans.map(loan => loan._id === id ? { ...loan, status: 'active' } : loan));
      setError('');
    } catch (err) {
      setError('Failed to approve loan: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleReject = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(API_ENDPOINTS.REJECT_LOAN(id), {}, { headers: { Authorization: `Bearer ${token}` } });
      setLoans(loans.map(loan => loan._id === id ? { ...loan, status: 'rejected' } : loan));
      setError('');
    } catch (err) {
      setError('Failed to reject loan: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDefault = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(API_ENDPOINTS.DEFAULT_LOAN(id), {}, { headers: { Authorization: `Bearer ${token}` } });
      setLoans(loans.map(loan => loan._id === id ? { ...loan, status: 'default' } : loan));
      setError('');
    } catch (err) {
      setError('Failed to mark loan as default: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this loan?')) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(API_ENDPOINTS.DELETE_LOAN(id), { headers: { Authorization: `Bearer ${token}` } });
      setLoans(loans.filter(loan => loan._id !== id));
      setError('');
    } catch (err) {
      setError('Failed to delete loan: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDownloadWarning = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(API_ENDPOINTS.WARNING(id), {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `warning-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setError('');
    } catch (err) {
      setError('Failed to download warning letter: ' + (err.response?.data?.error || err.message));
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'active': return <CheckCircle className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      case 'default': return <AlertCircle className="w-4 h-4" />;
      case 'paid': return <CheckCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <motion.div 
        variants={pageVariants} 
        initial="initial" 
        animate="in" 
        transition={pageTransition}
        className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 flex items-center justify-center p-4"
      >
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-green-600" />
          <span className="text-gray-600 font-medium">Loading loans...</span>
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
      className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50"
    >
      <div className="max-w-full mx-auto px-2 sm:px-4 lg:px-6 py-4 sm:py-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-4 sm:mb-6">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-green-500" />
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-green-700 via-green-600 to-emerald-700 bg-clip-text text-transparent">
              {role === 'admin' ? 'All Loans' : 'My Loans'}
            </h1>
          </div>
          <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">
            {filteredLoans.length} {filteredLoans.length === 1 ? 'loan' : 'loans'} found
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

        {/* Search Bar */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 sm:mb-6"
        >
          <div className="relative max-w-xl">
            <input
              type="text"
              placeholder="Search by ID, amount, purpose or username..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-green-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          </div>
        </motion.div>

        {/* Loan Table */}
        <div className="bg-white rounded-xl shadow-sm border border-green-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-green-100">
              <thead className="bg-green-50">
                <tr>
                  <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">ID</th>
                  <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Amount</th>
                  <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Purpose</th>
                  <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Due Date</th>
                  {role === 'admin' && (
                    <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Customer</th>
                  )}
                  <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Status</th>
                  <th className="px-2 sm:px-4 lg:px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Overdue</th>
                  <th className="px-2 sm:px-4 lg:px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-green-100">
                {filteredLoans.map((loan, index) => {
                  // Debug loan data to check for _id issues
                  console.log('Loan data:', { id: loan._id, index, loan });
                  const key = loan._id || `loan-${index}`; // Fallback key if _id is undefined
                  return (
                    <motion.tr
                      key={key}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-green-50 transition-colors"
                    >
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap text-sm font-medium text-gray-900">{loan._id || 'N/A'}</td>
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-500">Rs {loan.amount.toFixed(2)}</td>
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 text-sm text-gray-500">{loan.purpose || 'N/A'}</td>
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-500">
                        {loan.repaymentSchedule[0]?.date ? new Date(loan.repaymentSchedule[0].date).toLocaleDateString() : 'N/A'}
                      </td>
                      {role === 'admin' && (
                        <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-500 flex items-center gap-2">
                          <User className="h-4 w-4 text-green-500" />
                          {loan.userId?.username || 'N/A'}
                        </td>
                      )}
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${statusColors[loan.status]?.border || ''}`}>
                          <span className={`w-2 h-2 rounded-full mr-2 ${statusColors[loan.status]?.dot || 'bg-gray-500'}`} />
                          <div className={`flex items-center gap-1 ${statusColors[loan.status]?.text || 'text-gray-800'}`}>
                            {getStatusIcon(loan.status)}
                            <span>{loan.status.charAt(0).toUpperCase() + loan.status.slice(1)}</span>
                          </div>
                        </span>
                      </td>
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          loan.overdue ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {loan.overdue ? <AlertCircle className="w-3 h-3 mr-1" /> : <CheckCircle className="w-3 h-3 mr-1" />}
                          {loan.overdue ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="px-2 sm:px-4 lg:px-6 py-3 sm:py-4 whitespace-nowrap text-right">
                        <div className="flex flex-wrap gap-1 sm:gap-2 justify-end">
                          {role === 'admin' && loan.status === 'pending' && (
                            <>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleApprove(loan._id)}
                                className="bg-green-500 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs hover:bg-green-600 transition-colors"
                              >
                                Approve
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleReject(loan._id)}
                                className="bg-red-500 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs hover:bg-red-600 transition-colors"
                              >
                                Reject
                              </motion.button>
                            </>
                          )}
                          {role === 'admin' && loan.status === 'active' && (
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleDefault(loan._id)}
                              className="bg-yellow-500 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs hover:bg-yellow-600 transition-colors whitespace-nowrap"
                            >
                              Mark Default
                            </motion.button>
                          )}
                          {role === 'admin' && loan.status === 'default' && (
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleDownloadWarning(loan._id)}
                              className="bg-red-500 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs hover:bg-red-600 transition-colors"
                            >
                              Warning
                            </motion.button>
                          )}
                          {(role === 'customer' && ['pending', 'rejected'].includes(loan.status)) || 
                           (role === 'admin' && ['pending', 'active', 'default'].includes(loan.status)) ? (
                            <>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => navigate(`/update/${loan._id}`)}
                                className="bg-blue-500 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs hover:bg-blue-600 transition-colors flex items-center justify-center gap-1"
                              >
                                <Edit className="w-3 h-3" />
                                Edit
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleDelete(loan._id)}
                                className="bg-red-500 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs hover:bg-red-600 transition-colors flex items-center justify-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </motion.button>
                            </>
                          ) : null}
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => navigate(`/statement/${loan._id}`)}
                            className="bg-blue-500 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs hover:bg-blue-600 transition-colors flex items-center justify-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            Statement
                          </motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary */}
        {filteredLoans.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 sm:mt-6 p-3 sm:p-4 bg-white rounded-lg border border-green-100"
          >
            <p className="text-xs sm:text-sm text-gray-600 text-center sm:text-left">
              Showing {filteredLoans.length} of {loans.length} total loans
            </p>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default LoanList;