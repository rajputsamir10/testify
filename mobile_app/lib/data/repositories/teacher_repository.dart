import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/api_client.dart';

final teacherRepositoryProvider = Provider<TeacherRepository>((ref) {
  return TeacherRepository(ref.watch(apiClientProvider));
});

class TeacherRepository {
  final Dio _dio;

  TeacherRepository(this._dio);

  Future<List<dynamic>> getExams() async {
    final response = await _dio.get('teacher/exams/');
    if (response.data is Map) {
      return response.data['results'] as List<dynamic>;
    }
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> getProfile() async {
    final response = await _dio.get('teacher/profile/');
    return response.data;
  }

  Future<Map<String, dynamic>> createExam(Map<String, dynamic> examData) async {
    final response = await _dio.post('teacher/exams/', data: examData);
    return response.data;
  }

  Future<List<dynamic>> getAnalytics() async {
    final response = await _dio.get('teacher/students/performance/');
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> createFullExam(Map<String, dynamic> payload) async {
    final response = await _dio.post('teacher/exams/full/', data: payload);
    return response.data;
  }

  Future<Map<String, dynamic>> submitSubjectiveScore(String attemptId, String questionId, int score) async {
    final response = await _dio.post('teacher/evaluations/', data: {
      'attempt_id': attemptId,
      'question_id': questionId,
      'awarded_marks': score,
    });
    return response.data;
  }

  Future<Map<String, dynamic>> publishExamResults(String examId) async {
    final response = await _dio.patch('teacher/exams/$examId/publish-results/');
    return response.data;
  }

  Future<List<dynamic>> getExamAttempts(String examId) async {
    final response = await _dio.get('teacher/exams/$examId/attempts/');
    if (response.data is Map) {
      return response.data['results'];
    }
    return response.data;
  }

  Future<List<dynamic>> getAttemptAnswers(String attemptId) async {
    final response = await _dio.get('teacher/attempts/$attemptId/answers/');
    if (response.data is Map) {
      return response.data['results'];
    }
    return response.data;
  }

  Future<Map<String, dynamic>> evaluateAnswer(String answerId, double marks) async {
    final response = await _dio.patch('teacher/answers/$answerId/evaluate/', data: {
      'marks_awarded': marks,
    });
    return response.data;
  }
}
