import 'package:mobile_app/core/theme/app_theme.dart';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:camera/camera.dart';
import '../../core/utils/proctoring_service.dart';
import '../providers/student_provider.dart';
import '../../data/repositories/student_repository.dart';
import '../../core/utils/error_handler.dart';
import 'package:flutter_windowmanager/flutter_windowmanager.dart';

class StudentExamScreen extends ConsumerStatefulWidget {
  final String examId;
  const StudentExamScreen({super.key, required this.examId});

  @override
  ConsumerState<StudentExamScreen> createState() => _StudentExamScreenState();
}

class _StudentExamScreenState extends ConsumerState<StudentExamScreen> with WidgetsBindingObserver {
  final ProctoringService _proctoringService = ProctoringService();
  CameraController? _cameraController;
  int _faceCount = 1;
  int _violationCount = 0;
  bool _isRequestingPermissions = true;

  String? _attemptId;
  List<dynamic> _answers = [];
  bool _isLoading = true;
  String? _error;

  final PageController _pageController = PageController();
  final Map<String, TextEditingController> _textControllers = {};
  final Map<String, Map<String, dynamic>> _executionResults = {};

  void _secureScreen() async {
    try {
      await FlutterWindowManager.addFlags(FlutterWindowManager.FLAG_SECURE);
    } catch (_) {}
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _secureScreen();
    _startExam();
  }

  Future<void> _startExam() async {
    try {
      final attemptData = await ref.read(studentRepositoryProvider).startExam(widget.examId);
      final attemptId = attemptData['id'].toString();
      final answersData = await ref.read(studentRepositoryProvider).getAttemptAnswers(attemptId);
      
      if (mounted) {
        setState(() {
          _attemptId = attemptId;
          _answers = answersData;
          _isLoading = false;
        });
        _initializeProctoring();
      }
    } catch (e) {
      if (mounted) setState(() { _error = ErrorHandler.getErrorMessage(e); _isLoading = false; });
    }
  }

  Future<void> _initializeProctoring() async {
    _proctoringService.onFaceCountChanged = (count) {
      if (mounted && _faceCount != count) {
        setState(() => _faceCount = count);
        if (count == 0 || count > 1) {
          _recordViolation('Face detection warning: $count face(s) detected.');
        }
      }
    };
    final controller = await _proctoringService.initializeCamera();
    if (mounted) {
      setState(() {
        _cameraController = controller;
        _isRequestingPermissions = false;
      });
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused || state == AppLifecycleState.inactive) {
      if (!_isRequestingPermissions) {
        _recordViolation('Browser/App tab switched.');
      }
    }
  }

  Future<void> _recordViolation(String reason) async {
    setState(() => _violationCount++);
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text('PROCTORING ALERT: $reason'),
      backgroundColor: AppColors.error,
      duration: const Duration(seconds: 3),
    ));
    if (_attemptId != null) {
      try {
        await ref.read(studentRepositoryProvider).recordViolation(_attemptId!);
      } catch (_) {}
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    try {
      FlutterWindowManager.clearFlags(FlutterWindowManager.FLAG_SECURE);
    } catch (_) {}
    _proctoringService.dispose();
    _pageController.dispose();
    for (var controller in _textControllers.values) {
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> _saveAnswer(String answerId, Map<String, dynamic> payload) async {
    try {
      await ref.read(studentRepositoryProvider).updateAnswer(answerId, payload);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed to save answer: ${ErrorHandler.getErrorMessage(e)}')));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (_error != null) {
      return Scaffold(appBar: AppBar(title: const Text('Error')), body: Center(child: Text(_error!)));
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Taking Exam'),
        backgroundColor: AppColors.error,
        foregroundColor: Colors.white,
        automaticallyImplyLeading: false,
      ),
      body: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            color: AppColors.error.withOpacity(0.2),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(
                      _faceCount == 1 ? Icons.face : Icons.warning,
                      color: _faceCount == 1 ? AppColors.success : AppColors.error,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      _faceCount == 0 ? 'No Face Detected' : (_faceCount > 1 ? 'Multiple Faces Detected' : 'Face Detected'),
                      style: TextStyle(color: _faceCount == 1 ? AppColors.success : AppColors.error, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
                Text('Violations: $_violationCount', style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.error)),
              ],
            ),
          ),
          if (_cameraController != null && _cameraController!.value.isInitialized)
            Align(
              alignment: Alignment.topRight,
              child: Padding(
                padding: const EdgeInsets.all(8.0),
                child: SizedBox(
                  height: 80,
                  width: 80,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(40),
                    child: CameraPreview(_cameraController!),
                  ),
                ),
              ),
            ),
          Expanded(
            child: PageView.builder(
              controller: _pageController,
              itemCount: _answers.length,
              itemBuilder: (context, index) {
                final answer = _answers[index];
                return _buildQuestionCard(answer, index);
              },
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                ElevatedButton(
                  onPressed: () {
                    _pageController.previousPage(duration: const Duration(milliseconds: 300), curve: Curves.easeInOut);
                  },
                  child: const Text('Previous'),
                ),
                ElevatedButton(
                  onPressed: () {
                    _pageController.nextPage(duration: const Duration(milliseconds: 300), curve: Curves.easeInOut);
                  },
                  child: const Text('Next'),
                ),
              ],
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.primary,
        onPressed: () async {
           bool confirm = await showDialog(context: context, builder: (ctx) => AlertDialog(
             title: const Text('Submit Exam?'),
             content: const Text('Are you sure you want to submit? You cannot change answers after this.'),
             actions: [
               TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
               TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Submit')),
             ],
           )) ?? false;
           
           if (confirm && _attemptId != null) {
             ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Submitting...')));
             await ref.read(studentRepositoryProvider).submitAttempt(_attemptId!);
             if (mounted) Navigator.pop(context);
           }
        },
        label: const Text('Submit Exam', style: TextStyle(color: Colors.white)),
        icon: const Icon(Icons.check, color: Colors.white),
      ),
    );
  }

  Widget _buildQuestionCard(Map<String, dynamic> answer, int index) {
    final qType = answer['question_type'];
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Question ${index + 1} of ${_answers.length}', style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.secondaryText)),
          const SizedBox(height: 8),
          Text(answer['question_text'] ?? '', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          if (qType == 'mcq') _buildMcqOptions(answer),
          if (qType == 'subjective') _buildSubjectiveInput(answer),
          if (qType == 'coding') _buildCodingEnvironment(answer),
        ],
      ),
    );
  }

  Widget _buildMcqOptions(Map<String, dynamic> answer) {
    final qId = answer['question'];
    final optionsAsync = ref.watch(questionOptionsProvider(qId.toString()));
    
    return optionsAsync.when(
      data: (options) {
        return Column(
          children: options.map<Widget>((opt) {
            return RadioListTile<String>(
              title: Text(opt['option_text']),
              value: opt['id'].toString(),
              groupValue: answer['selected_option']?.toString(),
              onChanged: (val) {
                setState(() => answer['selected_option'] = val);
                _saveAnswer(answer['id'].toString(), {'selected_option_id': val});
              },
            );
          }).toList(),
        );
      },
      loading: () => const CircularProgressIndicator(),
      error: (err, stack) => Text('Error loading options: $err'),
    );
  }

  Widget _buildSubjectiveInput(Map<String, dynamic> answer) {
    final aId = answer['id'].toString();
    _textControllers[aId] ??= TextEditingController(text: answer['text_answer']);
    
    return TextField(
      controller: _textControllers[aId],
      maxLines: 6,
      decoration: const InputDecoration(
        border: OutlineInputBorder(),
        hintText: 'Type your answer here...',
      ),
      onChanged: (val) {
         // Auto-save on change could be debounced, but for simplicity we save on focus loss or explicit button
         // Actually let's just save it
         _saveAnswer(aId, {'text_answer': val});
      },
    );
  }

  Widget _buildCodingEnvironment(Map<String, dynamic> answer) {
    final aId = answer['id'].toString();
    _textControllers[aId] ??= TextEditingController(text: answer['code_answer']);
    final execResult = _executionResults[aId] ?? answer['execution_result'];
    
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (answer['problem_statement'] != null) ...[
           const Text('Problem Statement', style: TextStyle(fontWeight: FontWeight.bold)),
           Text(answer['problem_statement']),
           const SizedBox(height: 16),
        ],
        Container(
          color: AppColors.primaryText,
          child: TextField(
            controller: _textControllers[aId],
            maxLines: 12,
            style: const TextStyle(color: AppColors.success, fontFamily: 'monospace'),
            decoration: const InputDecoration(
              border: InputBorder.none,
              contentPadding: EdgeInsets.all(12),
              hintText: '# Write your code here',
              hintStyle: TextStyle(color: AppColors.secondaryText),
            ),
            onChanged: (val) => _saveAnswer(aId, {'code_answer': val}),
          ),
        ),
        const SizedBox(height: 16),
        ElevatedButton.icon(
          style: ElevatedButton.styleFrom(backgroundColor: AppColors.success, foregroundColor: Colors.white),
          onPressed: () async {
            ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Executing Code...')));
            try {
              final res = await ref.read(studentRepositoryProvider).runCode(aId, _textControllers[aId]!.text);
              setState(() => _executionResults[aId] = res);
            } catch (e) {
              ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Execution Failed: $e')));
            }
          },
          icon: const Icon(Icons.play_arrow),
          label: const Text('Run Code'),
        ),
        const SizedBox(height: 16),
        if (execResult != null)
           Container(
             padding: const EdgeInsets.all(12),
             color: AppColors.primaryText,
             child: Column(
               crossAxisAlignment: CrossAxisAlignment.start,
               children: [
                 Text('Status: ${execResult['status']}', style: TextStyle(color: execResult['status'] == 'Passed' ? AppColors.success : AppColors.error, fontWeight: FontWeight.bold)),
                 const SizedBox(height: 8),
                 Text('Output:\n${execResult['output'] ?? ''}', style: const TextStyle(color: Colors.white, fontFamily: 'monospace')),
               ],
             ),
           )
      ],
    );
  }
}
