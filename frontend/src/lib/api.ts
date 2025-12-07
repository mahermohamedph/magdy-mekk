import axios from 'axios';

// Determine API base URL based on environment
const getApiBaseURL = (): string => {
  // In production build, use environment variable or relative path
  if (import.meta.env.PROD) {
    const apiUrl = import.meta.env.VITE_API_URL;
    if (apiUrl) {
      return `${apiUrl}/api`;
    }
    // Fallback: use same origin in production
    return '/api';
  }
  // In development, use proxy (relative path)
  return '/api';
};

const api = axios.create({
  baseURL: getApiBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    // Try to get token from localStorage (direct)
    let token = localStorage.getItem('accessToken');
    
    // If not found, try to get from Zustand persist storage
    if (!token) {
      try {
        const authStorage = localStorage.getItem('auth-storage');
        if (authStorage) {
          const parsed = JSON.parse(authStorage);
          token = parsed?.state?.accessToken;
        }
      } catch (e) {
        console.error('Failed to parse auth-storage:', e);
      }
    }
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Try to get refreshToken from localStorage (direct)
        let refreshToken = localStorage.getItem('refreshToken');
        
        // If not found, try to get from Zustand persist storage
        if (!refreshToken) {
          try {
            const authStorage = localStorage.getItem('auth-storage');
            if (authStorage) {
              const parsed = JSON.parse(authStorage);
              refreshToken = parsed?.state?.refreshToken;
            }
          } catch (e) {
            console.error('Failed to parse auth-storage for refresh:', e);
          }
        }
        
        if (refreshToken) {
          const response = await axios.post('/api/auth/refresh', { refreshToken });
          const { accessToken } = response.data.data;

          // Update both localStorage and Zustand storage
          localStorage.setItem('accessToken', accessToken);
          
          // Update Zustand storage
          try {
            const authStorage = localStorage.getItem('auth-storage');
            if (authStorage) {
              const parsed = JSON.parse(authStorage);
              parsed.state.accessToken = accessToken;
              localStorage.setItem('auth-storage', JSON.stringify(parsed));
            }
          } catch (e) {
            console.error('Failed to update auth-storage:', e);
          }

          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Clear all auth data
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('auth-storage');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;



