import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/teacher_provider.dart';
import '../../core/utils/export_service.dart';

class TeacherAnalyticsScreen extends ConsumerWidget {
  const TeacherAnalyticsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final analytics = ref.watch(teacherAnalyticsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Class Analytics'),
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.picture_as_pdf),
            tooltip: 'Export to PDF',
            onPressed: () {
              ExportService.exportToPdf('Class_Report', [
                {'name': 'Alice Smith', 'score': 95, 'status': 'Pass'},
                {'name': 'Bob Jones', 'score': 72, 'status': 'Pass'},
              ]);
            },
          ),
          IconButton(
            icon: const Icon(Icons.table_chart),
            tooltip: 'Export to Excel',
            onPressed: () {
              ExportService.exportToExcel('Class_Report', [
                {'name': 'Alice Smith', 'score': 95, 'status': 'Pass'},
                {'name': 'Bob Jones', 'score': 72, 'status': 'Pass'},
              ]);
            },
          ),
        ],
      ),
      body: analytics.when(
        data: (data) => Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Average Scores by Exam', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
              const SizedBox(height: 32),
              Expanded(
                child: BarChart(
                  BarChartData(
                    alignment: BarChartAlignment.spaceAround,
                    maxY: 100,
                    barTouchData: BarTouchData(enabled: true),
                    titlesData: FlTitlesData(
                      show: true,
                      bottomTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, getTitlesWidget: (value, meta) => Text('Exam ${value.toInt() + 1}'))),
                      leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, reservedSize: 40)),
                      topTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                      rightTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                    ),
                    borderData: FlBorderData(show: false),
                    barGroups: [
                      // Dummy data mapping (should be mapped from `data` in real scenario)
                      BarChartGroupData(x: 0, barRods: [BarChartRodData(toY: 85, color: AppColors.primary, width: 20, borderRadius: BorderRadius.circular(4))]),
                      BarChartGroupData(x: 1, barRods: [BarChartRodData(toY: 70, color: AppColors.primary, width: 20, borderRadius: BorderRadius.circular(4))]),
                      BarChartGroupData(x: 2, barRods: [BarChartRodData(toY: 92, color: AppColors.primary, width: 20, borderRadius: BorderRadius.circular(4))]),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, stack) => Center(child: Text('Error loading charts: $err')),
      ),
    );
  }
}
