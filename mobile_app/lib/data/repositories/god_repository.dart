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

  Future<void> updateEnterpriseRequestStatus(String requestId, String status, {int? quotedPrice}) async {
    final data = <String, dynamic>{'status': status};
    if (quotedPrice != null) data['quoted_price'] = quotedPrice;
    await _dio.patch('god/god-mode/enterprise-requests/$requestId/', data: data);
  }

  Future<List<dynamic>> getEnterpriseRequestMessages(String requestId) async {
    final response = await _dio.get('god/god-mode/enterprise-requests/$requestId/messages/');
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> sendEnterpriseRequestMessage(String requestId, String message) async {
    final response = await _dio.post('god/god-mode/enterprise-requests/$requestId/messages/', data: {
      'message': message,
    });
    return response.data as Map<String, dynamic>;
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
