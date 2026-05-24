import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/repositories/god_repository.dart';

final godOrganizationsProvider = FutureProvider<List<dynamic>>((ref) async {
  final repository = ref.read(godRepositoryProvider);
  return repository.getOrganizations();
});

final godTransactionsProvider = FutureProvider<List<dynamic>>((ref) async {
  final repository = ref.read(godRepositoryProvider);
  return repository.getTransactions();
});

final godEnterpriseRequestsProvider = FutureProvider<List<dynamic>>((ref) async {
  final repository = ref.read(godRepositoryProvider);
  return repository.getEnterpriseRequests();
});

final godSubscriptionsProvider = FutureProvider<List<dynamic>>((ref) async {
  return ref.read(godRepositoryProvider).getSubscriptions();
});

final godEnterpriseRequestMessagesProvider = FutureProvider.family<List<dynamic>, String>((ref, requestId) async {
  final repository = ref.read(godRepositoryProvider);
  return repository.getEnterpriseRequestMessages(requestId);
});
