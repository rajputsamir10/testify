import 'package:flutter_cashfree_pg_sdk/api/cfpayment/cfdropcheckoutpayment.dart';
import 'package:flutter_cashfree_pg_sdk/api/cfpaymentcomponents/cfpaymentcomponent.dart';
import 'package:flutter_cashfree_pg_sdk/api/cfpaymentgateway/cfpaymentgatewayservice.dart';
import 'package:flutter_cashfree_pg_sdk/api/cfsession/cfsession.dart';
import 'package:flutter_cashfree_pg_sdk/api/cftheme/cftheme.dart';
import 'package:flutter_cashfree_pg_sdk/api/cferrorresponse/cferrorresponse.dart';
import 'package:flutter_cashfree_pg_sdk/utils/cfenums.dart';
import 'package:flutter/material.dart';

class PaymentService {
  final CFPaymentGatewayService _cfPaymentGatewayService = CFPaymentGatewayService();
  
  void Function(String orderId)? onVerify;
  void Function(CFErrorResponse error)? onError;

  PaymentService() {
    _cfPaymentGatewayService.setCallback(verifyPayment, onErrorCallback);
  }

  void verifyPayment(String orderId) {
    if (onVerify != null) {
      onVerify!(orderId);
    }
  }

  void onErrorCallback(CFErrorResponse error, String orderId) {
    if (onError != null) {
      onError!(error);
    }
  }

  Future<void> triggerPayment(String sessionId, String orderId) async {
    try {
      final session = CFSessionBuilder()
          .setEnvironment(CFEnvironment.PRODUCTION)
          .setOrderId(orderId)
          .setPaymentSessionId(sessionId)
          .build();

      final theme = CFThemeBuilder()
          .setNavigationBarBackgroundColorColor("#1A73E8")
          .setPrimaryFont("Inter")
          .setSecondaryFont("Inter")
          .build();

      final paymentComponent = CFPaymentComponentBuilder()
          .setComponents([
            CFPaymentModes.CARD,
            CFPaymentModes.UPI,
            CFPaymentModes.NETBANKING,
            CFPaymentModes.WALLET,
            CFPaymentModes.PAYLATER,
            CFPaymentModes.EMI
          ])
          .build();

      final payment = CFDropCheckoutPaymentBuilder()
          .setSession(session!)
          .setTheme(theme!)
          .setPaymentComponent(paymentComponent!)
          .build();

      _cfPaymentGatewayService.doPayment(payment);
    } catch (e) {
      debugPrint('Error triggering payment: $e');
    }
  }
}
