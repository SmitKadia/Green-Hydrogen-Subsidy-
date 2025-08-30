import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, newPassword) => api.post('/auth/reset-password', { token, newPassword }),
};

// User API
export const userAPI = {
  getProfile: () => api.get('/user/profile'),
  updateProfile: (userData) => api.put('/user/profile', userData),
  changePassword: (passwords) => api.put('/user/change-password', passwords),
  deleteAccount: () => api.delete('/user/account'),
};

// KYC API
export const kycAPI = {
  submit: (kycData) => api.post('/kyc/submit', kycData),
  getStatus: () => api.get('/kyc/status'),
  update: (kycData) => api.put('/kyc/update', kycData),
  uploadDocuments: (documents) => api.post('/kyc/upload-documents', documents),
};

// Subsidy API - Updated for automated validation
export const subsidyAPI = {
  // General subsidy application with automated validation
  apply: (subsidyType, formData, documents = {}) => 
    api.post(`/subsidy/${subsidyType}/apply`, { formData, documents }),
  
  // Get all user subsidies
  getAll: () => api.get('/subsidy/all'),
  
  // Get specific subsidy by ID
  getById: (id) => api.get(`/subsidy/${id}`),
  
  // Get subsidies by type
  getByType: (type) => api.get(`/subsidy/type/${type}`),
  
  // Update subsidy application
  update: (id, data) => api.put(`/subsidy/${id}`, data),
  
  // Cancel subsidy application
  cancel: (id) => api.delete(`/subsidy/${id}`),
  
  // Get subsidy statistics
  getStats: () => api.get('/subsidy/stats'),
};

// Specific subsidy type APIs with automated validation
export const hydrogenPlantAPI = {
  apply: (formData) => api.post('/subsidy/hydrogen-plant/apply', formData),
  getStatus: () => api.get('/subsidy/hydrogen-plant/status'),
  getHistory: () => api.get('/subsidy/hydrogen-plant/history'),
};

export const solarEnergyAPI = {
  apply: (formData) => api.post('/subsidy/solar-energy/apply', formData),
  getStatus: () => api.get('/subsidy/solar-energy/status'),
  getHistory: () => api.get('/subsidy/solar-energy/history'),
};

export const evChargingAPI = {
  apply: (formData) => api.post('/subsidy/ev-charging/apply', formData),
  getStatus: () => api.get('/subsidy/ev-charging/status'),
  getHistory: () => api.get('/subsidy/ev-charging/history'),
};

export const wasteToEnergyAPI = {
  apply: (formData) => api.post('/subsidy/waste-to-energy/apply', formData),
  getStatus: () => api.get('/subsidy/waste-to-energy/status'),
  getHistory: () => api.get('/subsidy/waste-to-energy/history'),
};

// Payment API
export const paymentAPI = {
  createOrder: (amount, currency = 'INR') => api.post('/payment/create-order', { amount, currency }),
  verifyPayment: (paymentData) => api.post('/payment/verify', paymentData),
  getPaymentHistory: () => api.get('/payment/history'),
  getPaymentStatus: (paymentId) => api.get(`/payment/status/${paymentId}`),
};

// Notification API
export const notificationAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/mark-all-read'),
  delete: (id) => api.delete(`/notifications/${id}`),
  getUnreadCount: () => api.get('/notifications/unread-count'),
};

// Admin API
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  getSubsidies: () => api.get('/admin/subsidies'),
  updateUserRole: (userId, role) => api.put(`/admin/users/${userId}/role`, { role }),
  approveSubsidy: (subsidyId) => api.put(`/admin/subsidies/${subsidyId}/approve`),
  rejectSubsidy: (subsidyId, reason) => api.put(`/admin/subsidies/${subsidyId}/reject`, { reason }),
};

// System API
export const systemAPI = {
  getStatus: () => api.get('/system/status'),
  getHealth: () => api.get('/system/health'),
  getMetrics: () => api.get('/system/metrics'),
};

// Document validation API
export const documentAPI = {
  validateAadhaar: (document) => api.post('/validate/aadhaar', { document }),
  validatePAN: (document) => api.post('/validate/pan', { document }),
  validateBank: (document) => api.post('/validate/bank', { document }),
  validateDocument: (type, document) => api.post(`/validate/${type}`, { document }),
};

// Utility functions
export const formatCurrency = (amount, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (date) => {
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default api;
