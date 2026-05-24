import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile_app/presentation/providers/auth_provider.dart';
import 'package:mobile_app/presentation/screens/login_screen.dart';
import 'package:mobile_app/presentation/providers/student_provider.dart';

class StudentProfileTab extends ConsumerWidget {
  const StudentProfileTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profileAsync = ref.watch(studentProfileProvider);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          const SizedBox(height: 24),
          const CircleAvatar(
            radius: 50,
            backgroundColor: AppColors.primary,
            child: Icon(Icons.person, size: 50, color: Colors.white),
          ),
          const SizedBox(height: 16),
          
          profileAsync.when(
            data: (profile) {
              return Column(
                children: [
                  Text(profile['full_name'] ?? 'Student', style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  Text(profile['email'] ?? 'No email provided', style: const TextStyle(fontSize: 16, color: AppColors.secondaryText)),
                  const SizedBox(height: 4),
                  Text('Roll No: ${profile['roll_number'] ?? 'N/A'}', style: const TextStyle(fontSize: 16, color: AppColors.secondaryText)),
                  const SizedBox(height: 4),
                  Text('${profile['department_name'] ?? 'N/A'} • ${profile['course_name'] ?? 'N/A'} • Batch: ${profile['batch_year'] ?? 'N/A'}', style: const TextStyle(fontSize: 14, color: AppColors.secondaryText)),
                ],
              );
            },
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (err, stack) => Text('Error loading profile: $err', style: const TextStyle(color: AppColors.error)),
          ),
          
          const SizedBox(height: 48),
          
          ListTile(
            leading: const Icon(Icons.security),
            title: const Text('Change Password'),
            trailing: const Icon(Icons.arrow_forward_ios, size: 16),
            onTap: () {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Coming soon')));
            },
          ),
          const Divider(),
          
          ListTile(
            leading: const Icon(Icons.logout, color: AppColors.error),
            title: const Text('Logout', style: TextStyle(color: AppColors.error, fontWeight: FontWeight.bold)),
            onTap: () {
              ref.read(authProvider.notifier).logout();
              Navigator.pushAndRemoveUntil(
                context,
                MaterialPageRoute(builder: (_) => LoginScreen()),
                (route) => false,
              );
            },
          ),
        ],
      ),
    );
  }
}
