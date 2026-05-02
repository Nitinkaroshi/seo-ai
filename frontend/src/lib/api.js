import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

// Auth-aware: attaches a JWT if one is stored. Pre-Phase-5 the header is just absent.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('seo_ai_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('seo_ai_token');
      if (!location.pathname.endsWith('/login')) location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export const Projects = {
  list: () => api.get('/projects').then((r) => r.data),
  create: (data) => api.post('/projects', data).then((r) => r.data),
  get: (id) => api.get(`/projects/${id}`).then((r) => r.data),
  analyze: (id) => api.post(`/projects/${id}/analyze`).then((r) => r.data),
  strategy: (id) => api.get(`/projects/${id}/strategy`).then((r) => r.data),
};

export const Opportunities = {
  list: (projectId, params = {}) =>
    api.get(`/projects/${projectId}/opportunities`, { params }).then((r) => r.data),
  get: (projectId, id) =>
    api.get(`/projects/${projectId}/opportunities/${id}`).then((r) => r.data),
  updateStatus: (projectId, id, status) =>
    api.patch(`/projects/${projectId}/opportunities/${id}`, { status }).then((r) => r.data),
  complete: (projectId, id, data = {}) =>
    api.post(`/projects/${projectId}/opportunities/${id}/complete`, data).then((r) => r.data),
};

export const Content = {
  generate: (projectId, opportunityId, kind) =>
    api.post(`/projects/${projectId}/generate-content`, { opportunityId, kind }).then((r) => r.data),
};

export const Billing = {
  status: () => api.get('/billing/status').then((r) => r.data),
  checkout: (plan) => api.post('/billing/checkout', { plan }).then((r) => r.data),
  portal: () => api.post('/billing/portal').then((r) => r.data),
};

export const Auth = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }).then((r) => {
      if (r.data?.token) localStorage.setItem('seo_ai_token', r.data.token);
      return r.data;
    }),
  signup: (email, password, name) =>
    api.post('/auth/signup', { email, password, name }).then((r) => {
      if (r.data?.token) localStorage.setItem('seo_ai_token', r.data.token);
      return r.data;
    }),
  logout: () => localStorage.removeItem('seo_ai_token'),
  isAuthed: () => Boolean(localStorage.getItem('seo_ai_token')),
};

export default api;
