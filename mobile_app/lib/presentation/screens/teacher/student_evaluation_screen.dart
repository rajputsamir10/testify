import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../data/repositories/teacher_repository.dart';
import '../../providers/teacher_provider.dart';

class StudentEvaluationScreen extends ConsumerStatefulWidget {
  final String attemptId;
  const StudentEvaluationScreen({super.key, required this.attemptId});

  @override
  ConsumerState<StudentEvaluationScreen> createState() => _StudentEvaluationScreenState();
}

class _StudentEvaluationScreenState extends ConsumerState<StudentEvaluationScreen> {
  final Map<String, TextEditingController> _scoreControllers = {};
  bool _isSaving = false;

  @override
  void dispose() {
    for (var controller in _scoreControllers.values) {
      controller.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final answersAsync = ref.watch(attemptAnswersProvider(widget.attemptId));

    return Scaffold(
      appBar: AppBar(title: const Text('Evaluate Answers'), backgroundColor: AppColors.primary, foregroundColor: Colors.white),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(attemptAnswersProvider(widget.attemptId)),
        child: answersAsync.when(
          data: (answers) {
            if (answers.isEmpty) {
              return const Center(child: Text('No answers found for this attempt.'));
            }

            return ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: answers.length,
              itemBuilder: (context, index) {
                final answer = answers[index];
                final isEvaluated = answer['is_evaluated'] ?? false;
                final maxMarks = answer['max_marks']?.toString() ?? '0';
                final isMcq = answer['question_type'] == 'mcq';
                
                if (!_scoreControllers.containsKey(answer['id'].toString())) {
                  _scoreControllers[answer['id'].toString()] = TextEditingController(
                    text: answer['marks_awarded']?.toString() ?? '',
                  );
                }

                return Card(
                  margin: const EdgeInsets.only(bottom: 16),
                  child: Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Q${index + 1}: ${answer['question_text']}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                        const SizedBox(height: 8),
                        if (answer['question_type'] == 'mcq' && answer['selected_option'] != null)
                          Text('Selected Option: ${answer['selected_option_text'] ?? answer['selected_option']}', style: const TextStyle(color: AppColors.secondaryText))
                        else if (answer['question_type'] == 'subjective')
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(color: AppColors.secondaryUi, borderRadius: BorderRadius.circular(4)),
                            child: Text(answer['text_answer'] ?? answer['code_answer'] ?? 'No Answer Provided'),
                          ),
                        const SizedBox(height: 16),
                        if (isMcq)
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const Text('Auto-Graded (MCQ)', style: TextStyle(color: AppColors.success, fontWeight: FontWeight.bold)),
                              Text('${answer['marks_awarded']} / $maxMarks Marks', style: const TextStyle(fontWeight: FontWeight.bold)),
                            ],
                          )
                        else
                          Row(
                            children: [
                              Expanded(
                                child: TextField(
                                  controller: _scoreControllers[answer['id'].toString()],
                                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                                  decoration: InputDecoration(
                                    labelText: isEvaluated ? 'Evaluated Marks' : 'Award Marks (0-$maxMarks)',
                                    border: const OutlineInputBorder(),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 16),
                              ElevatedButton(
                                style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white),
                                onPressed: _isSaving ? null : () async {
                                  final marksText = _scoreControllers[answer['id'].toString()]?.text;
                                  if (marksText == null || marksText.isEmpty) return;
                                  
                                  setState(() => _isSaving = true);
                                  try {
                                    await ref.read(teacherRepositoryProvider).evaluateAnswer(answer['id'].toString(), double.parse(marksText));
                                    if (mounted) {
                                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Score Saved!')));
                                      ref.invalidate(attemptAnswersProvider(widget.attemptId));
                                    }
                                  } catch (e) {
                                    if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: $e')));
                                  } finally {
                                    if (mounted) setState(() => _isSaving = false);
                                  }
                                },
                                child: _isSaving ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white)) : const Text('Save Score'),
                              )
                            ],
                          )
                      ],
                    ),
                  ),
                );
              },
            );
          },
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (err, stack) => Center(child: Text('Error: $err')),
        ),
      ),
    );
  }
}
