import axios from 'axios';

const getBaseUrl = () => {
  const isLocalhost = typeof window !== 'undefined' && 
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  
  if (isLocalhost) {
    return 'http://localhost:5001/api';
  }
  
  // Prevent CORS errors on production if .env.development leaked into the production build
  if (import.meta.env.VITE_API_BASE_URL) {
    const bakedUrl = import.meta.env.VITE_API_BASE_URL;
    if (bakedUrl.includes('localhost') || bakedUrl.includes('127.0.0.1')) {
      return '/api'; // Force relative path since we are NOT on localhost
    }
    return bakedUrl;
  }
  
  return '/api';
};

// Create an Axios instance pointing to our Node backend
const api = axios.create({
  baseURL: getBaseUrl(),
});

// Interceptor to add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor to handle 401 responses globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token is invalid, expired, or user deleted
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
