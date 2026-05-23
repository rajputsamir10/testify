import 'package:mobile_app/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/auth_provider.dart';

class Verify2FALoginScreen extends ConsumerStatefulWidget {
  const Verify2FALoginScreen({super.key});

  @override
  ConsumerState<Verify2FALoginScreen> createState() => _Verify2FALoginScreenState();
}

class _Verify2FALoginScreenState extends ConsumerState<Verify2FALoginScreen> {
  final _tokenController = TextEditingController();

  @override
  Widget build(BuildContext context) {
    ref.listen<AuthState>(authProvider, (previous, next) {
      if (next.status == AuthStatus.authenticated) {
        Navigator.pop(context); // Go back to login screen so it can handle the success state routing
      } else if (next.status == AuthStatus.error) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(next.errorMessage ?? 'Verification failed')));
      }
    });

    final authState = ref.watch(authProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Two-Factor Authentication')),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Icon(Icons.security, size: 64, color: AppColors.primary),
              const SizedBox(height: 24),
              const Text('Enter Authenticator Code', textAlign: TextAlign.center, style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              const Text('Open your authenticator app and enter the 6-digit code for your account.', textAlign: TextAlign.center, style: TextStyle(color: AppColors.secondaryText)),
              const SizedBox(height: 32),
              TextField(
                controller: _tokenController,
                keyboardType: TextInputType.number,
                maxLength: 6,
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 32, letterSpacing: 8, fontWeight: FontWeight.bold),
                decoration: InputDecoration(
                  counterText: "",
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                ),
              ),
              const SizedBox(height: 24),
              if (authState.status == AuthStatus.loading)
                const Center(child: CircularProgressIndicator())
              else
                ElevatedButton(
                  onPressed: () {
                    if (_tokenController.text.length == 6) {
                      ref.read(authProvider.notifier).verify2FALogin(_tokenController.text);
                    }
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                  ),
                  child: const Text('Verify & Login'),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
