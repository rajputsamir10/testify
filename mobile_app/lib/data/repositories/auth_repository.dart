import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/api_client.dart';

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(ref.watch(apiClientProvider));
});

class AuthRepository {
  final Dio _dio;

  AuthRepository(this._dio);

  Future<Map<String, dynamic>> login(String identifier, String password, String role, {String? godAccessKey}) async {
    String endpoint;
    Map<String, dynamic> payload;

    final fingerprint = await getDeviceFingerprint();

    switch (role) {
      case 'student':
        endpoint = 'auth/student/login/';
        payload = {'roll_number': identifier, 'password': password, 'device_fingerprint': fingerprint, 'force': true};
        break;
      case 'teacher':
        endpoint = 'auth/teacher/login/';
        payload = {'teacher_id': identifier, 'password': password, 'device_fingerprint': fingerprint, 'force': true};
        break;
      case 'admin':
        endpoint = 'auth/admin/login/';
        payload = {'email': identifier, 'password': password, 'device_fingerprint': fingerprint};
        break;
      case 'god':
        endpoint = 'auth/god/login/';
        payload = {'email': identifier, 'password': password, 'access_key': godAccessKey, 'device_fingerprint': fingerprint};
        break;
      default:
        throw Exception('Invalid role specified');
    }

    final response = await _dio.post(endpoint, data: payload);
    return response.data;
  }

  Future<Map<String, dynamic>> verify2FALogin(String userId, String token) async {
    final response = await _dio.post('auth/2fa/login-verify/', data: {
      'user_id': userId,
      'token': token,
    });
    return response.data;
  }

  Future<Map<String, dynamic>> forgotPassword(String identifier) async {
    final response = await _dio.post('auth/forgot-password/', data: {
      'identifier': identifier,
    });
    return response.data;
  }

  Future<Map<String, dynamic>> verifyOTP(String email, String otp) async {
    final response = await _dio.post('auth/verify-otp/', data: {
      'email': email,
      'otp': otp,
    });
    return response.data;
  }

  Future<Map<String, dynamic>> resetPassword(String email, String resetToken, String newPassword) async {
    final response = await _dio.post('auth/reset-password/', data: {
      'email': email,
      'reset_token': resetToken,
      'new_password': newPassword,
    });
    return response.data;
  }
}
