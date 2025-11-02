import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import io from 'socket.io-client';
import { Outlet } from 'react-router-dom';
import { Home, List, Bell, LogOut, FileText, X } from 'lucide-react';
import { API_ENDPOINTS } from '../api';

const socket = io('http://localhost:5000'); // Adjust for production

const Layout = () => {
  const [role, setRole] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token && location.pathname !== '/' && location.pathname !== '/register') {
      navigate('/');
      return;
    }
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setRole(decoded.role);

        socket.emit('join', decoded.id);

        socket.on('notification', (notif) => {
          setUnreadCount(prev => prev + 1);
          const audio = new Audio('/notification.mp3');
          audio.play().catch(err => console.error('Audio play error:', err));
        });

        axios.get(API_ENDPOINTS.NOTIFICATIONS, {
          headers: { Authorization: `Bearer ${token}` }
        })
          .then(res => {
            const unread = res.data.filter(n => !n.read).length;
            setUnreadCount(unread);
          })
          .catch(err => console.error(err));
      } catch (error) {
        console.error('Invalid token:', error);
        localStorage.removeItem('token');
        navigate('/');
      }
    }

    return () => {
      socket.off('notification');
    };
  }, [navigate, location.pathname]);

  const showNavbar = location.pathname !== '/' && location.pathname !== '/register';

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {showNavbar && (
        <nav className="bg-primary-green text-white shadow-lg sticky top-0 z-10 rounded-b-lg">
          <div className="max-w-full mx-auto px-2 sm:px-4 lg:px-6 flex justify-between items-center py-3">
            <div className="flex items-center space-x-3">
              {role === 'admin' && (
                <button
                  className="lg:hidden text-white focus:outline-none"
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              )}
              <a href="/dashboard" className="font-bold text-xl sm:text-2xl flex items-center hover:opacity-80 transition">
                <span className="mr-2">📊</span> Loan Management System
              </a>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              {role === 'customer' && (
                <>
                  <a href="/dashboard" className="flex items-center hover:bg-white/10 px-2 sm:px-3 py-1 rounded-md transition text-sm sm:text-base">
                    <Home className="mr-2 h-4 w-4 sm:h-5 sm:w-5" /> Home
                  </a>
                  <a href="/apply" className="hover:bg-white/10 px-2 sm:px-3 py-1 rounded-md transition text-sm sm:text-base">Apply for Loan</a>
                </>
              )}
              {role && (
                <a href="/loans" className="hover:bg-white/10 px-2 sm:px-3 py-1 rounded-md transition text-sm sm:text-base">
                  {role === 'admin' ? 'All Loans' : 'My Loans'}
                </a>
              )}
              {role && (
                <a href="/notifications" className="relative hover:bg-white/10 px-2 sm:px-3 py-1 rounded-md transition">
                  <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">
                      {unreadCount}
                    </span>
                  )}
                </a>
              )}
              {role && (
                <button 
                  onClick={() => { localStorage.removeItem('token'); navigate('/'); }} 
                  className="hover:bg-white/10 px-2 sm:px-3 py-1 rounded-md transition text-sm sm:text-base flex items-center"
                >
                  <LogOut className="mr-2 h-4 w-4 sm:h-5 sm:w-5" /> Logout
                </button>
              )}
            </div>
          </div>
        </nav>
      )}
      <div className="flex flex-1">
        {showNavbar && role === 'admin' && (
          <div className={`bg-primary-green text-white w-64 flex-shrink-0 p-4 shadow-lg fixed inset-y-0 left-0 z-30 overflow-y-auto transition-transform duration-300 ease-in-out lg:static lg:z-auto ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 rounded-r-lg`}>
            <div className="flex justify-between items-center mb-4 sm:mb-6">
              <h4 className="text-lg sm:text-xl font-bold">Admin Menu</h4>
              <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-white">
                <X className="h-6 w-6" />
              </button>
            </div>
            <ul className="space-y-2 sm:space-y-3">
              <li>
                <a 
                  href="/dashboard" 
                  className={`flex items-center px-3 py-2 rounded-md transition text-sm sm:text-base ${location.pathname === '/dashboard' ? 'bg-white/20' : 'hover:bg-white/10'}`}
                >
                  <Home className="mr-2 h-4 w-4 sm:h-5 sm:w-5" /> Dashboard
                </a>
              </li>
              <li>
                <a 
                  href="/loans" 
                  className={`flex items-center px-3 py-2 rounded-md transition text-sm sm:text-base ${location.pathname === '/loans' ? 'bg-white/20' : 'hover:bg-white/10'}`}
                >
                  <List className="mr-2 h-4 w-4 sm:h-5 sm:w-5" /> All Loans
                </a>
              </li>
              <li>
                <a 
                  href="/repaymentHistory" 
                  className={`flex items-center px-3 py-2 rounded-md transition text-sm sm:text-base ${location.pathname === '/repayments' ? 'bg-white/20' : 'hover:bg-white/10'}`}
                >
                  <FileText className="mr-2 h-4 w-4 sm:h-5 sm:w-5" /> Repayment History
                </a>
              </li>
              <li>
                <a 
                  href="/notifications" 
                  className={`flex items-center px-3 py-2 rounded-md transition text-sm sm:text-base ${location.pathname === '/notifications' ? 'bg-white/20' : 'hover:bg-white/10'}`}
                >
                  <Bell className="mr-2 h-4 w-4 sm:h-5 sm:w-5" /> Notifications
                </a>
              </li>
              <li>
                <button 
                  onClick={() => { localStorage.removeItem('token'); navigate('/'); }} 
                  className="flex items-center px-3 py-2 rounded-md hover:bg-white/10 w-full text-left transition text-sm sm:text-base"
                >
                  <LogOut className="mr-2 h-4 w-4 sm:h-5 sm:w-5" /> Logout
                </button>
              </li>
            </ul>
          </div>
        )}
        {showNavbar && role === 'admin' && isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-black opacity-60 z-20 lg:hidden" 
            onClick={() => setIsSidebarOpen(false)} 
          />
        )}
        <main className="flex-1 px-2 sm:px-4 lg:px-6 py-4 sm:py-6">
          <Outlet />
        </main>
      </div>
      <footer className="bg-gray-800 text-white py-3">
        <div className="max-w-full mx-auto px-2 sm:px-4 lg:px-6 text-center text-sm sm:text-base">
          &copy; {new Date().getFullYear()} Loan Management System. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default Layout;