import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Download, FileText, AlertCircle } from 'lucide-react'; // Added AlertCircle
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

const Statement = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [format, setFormat] = useState('pdf');
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    setError('');
    try {
      const res = await axios.get(API_ENDPOINTS.STATEMENT(id, format), {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `loan_statement_${id}.${format}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setError('Failed to download statement: ' + (err.response?.data?.error || err.message));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <motion.div 
      variants={pageVariants} 
      initial="initial" 
      animate="in" 
      exit="out" 
      transition={pageTransition}
      className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div className="max-w-full w-full sm:max-w-md mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6">
          <div className="flex items-center gap-3 mb-4 sm:mb-6">
            <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-green-500" />
            <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-green-700 to-emerald-700 bg-clip-text text-transparent">
              Loan Statement
            </h2>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 bg-red-50 border-l-4 border-red-500 rounded-lg p-3"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <span className="text-red-800 text-sm">{error}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mb-4 sm:mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
              Select Format
            </label>
            <select
              value={format}
              onChange={e => setFormat(e.target.value)}
              className="w-full border-2 border-green-100 rounded-lg p-2 sm:p-3 focus:outline-none focus:ring-2 focus:ring-green-200 focus:border-green-500 transition-all duration-200 bg-white"
            >
              <option value="pdf">PDF</option>
              <option value="csv">CSV</option>
            </select>
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleDownload}
            disabled={downloading}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2 sm:py-3 rounded-lg text-sm sm:text-base font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 transition-all duration-300 shadow-sm ${
              downloading ? 'opacity-75 cursor-not-allowed' : ''
            }`}
          >
            {downloading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Downloading...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Download Statement
              </>
            )}
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate(-1)}
            className="w-full mt-3 sm:mt-4 flex items-center justify-center gap-2 px-4 py-2 sm:py-3 rounded-lg text-sm sm:text-base font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all duration-300"
          >
            Back
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default Statement;