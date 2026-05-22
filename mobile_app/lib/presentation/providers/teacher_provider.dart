import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/repositories/teacher_repository.dart';

final teacherProfileProvider = FutureProvider.autoDispose<Map<String, dynamic>>((ref) async {
  return ref.read(teacherRepositoryProvider).getProfile();
});

final teacherExamsProvider = FutureProvider<List<dynamic>>((ref) async {
  return ref.read(teacherRepositoryProvider).getExams();
});

final examAttemptsProvider = FutureProvider.family<List<dynamic>, String>((ref, examId) async {
  return ref.read(teacherRepositoryProvider).getExamAttempts(examId);
});

final attemptAnswersProvider = FutureProvider.family<List<dynamic>, String>((ref, attemptId) async {
  return ref.read(teacherRepositoryProvider).getAttemptAnswers(attemptId);
});

final teacherAnalyticsProvider = FutureProvider<List<dynamic>>((ref) async {
  return ref.read(teacherRepositoryProvider).getAnalytics();
});
