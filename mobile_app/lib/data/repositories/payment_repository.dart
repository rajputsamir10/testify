import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../api/api_client.dart';

final paymentRepositoryProvider = Provider<PaymentRepository>((ref) {
  return PaymentRepository(ref.watch(apiClientProvider));
});

class PaymentRepository {
  final Dio _dio;

  PaymentRepository(this._dio);

  Future<Map<String, dynamic>> createSession(String planId) async {
    final response = await _dio.post('god/payments/create-session/', data: {
      'plan_id': planId,
    });
    return response.data;
  }

  Future<Map<String, dynamic>> verifyPayment(String orderId) async {
    final response = await _dio.post('god/payments/verify/', data: {
      'order_id': orderId,
    });
    return response.data;
  }
}
