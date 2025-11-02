const API_BASE_URL = 'http://localhost:5000';

export const API_ENDPOINTS = {
  LOGIN: `${API_BASE_URL}/api/auth/login`,
  REGISTER: `${API_BASE_URL}/api/auth/register`,
  REPAYMENTS: '/api/repayments',
  LOANS: `${API_BASE_URL}/api/loans`,
  MY_LOANS: `${API_BASE_URL}/api/loans/my-loans`,
  APPLY_LOAN: `${API_BASE_URL}/api/loans/apply`,
  APPROVE_LOAN: (id) => `${API_BASE_URL}/api/loans/${id}/approve`,
  REJECT_LOAN: (id) => `${API_BASE_URL}/api/loans/${id}/reject`,
  DEFAULT_LOAN: (id) => `${API_BASE_URL}/api/loans/${id}/default`,
  STATEMENT: (id, format = 'pdf') => `${API_BASE_URL}/api/loans/${id}/statement?format=${format}`,
  WARNING: (id) => `${API_BASE_URL}/api/loans/${id}/warning`,
  NOTIFICATIONS: `${API_BASE_URL}/api/notifications`,
  MARK_NOTIFICATION_READ: (id) => `${API_BASE_URL}/api/notifications/${id}/read`,
  UPDATE_LOAN: (id) => `${API_BASE_URL}/api/loans/${id}`,
  DELETE_LOAN: (id) => `${API_BASE_URL}/api/loans/${id}`,
};