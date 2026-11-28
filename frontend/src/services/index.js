import api from './api'

export const authService = {
  login: (username, password) =>
    api.post('/auth/login', { username, password }),

  register: (username, email, password, role = 'user') =>
    api.post('/auth/register', { username, email, password, role }),

  getMe: () => api.get('/auth/me'),
}

export const usersService = {
  list: () => api.get('/users'),
  getById: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.patch(`/users/${id}`, data),
}

export const devicesService = {
  list: () => api.get('/devices'),
  getById: (id) => api.get(`/devices/${id}`),
  create: (data) => api.post('/devices', data),
  update: (id, data) => api.patch(`/devices/${id}`, data),
}

export const resourcesService = {
  list: () => api.get('/resources'),
  getById: (id) => api.get(`/resources/${id}`),
  create: (data) => api.post('/resources', data),
}

export const accessService = {
  requestAccess: (resourceId, deviceId, location) =>
    api.post('/access/request', { resource_id: resourceId, device_id: deviceId, location }),

  listRequests: (params = {}) =>
    api.get('/access/requests', { params }),

  getRequest: (id) => api.get(`/access/requests/${id}`),
}

export const riskService = {
  evaluate: (data) => api.post('/risk/evaluate', data),
  getAssessment: (accessRequestId) => api.get(`/risk/${accessRequestId}`),
}

export const eventsService = {
  list: (params = {}) => api.get('/security-events', { params }),
}

export const policiesService = {
  list: () => api.get('/policies'),
  update: (id, data) => api.patch(`/policies/${id}`, data),
}

export const dashboardService = {
  summary: () => api.get('/dashboard/summary'),
  riskTrends: (days = 7) => api.get('/dashboard/risk-trends', { params: { days } }),
  riskDistribution: () => api.get('/dashboard/risk-distribution'),
}
