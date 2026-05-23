import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/exam_builder_provider.dart';
import 'question_builder_screen.dart';

class CreateExamScreen extends ConsumerStatefulWidget {
  const CreateExamScreen({super.key});

  @override
  ConsumerState<CreateExamScreen> createState() => _CreateExamScreenState();
}

class _CreateExamScreenState extends ConsumerState<CreateExamScreen> {
  final _titleController = TextEditingController();
  final _durationController = TextEditingController(text: '60');
  DateTime? _startTime;
  DateTime? _endTime;

  Future<void> _pickDateTime(bool isStart) async {
    final date = await showDatePicker(
      context: context,
      initialDate: DateTime.now(),
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );
    if (date != null && mounted) {
      final time = await showTimePicker(context: context, initialTime: TimeOfDay.now());
      if (time != null) {
        setState(() {
          final dt = DateTime(date.year, date.month, date.day, time.hour, time.minute);
          if (isStart) {
            _startTime = dt;
          } else {
            _endTime = dt;
          }
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Create Exam Structure'), backgroundColor: AppColors.primary, foregroundColor: Colors.white),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: ListView(
          children: [
            TextField(
              controller: _titleController,
              decoration: const InputDecoration(labelText: 'Exam Title', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _durationController,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Duration (Minutes)', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 24),
            ListTile(
              shape: RoundedRectangleBorder(side: const BorderSide(color: AppColors.secondaryText), borderRadius: BorderRadius.circular(4)),
              title: Text(_startTime == null ? 'Select Start Time' : 'Start: ${_startTime.toString()}'),
              trailing: const Icon(Icons.calendar_today),
              onTap: () => _pickDateTime(true),
            ),
            const SizedBox(height: 16),
            ListTile(
              shape: RoundedRectangleBorder(side: const BorderSide(color: AppColors.secondaryText), borderRadius: BorderRadius.circular(4)),
              title: Text(_endTime == null ? 'Select End Time' : 'End: ${_endTime.toString()}'),
              trailing: const Icon(Icons.calendar_today),
              onTap: () => _pickDateTime(false),
            ),
            const SizedBox(height: 32),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 16)),
              onPressed: () {
                if (_titleController.text.isEmpty || _startTime == null || _endTime == null) {
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Please fill all fields')));
                  return;
                }
                ref.read(examBuilderProvider.notifier).setExamDetails(
                      _titleController.text,
                      _startTime!,
                      _endTime!,
                      int.tryParse(_durationController.text) ?? 60,
                    );
                Navigator.push(context, MaterialPageRoute(builder: (context) => const QuestionBuilderScreen()));
              },
              child: const Text('Next: Build Questions'),
            )
          ],
        ),
      ),
    );
  }
}
