import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, FileText, AlertCircle, Loader2, DollarSign, Clock, CheckCircle } from 'lucide-react';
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

const cardVariants = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  hover: { scale: 1.03, transition: { duration: 0.3 } }
};

const Dashboard = () => {
  const [role, setRole] = useState('');
  const [loans, setLoans] = useState([]);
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
      setRole(decoded.role);
      const endpoint = decoded.role === 'admin' ? `${API_ENDPOINTS.LOANS}?populate=userId` : API_ENDPOINTS.MY_LOANS;
      axios.get(endpoint, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => {
          setLoans(res.data);
          setLoading(false);
        })
        .catch(err => {
          console.error('Error fetching loans:', err);
          setError('Failed to load loans: ' + (err.response?.data?.error || err.message));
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
        className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 flex items-center justify-center p-4"
      >
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-green-600" />
          <span className="text-gray-600 font-medium">Loading dashboard...</span>
        </div>
      </motion.div>
    );
  }

  const totalLoans = loans.length;
  const pendingLoans = loans.filter(loan => loan.status === 'pending').length;
  const activeLoans = loans.filter(loan => loan.status === 'active').length;
  const defaultedLoans = loans.filter(loan => loan.status === 'default').length;
  const overdueLoans = loans.filter(loan => loan.overdue).length;
  const totalLoanAmount = loans.reduce((sum, loan) => sum + loan.amount, 0);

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
            <Users className="w-6 h-6 sm:w-8 sm:h-8 text-green-500" />
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-green-700 via-green-600 to-emerald-700 bg-clip-text text-transparent">
              {role === 'admin' ? 'Admin Dashboard' : 'Customer Dashboard'}
            </h1>
          </div>
          <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">
            {role === 'admin' ? 'Manage loans and repayments' : 'Your loan and account overview'}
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

        {/* Overdue Alert for Admins */}
        <AnimatePresence>
          {role === 'admin' && overdueLoans > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 sm:mb-6 bg-yellow-50 border-l-4 border-yellow-500 rounded-lg p-3 sm:p-4 max-w-2xl mx-auto"
            >
              <div className="flex items-center gap-2 sm:gap-3">
                <AlertCircle className="w-4 sm:w-5 h-4 sm:h-5 text-yellow-500 flex-shrink-0" />
                <span className="text-yellow-800 text-sm sm:text-base">
                  <strong>Overdue Loans Detected!</strong> There are {overdueLoans} loan(s) with overdue payments.{' '}
                  <a href="/loans" className="text-blue-600 hover:underline">Review in Loan Management</a>
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats Cards */}
        <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-${role === 'customer' ? '2' : '3'} lg:grid-cols-${role === 'customer' ? '3' : '4'} xl:grid-cols-${role === 'customer' ? '3' : '5'} mb-6`}>
          {role === 'admin' ? (
            <>
              <motion.div variants={cardVariants} initial="initial" animate="animate" whileHover="hover">
                <div className="bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6 h-full">
                  <div className="flex items-center gap-3">
                    <FileText className="w-6 h-6 text-green-500" />
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900">Total Loans</h3>
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-bold text-green-600">{totalLoans}</p>
                  <p className="text-sm text-gray-600">Loans in the system</p>
                </div>
              </motion.div>
              <motion.div variants={cardVariants} initial="initial" animate="animate" whileHover="hover">
                <div className="bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6 h-full">
                  <div className="flex items-center gap-3">
                    <DollarSign className="w-6 h-6 text-green-500" />
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900">Total Loan Amount</h3>
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-bold text-green-600">Rs {totalLoanAmount.toFixed(2)}</p>
                  <p className="text-sm text-gray-600">Total disbursed amount</p>
                </div>
              </motion.div>
              <motion.div variants={cardVariants} initial="initial" animate="animate" whileHover="hover">
                <div className="bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6 h-full">
                  <div className="flex items-center gap-3">
                    <Clock className="w-6 h-6 text-yellow-500" />
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900">Pending Loans</h3>
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-bold text-yellow-600">{pendingLoans}</p>
                  <p className="text-sm text-gray-600">Loans awaiting approval</p>
                </div>
              </motion.div>
              <motion.div variants={cardVariants} initial="initial" animate="animate" whileHover="hover">
                <div className="bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6 h-full">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-6 h-6 text-green-500" />
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900">Active Loans</h3>
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-bold text-green-600">{activeLoans}</p>
                  <p className="text-sm text-gray-600">Loans currently active</p>
                </div>
              </motion.div>
              <motion.div variants={cardVariants} initial="initial" animate="animate" whileHover="hover">
                <div className="bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6 h-full">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-6 h-6 text-orange-500" />
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900">Defaulted Loans</h3>
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-bold text-orange-600">{defaultedLoans}</p>
                  <p className="text-sm text-gray-600">Loans in default</p>
                  <motion.a
                    href="/loans"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="mt-3 inline-block px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 transition-all duration-300"
                  >
                    Manage Loans
                  </motion.a>
                </div>
              </motion.div>
            </>
          ) : (
            <>
              <motion.div variants={cardVariants} initial="initial" animate="animate" whileHover="hover">
                <div className="bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6 h-full">
                  <div className="flex items-center gap-3">
                    <FileText className="w-6 h-6 text-green-500" />
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900">My Loans</h3>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">View your loan applications and status</p>
                  <motion.a
                    href="/loans"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="mt-3 inline-block px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 transition-all duration-300"
                  >
                    View Loans
                  </motion.a>
                </div>
              </motion.div>
              <motion.div variants={cardVariants} initial="initial" animate="animate" whileHover="hover">
                <div className="bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6 h-full">
                  <div className="flex items-center gap-3">
                    <DollarSign className="w-6 h-6 text-green-500" />
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900">Apply for Loan</h3>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">Submit a new loan application</p>
                  <motion.a
                    href="/apply"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="mt-3 inline-block px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 transition-all duration-300"
                  >
                    Apply Now
                  </motion.a>
                </div>
              </motion.div>
              <motion.div variants={cardVariants} initial="initial" animate="animate" whileHover="hover">
                <div className="bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6 h-full">
                  <div className="flex items-center gap-3">
                    <Users className="w-6 h-6 text-green-500" />
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900">Account Overview</h3>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">View your account details and history</p>
                  <motion.a
                    href="/account"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="mt-3 inline-block px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 transition-all duration-300"
                  >
                    View Account
                  </motion.a>
                </div>
              </motion.div>
            </>
          )}
        </div>

        {/* Customer Summary */}
        {role === 'customer' && loans.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 sm:mt-6 bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6"
          >
            <div className="flex items-center gap-3 mb-4 sm:mb-6">
              <FileText className="w-6 h-6 text-green-500" />
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900">Loan Summary</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-green-50 rounded-lg p-4">
                <p className="text-sm text-gray-600">Total Loan Amount</p>
                <p className="text-xl sm:text-2xl font-bold text-green-600">Rs {totalLoanAmount.toFixed(2)}</p>
              </div>
              <div className="bg-green-50 rounded-lg p-4">
                <p className="text-sm text-gray-600">Active Loans</p>
                <p className="text-xl sm:text-2xl font-bold text-green-600">{activeLoans}</p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default Dashboard;