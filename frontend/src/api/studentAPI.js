import api from './axios'
import { getDeviceFingerprint } from '../utils/security'

export const studentAPI = {
  getAvailableExams: () => api.get('/student/exams/available/'),
  generatePlaygroundQuestions: (payload) => api.post('/student/playground/generate/', payload),
  listPlaygroundSessions: () => api.get('/student/playground/sessions/'),
  getPlaygroundSession: (sessionId) => api.get(`/student/playground/sessions/${sessionId}/`),
  submitPlaygroundSession: (sessionId, payload) => api.post(`/student/playground/sessions/${sessionId}/submit/`, payload),
  getPlaygroundSummary: () => api.get('/student/playground/summary/'),
  startExam: (examId, payload = {}) =>
    api.post(`/student/exams/${examId}/start/`, {
      device_fingerprint: getDeviceFingerprint(),
      terms_agreed: true,
      terms_version: '2.0',
      agreed_at: new Date().toISOString(),
      ...payload,
    }),
  getRemainingTime: (attemptId) => api.get(`/student/attempts/${attemptId}/remaining-time/`),
  getAttemptAnswers: (attemptId) => api.get(`/student/attempts/${attemptId}/answers/`),
  getQuestionOptions: (questionId) => api.get(`/student/questions/${questionId}/options/`),
  updateAnswer: (answerId, payload) => api.put(`/student/answers/${answerId}/`, payload),
  runCodingAnswer: (answerId, payload) => api.post(`/student/answers/${answerId}/run-code/`, payload),
  submitAttempt: (attemptId) => api.post(`/student/attempts/${attemptId}/submit/`),
  autoSubmitAttempt: (attemptId) => api.post(`/student/attempts/${attemptId}/auto-submit/`),
  recordViolation: (attemptId, payload = {}) => api.post(`/student/attempts/${attemptId}/violation/`, payload),
  sendHeartbeat: (attemptId, payload = {}) => api.post(`/student/attempts/${attemptId}/heartbeat/`, payload),
  sendWebRTCSignal: (attemptId, payload = {}) => api.post(`/student/attempts/${attemptId}/webrtc-signal/`, { payload }),
}
