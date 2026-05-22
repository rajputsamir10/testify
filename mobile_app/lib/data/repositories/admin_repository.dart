import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/api_client.dart';

final adminRepositoryProvider = Provider<AdminRepository>((ref) {
  return AdminRepository(ref.watch(apiClientProvider));
});

class AdminRepository {
  final Dio _dio;

  AdminRepository(this._dio);

  Future<Map<String, dynamic>> getOrganization() async {
    final response = await _dio.get('admin/organization/');
    return response.data;
  }

  Future<Map<String, dynamic>> updateOrganization(Map<String, dynamic> data) async {
    final response = await _dio.patch('admin/organization/', data: data);
    return response.data;
  }

  Future<Map<String, dynamic>> getStats() async {
    final response = await _dio.get('admin/organization/stats/');
    return response.data;
  }

  Future<void> deleteUser(String userId) async {
    await _dio.delete('admin/users/$userId/');
  }

  Future<Map<String, dynamic>> updateDepartment(String id, String name, String code) async {
    final response = await _dio.patch('admin/departments/$id/', data: {
      'name': name,
      'code': code,
    });
    return response.data;
  }

  Future<void> deleteDepartment(String id) async {
    await _dio.delete('admin/departments/$id/');
  }

  Future<void> deleteCourse(String id) async {
    await _dio.delete('admin/courses/$id/');
  }

  Future<List<dynamic>> getPublicPlans() async {
    final response = await _dio.get('god/public/plans/');
    if (response.data is Map) {
      return response.data['results'];
    }
    return response.data;
  }

  Future<void> submitEnterpriseRequest(Map<String, dynamic> data) async {
    await _dio.post('admin/enterprise-requests/', data: data);
  }

  Future<List<dynamic>> getDepartments() async {
    final response = await _dio.get('admin/departments/');
    if (response.data is Map) {
      return response.data['results'];
    }
    return response.data;
  }

  Future<Map<String, dynamic>> createDepartment(Map<String, dynamic> data) async {
    final response = await _dio.post('admin/departments/', data: data);
    return response.data;
  }

  Future<Map<String, dynamic>> createCourse(Map<String, dynamic> data) async {
    final response = await _dio.post('admin/courses/', data: data);
    return response.data;
  }

  Future<List<dynamic>> getUsers() async {
    final response = await _dio.get('admin/users/');
    if (response.data is Map) {
      return response.data['results'];
    }
    return response.data;
  }

  Future<Map<String, dynamic>> createUser(Map<String, dynamic> data) async {
    final response = await _dio.post('admin/users/', data: data);
    return response.data;
  }
}
