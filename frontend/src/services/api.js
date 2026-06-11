import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response interceptor — handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Force page reload to login route
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

// Investment APIs
export const investmentAPI = {
  create: (data) => api.post('/investments', data),
  getAll: (params) => api.get('/investments', { params }),
  getPlans: () => api.get('/investments/plans'),
};

// Dashboard API
export const dashboardAPI = {
  get: () => api.get('/dashboard'),
};

// Referral APIs
export const referralAPI = {
  getDirect: () => api.get('/referrals/direct'),
  getTree: () => api.get('/referrals/tree'),
  getIncome: (params) => api.get('/referrals/income', { params }),
};

// ROI APIs
export const roiAPI = {
  getHistory: (params) => api.get('/roi/history', { params }),
};

export default api;
