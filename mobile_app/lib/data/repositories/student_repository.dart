import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/api_client.dart';

final studentRepositoryProvider = Provider<StudentRepository>((ref) {
  return StudentRepository(ref.watch(apiClientProvider));
});

class StudentRepository {
  final Dio _dio;

  StudentRepository(this._dio);

  Future<Map<String, dynamic>> getProfile() async {
    final response = await _dio.get('student/profile/');
    return response.data;
  }

  Future<List<dynamic>> getUpcomingExams() async {
    final response = await _dio.get('student/exams/available/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getRecentResults() async {
    final response = await _dio.get('student/results/');
    if (response.data is Map) {
      return response.data['results'];
    }
    return response.data;
  }

  Future<Map<String, dynamic>> startExam(String examId) async {
    final response = await _dio.post('student/exams/$examId/start/');
    return response.data;
  }

  Future<List<dynamic>> getAttemptAnswers(String attemptId) async {
    final response = await _dio.get('student/attempts/$attemptId/answers/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getQuestionOptions(String questionId) async {
    final response = await _dio.get('student/questions/$questionId/options/');
    return response.data as List<dynamic>;
  }

  Future<void> updateAnswer(String answerId, Map<String, dynamic> payload) async {
    await _dio.put('student/answers/$answerId/', data: payload);
  }

  Future<Map<String, dynamic>> runCode(String answerId, String code) async {
    final response = await _dio.post('student/answers/$answerId/run-code/', data: {'code': code});
    return response.data;
  }

  Future<void> submitAttempt(String attemptId) async {
    await _dio.post('student/attempts/$attemptId/submit/');
  }

  Future<void> recordViolation(String attemptId) async {
    await _dio.post('student/attempts/$attemptId/violation/');
  }

  Future<List<int>> downloadResult(String resultId) async {
    final response = await _dio.get(
      'student/results/$resultId/download/',
      queryParameters: {'format': 'pdf'},
      options: Options(responseType: ResponseType.bytes),
    );
    return response.data;
  }
}
