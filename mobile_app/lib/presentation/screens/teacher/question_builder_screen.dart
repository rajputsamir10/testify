import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/exam_builder_provider.dart';

class QuestionBuilderScreen extends ConsumerStatefulWidget {
  const QuestionBuilderScreen({super.key});

  @override
  ConsumerState<QuestionBuilderScreen> createState() => _QuestionBuilderScreenState();
}

class _QuestionBuilderScreenState extends ConsumerState<QuestionBuilderScreen> {
  @override
  Widget build(BuildContext context) {
    final examDraft = ref.watch(examBuilderProvider);
    final notifier = ref.read(examBuilderProvider.notifier);

    return Scaffold(
      appBar: AppBar(title: const Text('Question Builder'), backgroundColor: AppColors.primary, foregroundColor: Colors.white),
      body: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: examDraft.questions.length,
        itemBuilder: (context, index) {
          final question = examDraft.questions[index];
          return Card(
            elevation: 4,
            margin: const EdgeInsets.only(bottom: 24),
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Question ${index + 1}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
                      IconButton(icon: const Icon(Icons.delete, color: AppColors.error), onPressed: () => notifier.removeQuestion(index)),
                    ],
                  ),
                  DropdownButton<QuestionType>(
                    value: question.type,
                    onChanged: (val) {
                      if (val != null) notifier.updateQuestion(index, question.copyWith(type: val));
                    },
                    items: const [
                      DropdownMenuItem(value: QuestionType.mcq, child: Text('Multiple Choice (Auto-Graded)')),
                      DropdownMenuItem(value: QuestionType.subjective, child: Text('Subjective / Essay (Manual Grading)')),
                    ],
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    initialValue: question.text,
                    decoration: const InputDecoration(labelText: 'Question Text', border: OutlineInputBorder()),
                    onChanged: (val) => notifier.updateQuestion(index, question.copyWith(text: val)),
                  ),
                  const SizedBox(height: 16),
                  if (question.type == QuestionType.mcq) ...[
                    const Text('Options', style: TextStyle(fontWeight: FontWeight.bold)),
                    for (int i = 0; i < 4; i++)
                      Row(
                        children: [
                          Radio<int>(
                            value: i,
                            groupValue: question.correctOptionIndex,
                            onChanged: (val) => notifier.updateQuestion(index, question.copyWith(correctOptionIndex: val)),
                          ),
                          Expanded(
                            child: TextFormField(
                              initialValue: question.options[i],
                              decoration: InputDecoration(hintText: 'Option ${String.fromCharCode(65 + i)}'),
                              onChanged: (val) {
                                final newOpts = List<String>.from(question.options);
                                newOpts[i] = val;
                                notifier.updateQuestion(index, question.copyWith(options: newOpts));
                              },
                            ),
                          )
                        ],
                      )
                  ] else ...[
                    TextFormField(
                      initialValue: question.maxMarks.toString(),
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: 'Maximum Marks', border: OutlineInputBorder()),
                      onChanged: (val) => notifier.updateQuestion(index, question.copyWith(maxMarks: int.tryParse(val) ?? 1)),
                    ),
                  ],
                ],
              ),
            ),
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => notifier.addQuestion(),
        icon: const Icon(Icons.add),
        label: const Text('Add Question'),
      ),
      bottomNavigationBar: Padding(
        padding: const EdgeInsets.all(16.0),
        child: ElevatedButton(
          style: ElevatedButton.styleFrom(backgroundColor: AppColors.success, foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 16)),
          onPressed: examDraft.isSaving
              ? null
              : () async {
                  final success = await notifier.saveExam(ref);
                  if (success && mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Exam Created & Published!')));
                    Navigator.popUntil(context, (route) => route.isFirst);
                  } else if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: ${ref.read(examBuilderProvider).error}')));
                  }
                },
          child: examDraft.isSaving ? const CircularProgressIndicator(color: Colors.white) : const Text('Save & Publish Full Exam'),
        ),
      ),
    );
  }
}
