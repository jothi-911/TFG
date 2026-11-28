import axios from 'axios';
import { useAppStore } from '@/config/store';

const getBaseUrl = () => {
  const isLocalhost = typeof window !== 'undefined' && 
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  
  if (isLocalhost) {
    return 'http://localhost:5001/api';
  }
  
  if (import.meta.env.VITE_API_BASE_URL) {
    const bakedUrl = import.meta.env.VITE_API_BASE_URL;
    if (bakedUrl.includes('localhost') || bakedUrl.includes('127.0.0.1')) {
      return '/api';
    }
    return bakedUrl;
  }
  
  return '/api';
};

export const apiClient = axios.create({
  baseURL: getBaseUrl(),
  timeout: 10000,
});

apiClient.interceptors.request.use((config) => {
  const token = useAppStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAppStore.getState().setToken(null);
      // Optional: Redirect to login or handle unauthorized
    }
    return Promise.reject(error);
  }
);
