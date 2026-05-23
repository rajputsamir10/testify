import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/student_provider.dart';
import '../providers/playground_provider.dart';

import 'student/tabs/student_home_tab.dart';
import 'student/tabs/student_exams_tab.dart';
import 'student/tabs/student_results_tab.dart';
import 'student/tabs/student_profile_tab.dart';

class StudentDashboard extends ConsumerStatefulWidget {
  const StudentDashboard({super.key});

  @override
  ConsumerState<StudentDashboard> createState() => _StudentDashboardState();
}

class _StudentDashboardState extends ConsumerState<StudentDashboard> {
  int _currentIndex = 0;

  final List<Widget> _tabs = const [
    StudentHomeTab(),
    StudentExamsTab(),
    StudentResultsTab(),
    StudentProfileTab(),
  ];

  final List<String> _titles = const [
    'Student Dashboard',
    'Upcoming Exams',
    'Recent Results',
    'Profile',
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_titles[_currentIndex], style: const TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(upcomingExamsProvider);
          ref.invalidate(recentResultsProvider);
          ref.invalidate(playgroundSessionsProvider);
        },
        child: _tabs[_currentIndex],
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _currentIndex,
        onTap: (index) {
          setState(() {
            _currentIndex = index;
          });
        },
        type: BottomNavigationBarType.fixed,
        selectedItemColor: AppColors.primary,
        unselectedItemColor: AppColors.secondaryText,
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.dashboard), label: 'Playground'),
          BottomNavigationBarItem(icon: Icon(Icons.event_note), label: 'Exams'),
          BottomNavigationBarItem(icon: Icon(Icons.assessment), label: 'Results'),
          BottomNavigationBarItem(icon: Icon(Icons.person), label: 'Profile'),
        ],
      ),
    );
  }
}
