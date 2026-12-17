import api from './axios'

export const adminAPI = {
  getOrganization: () => api.get('/admin/organization/'),
  updateOrganization: (payload) => api.put('/admin/organization/', payload),
  getOrganizationStats: () => api.get('/admin/organization/stats/'),
  getOrganizationPlan: () => api.get('/admin/organization/plan/'),
  getPlanConfig: () => api.get('/admin/organization/plan/'),

  listUsers: () => api.get('/admin/users/'),
  createUser: (payload) => api.post('/admin/users/create/', payload),
  deleteUser: (id) => api.delete(`/admin/users/${id}/`),
  resetUserPassword: (id, newPassword) => api.post(`/admin/users/${id}/reset-password/`, { new_password: newPassword }),

  listDepartments: () => api.get('/admin/departments/'),
  createDepartment: (payload) => api.post('/admin/departments/', payload),
  updateDepartment: (id, payload) => api.put(`/admin/departments/${id}/`, payload),
  deleteDepartment: (id) => api.delete(`/admin/departments/${id}/`),

  listCourses: () => api.get('/admin/courses/'),
  createCourse: (payload) => api.post('/admin/courses/', payload),
  deleteCourse: (id) => api.delete(`/admin/courses/${id}/`),

  // Payments
  getPaymentConfig: () => api.get('/god/payments/config/'),
  createPaymentSession: (planName, returnUrl, enterpriseId = null) => api.post('/god/payments/create-session/', { plan_name: planName, return_url: returnUrl, enterprise_id: enterpriseId }),
  verifyPayment: (orderId) => api.post('/god/payments/verify/', { order_id: orderId }),
  listTransactions: () => api.get('/god/admin/transactions/'),
  submitEnterpriseRequest: (payload) => api.post('/god/admin/enterprise-requests/', payload),
  listEnterpriseRequests: () => api.get('/god/admin/enterprise-requests/'),
  getEnterpriseRequests: () => api.get('/god/admin/enterprise-requests/'),
  cancelEnterpriseRequest: (id) => api.patch(`/god/admin/enterprise-requests/${id}/`, { status: 'CANCELLED' }),
  listEnterpriseRequestMessages: (id) => api.get(`/god/admin/enterprise-requests/${id}/messages/`),
  sendEnterpriseRequestMessage: (id, message) => api.post(`/god/admin/enterprise-requests/${id}/messages/`, { message }),
  
  listExams: () => api.get('/teacher/exams/'),
  deleteExam: (id) => api.delete(`/teacher/exams/${id}/`),

  // Testify OS & Daily Station Keys
  getDailyStationKey: () => api.get('/admin/organization/daily-station-key/'),
  regenerateDailyStationKey: () => api.post('/admin/organization/daily-station-key/'),
  downloadTestifyOS: () => api.get('/admin/organization/download-iso/'),
  verifyStationKey: (stationKey) => api.post('/station/verify-key/', { station_key: stationKey }),

  // Option C Hybrid: Ed25519 Station Attestation
  listStations: () => api.get('/admin/stations/'),
  enrollStation: (payload) => api.post('/admin/stations/enroll/', payload),
  approveStation: (stationId) => api.post(`/admin/stations/${stationId}/approve/`),
  revokeStation: (stationId) => api.post(`/admin/stations/${stationId}/revoke/`),
  registerEphemeralStation: (payload) => api.post('/station/register-ephemeral/', payload),
  getStationStatus: (stationId) => api.get(`/station/status/${stationId}/`),
}
