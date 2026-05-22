import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/api_client.dart';

final playgroundRepositoryProvider = Provider<PlaygroundRepository>((ref) {
  return PlaygroundRepository(ref.watch(apiClientProvider));
});

class PlaygroundRepository {
  final Dio _dio;

  PlaygroundRepository(this._dio);

  Future<Map<String, dynamic>> generatePlaygroundSession(String topic, String difficulty, int count, String type) async {
    final response = await _dio.post('student/playground/generate/', data: {
      'topic': topic,
      'difficulty': difficulty,
      'question_count': count,
      'question_type': type,
    });
    return response.data;
  }

  Future<List<dynamic>> getSessions() async {
    final response = await _dio.get('student/playground/sessions/');
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> getSessionDetail(String sessionId) async {
    final response = await _dio.get('student/playground/sessions/$sessionId/');
    return response.data;
  }

  Future<void> submitSession(String sessionId) async {
    await _dio.post('student/playground/sessions/$sessionId/submit/');
  }

  Future<Map<String, dynamic>> getSummary() async {
    final response = await _dio.get('student/playground/summary/');
    return response.data;
  }
}
