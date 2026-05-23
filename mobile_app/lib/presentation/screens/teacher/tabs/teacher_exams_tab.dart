import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../providers/teacher_provider.dart';
import '../exam_review_screen.dart';

class TeacherExamsTab extends ConsumerWidget {
  const TeacherExamsTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final exams = ref.watch(teacherExamsProvider);

    return Scaffold(
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(teacherExamsProvider),
        child: exams.when(
          data: (examList) => examList.isEmpty
              ? const Center(child: Text('No exams created yet.'))
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: examList.length,
                  itemBuilder: (context, index) {
                    final exam = examList[index];
                    return Card(
                      child: ListTile(
                        title: Text(exam['title'] ?? 'Untitled Exam', style: const TextStyle(fontWeight: FontWeight.bold)),
                        subtitle: Text('Status: ${exam['is_published'] == true ? 'Published' : 'Draft'}'),
                        trailing: IconButton(
                          icon: const Icon(Icons.edit, color: AppColors.primary),
                          onPressed: () {
                            Navigator.push(context, MaterialPageRoute(builder: (context) => ExamReviewScreen(examId: exam['id'].toString())));
                          },
                        ),
                      ),
                    );
                  },
                ),
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (err, stack) => Center(child: Text('Error: $err', style: const TextStyle(color: AppColors.error))),
        ),
      ),
    );
  }
}
