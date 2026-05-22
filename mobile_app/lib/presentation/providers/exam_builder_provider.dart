import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/repositories/teacher_repository.dart';

enum QuestionType { mcq, subjective }

class QuestionDraft {
  final QuestionType type;
  final String text;
  final List<String> options; // Only for MCQ
  final int correctOptionIndex; // Only for MCQ
  final int maxMarks; // For both, especially Subjective

  QuestionDraft({
    required this.type,
    required this.text,
    this.options = const ['', '', '', ''],
    this.correctOptionIndex = 0,
    this.maxMarks = 1,
  });

  QuestionDraft copyWith({
    QuestionType? type,
    String? text,
    List<String>? options,
    int? correctOptionIndex,
    int? maxMarks,
  }) {
    return QuestionDraft(
      type: type ?? this.type,
      text: text ?? this.text,
      options: options ?? this.options,
      correctOptionIndex: correctOptionIndex ?? this.correctOptionIndex,
      maxMarks: maxMarks ?? this.maxMarks,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'type': type == QuestionType.mcq ? 'MCQ' : 'SUBJECTIVE',
      'text': text,
      'options': type == QuestionType.mcq ? options : [],
      'correct_option_index': type == QuestionType.mcq ? correctOptionIndex : null,
      'max_marks': maxMarks,
    };
  }
}

class ExamDraft {
  final String title;
  final DateTime? startTime;
  final DateTime? endTime;
  final int durationMinutes;
  final List<QuestionDraft> questions;
  final bool isSaving;
  final String? error;

  ExamDraft({
    this.title = '',
    this.startTime,
    this.endTime,
    this.durationMinutes = 60,
    this.questions = const [],
    this.isSaving = false,
    this.error,
  });

  ExamDraft copyWith({
    String? title,
    DateTime? startTime,
    DateTime? endTime,
    int? durationMinutes,
    List<QuestionDraft>? questions,
    bool? isSaving,
    String? error,
  }) {
    return ExamDraft(
      title: title ?? this.title,
      startTime: startTime ?? this.startTime,
      endTime: endTime ?? this.endTime,
      durationMinutes: durationMinutes ?? this.durationMinutes,
      questions: questions ?? this.questions,
      isSaving: isSaving ?? this.isSaving,
      error: error, // Can be set to null intentionally
    );
  }
}

class ExamBuilderNotifier extends Notifier<ExamDraft> {
  @override
  ExamDraft build() {
    return ExamDraft(questions: [QuestionDraft(type: QuestionType.mcq, text: '')]);
  }

  void setExamDetails(String title, DateTime start, DateTime end, int duration) {
    state = state.copyWith(title: title, startTime: start, endTime: end, durationMinutes: duration);
  }

  void addQuestion() {
    state = state.copyWith(questions: [...state.questions, QuestionDraft(type: QuestionType.mcq, text: '')]);
  }

  void updateQuestion(int index, QuestionDraft updatedQuestion) {
    final newQuestions = List<QuestionDraft>.from(state.questions);
    newQuestions[index] = updatedQuestion;
    state = state.copyWith(questions: newQuestions);
  }

  void removeQuestion(int index) {
    if (state.questions.length > 1) {
      final newQuestions = List<QuestionDraft>.from(state.questions)..removeAt(index);
      state = state.copyWith(questions: newQuestions);
    }
  }

  Future<bool> saveExam(WidgetRef ref) async {
    state = state.copyWith(isSaving: true, error: null);
    try {
      final payload = {
        'title': state.title,
        'start_time': state.startTime?.toIso8601String(),
        'end_time': state.endTime?.toIso8601String(),
        'duration_minutes': state.durationMinutes,
        'questions': state.questions.map((q) => q.toJson()).toList(),
      };
      await ref.read(teacherRepositoryProvider).createFullExam(payload);
      state = state.copyWith(isSaving: false);
      return true;
    } catch (e) {
      state = state.copyWith(isSaving: false, error: e.toString());
      return false;
    }
  }
}

final examBuilderProvider = NotifierProvider<ExamBuilderNotifier, ExamDraft>(() {
  return ExamBuilderNotifier();
});
