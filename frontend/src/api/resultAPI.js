import api from './axios'

export const resultAPI = {
  listResults: (params = {}) => api.get('/student/results/', { params }),
  getResult: (id) => api.get(`/student/results/${id}/`),
  getReview: (id) => api.get(`/student/results/${id}/review/`),
  downloadResult: (id, format) =>
    api.get(`/student/results/${id}/download/?format=${format}`, {
      responseType: 'blob',
    }),
}
