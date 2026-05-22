import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/repositories/admin_repository.dart';

final adminOrganizationProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  final repository = ref.read(adminRepositoryProvider);
  return repository.getOrganization();
});

final adminDepartmentsProvider = FutureProvider<List<dynamic>>((ref) async {
  return ref.read(adminRepositoryProvider).getDepartments();
});

final adminStatsProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  return ref.read(adminRepositoryProvider).getStats();
});

final adminUsersProvider = FutureProvider<List<dynamic>>((ref) async {
  return ref.read(adminRepositoryProvider).getUsers();
});

final publicPlansProvider = FutureProvider<List<dynamic>>((ref) async {
  return ref.read(adminRepositoryProvider).getPublicPlans();
});
