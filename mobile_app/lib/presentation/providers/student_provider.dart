import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/repositories/student_repository.dart';

final upcomingExamsProvider = FutureProvider<List<dynamic>>((ref) async {
  return ref.read(studentRepositoryProvider).getUpcomingExams();
});

final recentResultsProvider = FutureProvider<List<dynamic>>((ref) async {
  return ref.read(studentRepositoryProvider).getRecentResults();
});

final studentProfileProvider = FutureProvider.autoDispose<Map<String, dynamic>>((ref) async {
  return ref.watch(studentRepositoryProvider).getProfile();
});

final attemptAnswersProvider = FutureProvider.family<List<dynamic>, String>((ref, attemptId) async {
  return ref.read(studentRepositoryProvider).getAttemptAnswers(attemptId);
});

final questionOptionsProvider = FutureProvider.family<List<dynamic>, String>((ref, questionId) async {
  return ref.read(studentRepositoryProvider).getQuestionOptions(questionId);
});
