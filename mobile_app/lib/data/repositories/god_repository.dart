import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/api_client.dart';

final godRepositoryProvider = Provider<GodRepository>((ref) {
  return GodRepository(ref.watch(apiClientProvider));
});

class GodRepository {
  final Dio _dio;

  GodRepository(this._dio);

  Future<List<dynamic>> getOrganizations() async {
    final response = await _dio.get('god/organizations/');
    if (response.data is Map) {
      return response.data['results'];
    }
    return response.data;
  }

  Future<List<dynamic>> getTransactions() async {
    final response = await _dio.get('god/god-mode/transactions/');
    if (response.data is Map) {
      return response.data['results'];
    }
    return response.data;
  }

  Future<List<dynamic>> getEnterpriseRequests() async {
    final response = await _dio.get('god/god-mode/enterprise-requests/');
    if (response.data is Map) {
      return response.data['results'];
    }
    return response.data;
  }

  Future<void> upgradeOrganizationPlan(String orgId, String planName) async {
    await _dio.patch('god/organizations/$orgId/plan/', data: {
      'plan': planName,
    });
  }

  Future<void> fulfillEnterpriseRequest(String requestId) async {
    await _dio.patch('god/god-mode/enterprise-requests/$requestId/', data: {
      'status': 'FULFILLED',
    });
  }

  Future<List<dynamic>> getSubscriptions() async {
    final response = await _dio.get('subscriptions/plans/');
    return response.data as List<dynamic>;
  }

  Future<void> setMaintenanceMode(bool enabled, String message) async {
    await _dio.patch('god/god-mode/maintenance/', data: {
      'enabled': enabled,
      'message': message,
    });
  }
}
