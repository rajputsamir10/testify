import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../data/repositories/teacher_repository.dart';
import '../../providers/teacher_provider.dart';
import 'student_evaluation_screen.dart';

class ExamReviewScreen extends ConsumerStatefulWidget {
  final String examId;
  const ExamReviewScreen({super.key, required this.examId});

  @override
  ConsumerState<ExamReviewScreen> createState() => _ExamReviewScreenState();
}

class _ExamReviewScreenState extends ConsumerState<ExamReviewScreen> {
  bool _isPublishing = false;

  @override
  Widget build(BuildContext context) {
    final attemptsAsync = ref.watch(examAttemptsProvider(widget.examId));

    return Scaffold(
      appBar: AppBar(title: const Text('Review Submissions'), backgroundColor: AppColors.primary, foregroundColor: Colors.white),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(examAttemptsProvider(widget.examId)),
        child: attemptsAsync.when(
          data: (attempts) {
            if (attempts.isEmpty) {
              return const Center(child: Text('No student has submitted this exam yet.'));
            }
            return ListView.builder(
              itemCount: attempts.length,
              itemBuilder: (context, index) {
                final attempt = attempts[index];
                return ListTile(
                  leading: const CircleAvatar(backgroundColor: AppColors.primary, child: Icon(Icons.person, color: Colors.white)),
                  title: Text(attempt['student_name'] ?? 'Unknown Student', style: const TextStyle(fontWeight: FontWeight.bold)),
                  subtitle: Text('Status: ${attempt['status']?.toUpperCase() ?? 'UNKNOWN'}'),
                  trailing: const Icon(Icons.arrow_forward_ios),
                  onTap: () {
                    Navigator.push(context, MaterialPageRoute(builder: (context) => StudentEvaluationScreen(attemptId: attempt['id'].toString())));
                  },
                );
              },
            );
          },
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (err, stack) => Center(child: Text('Error: $err')),
        ),
      ),
      bottomNavigationBar: Padding(
        padding: const EdgeInsets.all(16.0),
        child: ElevatedButton(
          style: ElevatedButton.styleFrom(backgroundColor: AppColors.warning, foregroundColor: Colors.black, padding: const EdgeInsets.symmetric(vertical: 16)),
          onPressed: _isPublishing
              ? null
              : () async {
                  setState(() => _isPublishing = true);
                  try {
                    await ref.read(teacherRepositoryProvider).publishExamResults(widget.examId);
                    if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Results Published to Students!')));
                  } catch (e) {
                    if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: $e')));
                  } finally {
                    if (mounted) setState(() => _isPublishing = false);
                  }
                },
          child: _isPublishing ? const CircularProgressIndicator() : const Text('PUBLISH ALL FINAL RESULTS'),
        ),
      ),
    );
  }
}
