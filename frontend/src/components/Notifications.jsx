import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import io from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { API_ENDPOINTS } from '../api';

const socket = io('http://localhost:5000'); // Adjust for production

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

const notificationVariants = {
  initial: { opacity: 0, x: -20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 20 }
};

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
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
      socket.emit('join', decoded.id);

      axios.get(API_ENDPOINTS.NOTIFICATIONS, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => {
          setNotifications(res.data);
          setLoading(false);
        })
        .catch(err => {
          console.error(err);
          setError('Failed to load notifications: ' + (err.response?.data?.error || err.message));
          setLoading(false);
        });

      socket.on('notification', (notif) => {
        setNotifications(prev => [notif, ...prev]);
        const audio = new Audio('/notification.mp3');
        audio.play().catch(err => console.error('Audio play error:', err));
      });
    } catch (error) {
      console.error('Invalid token:', error);
      localStorage.removeItem('token');
      navigate('/');
    }

    return () => {
      socket.off('notification');
    };
  }, [navigate]);

  const handleMarkRead = async (id) => {
    const token = localStorage.getItem('token');
    try {
      await axios.put(API_ENDPOINTS.MARK_NOTIFICATION_READ(id), {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to mark notification as read: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleMarkAllRead = async () => {
    const token = localStorage.getItem('token');
    try {
      for (const notif of notifications.filter(n => !n.read)) {
        await axios.put(API_ENDPOINTS.MARK_NOTIFICATION_READ(notif._id), {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to mark all notifications as read: ' + (err.response?.data?.error || err.message));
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
          <span className="text-gray-600 font-medium">Loading notifications...</span>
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
            <Bell className="w-6 h-6 sm:w-8 sm:h-8 text-green-500" />
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-green-700 via-green-600 to-emerald-700 bg-clip-text text-transparent">
              Notifications
            </h1>
          </div>
          <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">
            {notifications.length} {notifications.length === 1 ? 'notification' : 'notifications'} found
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

        {/* Notification List */}
        <div className="bg-white rounded-xl shadow-sm border border-green-100 p-4 sm:p-6">
          <div className="flex justify-between items-center mb-4 sm:mb-6">
            <h3 className="text-lg sm:text-xl font-semibold text-gray-900">
              All Notifications
            </h3>
            {notifications.some(n => !n.read) && (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleMarkAllRead}
                className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 transition-all duration-300"
              >
                <CheckCircle className="w-4 h-4" />
                Mark All as Read
              </motion.button>
            )}
          </div>

          {notifications.length > 0 ? (
            <ul className="space-y-3 sm:space-y-4">
              <AnimatePresence>
                {notifications.map((notif, index) => (
                  <motion.li
                    key={notif._id}
                    variants={notificationVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ delay: index * 0.05 }}
                    className={`p-3 sm:p-4 rounded-lg border transition-all duration-200 ${
                      notif.read 
                        ? 'bg-gray-50 border-gray-200 text-gray-600' 
                        : 'bg-green-50 border-green-200 text-gray-900 font-medium'
                    } hover:bg-green-100 cursor-pointer`}
                    onClick={() => !notif.read && handleMarkRead(notif._id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        <Bell className={`w-5 h-5 sm:w-6 sm:h-6 ${notif.read ? 'text-gray-400' : 'text-green-500'}`} />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm sm:text-base">{notif.message.replace(/\$/g, 'Rs')}</p>
                        <p className="text-xs sm:text-sm text-gray-400 mt-1">
                          {new Date(notif.createdAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          })}
                        </p>
                      </div>
                      {!notif.read && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkRead(notif._id);
                          }}
                          className="text-xs sm:text-sm text-green-600 hover:text-green-700"
                        >
                          Mark as Read
                        </motion.button>
                      )}
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          ) : (
            <div className="text-center py-8">
              <Bell className="w-12 h-12 text-green-300 mx-auto" />
              <p className="text-gray-500 mt-2 text-sm sm:text-base">No notifications available.</p>
            </div>
          )}
        </div>

        {/* Summary */}
        {notifications.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 sm:mt-6 p-3 sm:p-4 bg-white rounded-lg border border-green-100"
          >
            <p className="text-xs sm:text-sm text-gray-600 text-center sm:text-left">
              Showing {notifications.length} {notifications.length === 1 ? 'notification' : 'notifications'}
              {notifications.some(n => !n.read) && 
                ` (${notifications.filter(n => !n.read).length} unread)`}
            </p>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default Notifications;