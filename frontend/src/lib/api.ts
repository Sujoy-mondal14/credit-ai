import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Auth interceptor
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data: { email: string; password: string; name: string; role?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

// Documents
export const documentAPI = {
  upload: (formData: FormData) =>
    api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: () => api.get('/documents/list'),
  get: (companyId: string) => api.get(`/documents/${companyId}`),
};

// Analysis
export const analysisAPI = {
  analyze: (companyId: string) => api.post(`/analysis/analyze/${companyId}`),
  results: (companyId: string) => api.get(`/analysis/results/${companyId}`),
};

// Risk
export const riskAPI = {
  score: (companyId: string) => api.post(`/risk/score/${companyId}`),
  get: (companyId: string) => api.get(`/risk/score/${companyId}`),
};

// CAM
export const camAPI = {
  generate: (companyId: string) => api.post(`/cam/generate/${companyId}`),
  download: (reportId: string) =>
    api.get(`/cam/download/${reportId}`, { responseType: 'blob' }),
  list: (companyId: string) => api.get(`/cam/list/${companyId}`),
};

// Chat
export const chatAPI = {
  ask: (data: { question: string; companyId: string }) =>
    api.post('/chat/ask', data),
};

export default api;
