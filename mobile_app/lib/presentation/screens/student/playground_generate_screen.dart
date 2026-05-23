import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../data/repositories/playground_repository.dart';

class PlaygroundGenerateScreen extends ConsumerStatefulWidget {
  const PlaygroundGenerateScreen({super.key});

  @override
  ConsumerState<PlaygroundGenerateScreen> createState() => _PlaygroundGenerateScreenState();
}

class _PlaygroundGenerateScreenState extends ConsumerState<PlaygroundGenerateScreen> {
  final _topicController = TextEditingController();
  String _difficulty = 'medium';
  int _questionCount = 5;
  bool _isLoading = false;

  Future<void> _generateQuiz() async {
    final topic = _topicController.text.trim();
    if (topic.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Please enter a topic')));
      return;
    }

    setState(() => _isLoading = true);
    try {
      final response = await ref.read(playgroundRepositoryProvider).generatePlaygroundSession(
        topic,
        _difficulty,
        _questionCount,
        'mcq', // simple mcq for now
      );
      
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Quiz Generated Successfully!')));
        Navigator.pop(context);
        // Ideally navigate straight to the active session screen, but returning to dashboard is fine for v1
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed to generate quiz: $e')));
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('AI Playground'),
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Topic', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 8),
            TextField(
              controller: _topicController,
              decoration: InputDecoration(
                hintText: 'e.g. Python List Comprehension, World War II',
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            const SizedBox(height: 24),
            
            const Text('Difficulty', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 8),
            SegmentedButton<String>(
              segments: const [
                ButtonSegment(value: 'easy', label: Text('Easy')),
                ButtonSegment(value: 'medium', label: Text('Medium')),
                ButtonSegment(value: 'hard', label: Text('Hard')),
              ],
              selected: {_difficulty},
              onSelectionChanged: (Set<String> newSelection) {
                setState(() {
                  _difficulty = newSelection.first;
                });
              },
            ),
            const SizedBox(height: 24),

            const Text('Number of Questions', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            Slider(
              value: _questionCount.toDouble(),
              min: 5,
              max: 20,
              divisions: 3,
              label: _questionCount.round().toString(),
              activeColor: AppColors.primary,
              onChanged: (value) {
                setState(() {
                  _questionCount = value.round();
                });
              },
            ),
            Center(child: Text('$_questionCount Questions', style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.secondaryText))),
            
            const SizedBox(height: 48),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.primary,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                onPressed: _isLoading ? null : _generateQuiz,
                child: _isLoading
                    ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : const Text('Generate Custom Quiz', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
