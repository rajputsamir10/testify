import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/repositories/playground_repository.dart';

final playgroundSessionsProvider = FutureProvider.autoDispose<List<dynamic>>((ref) async {
  final repo = ref.watch(playgroundRepositoryProvider);
  return await repo.getSessions();
});

final playgroundSummaryProvider = FutureProvider.autoDispose<Map<String, dynamic>>((ref) async {
  final repo = ref.watch(playgroundRepositoryProvider);
  return await repo.getSummary();
});

final playgroundSessionDetailProvider = FutureProvider.family.autoDispose<Map<String, dynamic>, String>((ref, sessionId) async {
  final repo = ref.watch(playgroundRepositoryProvider);
  return await repo.getSessionDetail(sessionId);
});
