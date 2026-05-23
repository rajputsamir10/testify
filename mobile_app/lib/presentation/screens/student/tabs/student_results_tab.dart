import 'package:mobile_app/core/theme/app_theme.dart';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:path_provider/path_provider.dart';
import 'package:open_filex/open_filex.dart';
import '../../../providers/student_provider.dart';
import '../../../../data/repositories/student_repository.dart';

class StudentResultsTab extends ConsumerWidget {
  const StudentResultsTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final recentResults = ref.watch(recentResultsProvider);

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(16.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Recent Results', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          recentResults.when(
            data: (results) => results.isEmpty
                ? const Card(child: Padding(padding: EdgeInsets.all(16.0), child: Text('No recent results available.')))
                : ListView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: results.length,
                    itemBuilder: (context, index) {
                      final result = results[index];
                      final bool isPublished = result['is_published'] ?? false;
                      
                      return Card(
                        elevation: 2,
                        margin: const EdgeInsets.only(bottom: 12),
                        child: ListTile(
                          title: Text(result['exam_title'] ?? 'Exam', style: const TextStyle(fontWeight: FontWeight.bold)),
                          subtitle: isPublished 
                            ? Text('Score: ${result['percentage']}%', style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.success))
                            : const Text('Pending Evaluation', style: TextStyle(fontWeight: FontWeight.bold, color: AppColors.warning)),
                          trailing: isPublished 
                            ? IconButton(
                                icon: const Icon(Icons.download, color: AppColors.primary),
                                onPressed: () async {
                                  try {
                                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Downloading Certificate...')));
                                    final bytes = await ref.read(studentRepositoryProvider).downloadResult(result['id'].toString());
                                    
                                    final dir = await getApplicationDocumentsDirectory();
                                    final file = File('${dir.path}/certificate_${result['id']}.pdf');
                                    await file.writeAsBytes(bytes);
                                    
                                    await OpenFilex.open(file.path);
                                  } catch (e) {
                                    if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Download Failed: $e')));
                                  }
                                },
                              )
                            : null,
                        ),
                      );
                    },
                  ),
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (err, stack) => Text('Error loading results: $err', style: const TextStyle(color: AppColors.error)),
          ),
        ],
      ),
    );
  }
}
