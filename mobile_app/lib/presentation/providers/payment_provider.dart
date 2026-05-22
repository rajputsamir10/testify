import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/repositories/payment_repository.dart';

enum PaymentStatus { initial, loading, success, failure }

class PaymentState {
  final PaymentStatus status;
  final String? errorMessage;
  final Map<String, dynamic>? sessionData;

  PaymentState({this.status = PaymentStatus.initial, this.errorMessage, this.sessionData});
}

class PaymentNotifier extends Notifier<PaymentState> {
  @override
  PaymentState build() {
    return PaymentState();
  }

  Future<void> createSession(String planId) async {
    state = PaymentState(status: PaymentStatus.loading);
    try {
      final data = await ref.read(paymentRepositoryProvider).createSession(planId);
      state = PaymentState(status: PaymentStatus.success, sessionData: data);
    } catch (e) {
      state = PaymentState(status: PaymentStatus.failure, errorMessage: e.toString());
    }
  }

  Future<void> verifyPayment(String orderId) async {
    state = PaymentState(status: PaymentStatus.loading);
    try {
      await ref.read(paymentRepositoryProvider).verifyPayment(orderId);
      state = PaymentState(status: PaymentStatus.success);
    } catch (e) {
      state = PaymentState(status: PaymentStatus.failure, errorMessage: e.toString());
    }
  }
}

final paymentProvider = NotifierProvider<PaymentNotifier, PaymentState>(() {
  return PaymentNotifier();
});
