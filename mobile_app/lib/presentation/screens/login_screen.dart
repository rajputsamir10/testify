import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/auth_provider.dart';
import 'student_dashboard.dart';
import 'teacher_dashboard.dart';
import 'admin_dashboard.dart';
import 'god_dashboard.dart';
import 'verify_2fa_login_screen.dart';
import 'forgot_password_screen.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _identifierController = TextEditingController();
  final _passwordController = TextEditingController();
  final _accessKeyController = TextEditingController();
  String _selectedRole = 'student';

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);

    ref.listen(authProvider, (previous, next) {
      if (next.status == AuthStatus.authenticated) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Logged in as ${next.role}')));
        Widget dashboard;
        if (next.role == 'student') dashboard = const StudentDashboard();
        else if (next.role == 'teacher') dashboard = const TeacherDashboard();
        else if (next.role == 'admin') dashboard = const AdminDashboard();
        else if (next.role == 'god') dashboard = const GodDashboard();
        else dashboard = const LoginScreen(); // Fallback

        Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => dashboard));
      } else if (next.status == AuthStatus.requires2fa) {
        Navigator.push(context, MaterialPageRoute(builder: (_) => const Verify2FALoginScreen()));
      } else if (next.status == AuthStatus.error) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(next.errorMessage ?? 'Login failed')));
      }
    });

    return Scaffold(
      backgroundColor: AppColors.background,
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(32.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Icon(Icons.school, size: 80, color: AppColors.primary),
              const SizedBox(height: 16),
              const Text('Testify Mobile', textAlign: TextAlign.center, style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold, color: AppColors.primary)),
              const SizedBox(height: 48),
              TextField(
                controller: _identifierController,
                keyboardType: _selectedRole == 'admin' || _selectedRole == 'god' ? TextInputType.emailAddress : TextInputType.text,
                decoration: InputDecoration(
                  labelText: _selectedRole == 'student' 
                      ? 'Roll Number' 
                      : _selectedRole == 'teacher' 
                          ? 'Teacher ID' 
                          : 'Email Address',
                  prefixIcon: Icon(
                    _selectedRole == 'student' 
                        ? Icons.badge 
                        : _selectedRole == 'teacher' 
                            ? Icons.assignment_ind 
                            : Icons.email
                  ),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                ),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _passwordController,
                obscureText: true,
                decoration: InputDecoration(
                  labelText: 'Password',
                  prefixIcon: const Icon(Icons.lock),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                ),
              ),
              if (_selectedRole == 'god') ...[
                const SizedBox(height: 16),
                TextField(
                  controller: _accessKeyController,
                  obscureText: true,
                  decoration: InputDecoration(
                    labelText: 'God Access Key',
                    prefixIcon: const Icon(Icons.vpn_key),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                  ),
                ),
              ],
              const SizedBox(height: 16),
              DropdownButtonFormField<String>(
                value: _selectedRole,
                decoration: InputDecoration(
                  labelText: 'Role',
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                ),
                items: const [
                  DropdownMenuItem(value: 'student', child: Text('Student')),
                  DropdownMenuItem(value: 'teacher', child: Text('Teacher')),
                  DropdownMenuItem(value: 'admin', child: Text('Organization Admin')),
                  DropdownMenuItem(value: 'god', child: Text('God (Superadmin)')),
                ],
                onChanged: (val) => setState(() => _selectedRole = val!),
              ),
              const SizedBox(height: 32),
              if (authState.status == AuthStatus.loading)
                const Center(child: CircularProgressIndicator())
              else
                ElevatedButton(
                  onPressed: () {
                    ref.read(authProvider.notifier).login(
                      _identifierController.text, 
                      _passwordController.text, 
                      _selectedRole,
                      godAccessKey: _selectedRole == 'god' ? _accessKeyController.text : null,
                    );
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                  ),
                  child: const Text('Login securely', style: TextStyle(fontSize: 18)),
                ),
              const SizedBox(height: 16),
              TextButton(
                onPressed: () {
                  Navigator.push(context, MaterialPageRoute(builder: (_) => const ForgotPasswordScreen()));
                },
                child: const Text('Forgot password?', style: TextStyle(color: AppColors.primary, fontWeight: FontWeight.bold)),
              )
            ],
          ),
        ),
      ),
    );
  }
}
