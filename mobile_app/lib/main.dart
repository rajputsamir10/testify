import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:workmanager/workmanager.dart';
import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'core/utils/notification_service.dart';
import 'core/theme/app_theme.dart';
import 'presentation/screens/login_screen.dart';
import 'presentation/screens/student_dashboard.dart';
import 'presentation/screens/teacher_dashboard.dart';
import 'presentation/screens/admin_dashboard.dart';
import 'presentation/screens/god_dashboard.dart';
import 'presentation/screens/maintenance_screen.dart';
import 'presentation/providers/auth_provider.dart';
import 'presentation/providers/system_provider.dart';

@pragma('vm:entry-point')
void callbackDispatcher() {
  Workmanager().executeTask((task, inputData) async {
    try {
      const secureStorage = FlutterSecureStorage();
      final token = await secureStorage.read(key: 'access_token');
      if (token == null) return Future.value(true);

      final dio = Dio(BaseOptions(baseUrl: 'https://testifyapp-gvctbqahhegkabc4.eastasia-01.azurewebsites.net/api/'));
      final response = await dio.get(
        'notifications/unread-count/',
        options: Options(headers: {'Authorization': 'Bearer $token'}),
      );

      final currentCount = response.data['unread_count'] as int;
      // Use secure storage instead of SharedPreferences (no extra dep needed)
      final lastCountStr = await secureStorage.read(key: 'last_unread_count');
      final lastCount = int.tryParse(lastCountStr ?? '0') ?? 0;

      if (currentCount > lastCount) {
        await NotificationService().init();
        await NotificationService().showNotification(
          title: 'New Notification',
          body: 'You have ${currentCount - lastCount} new alerts in Testify!',
        );
      }
      await secureStorage.write(key: 'last_unread_count', value: currentCount.toString());
    } catch (e) {
      // Background task failed, ignore silently
    }
    return Future.value(true);
  });
}

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await NotificationService().init();
  Workmanager().initialize(callbackDispatcher, isInDebugMode: false);
  Workmanager().registerPeriodicTask(
    "1",
    "fetchNotifications",
    frequency: const Duration(minutes: 15),
  );
  runApp(const ProviderScope(child: TestifyApp()));
}

class TestifyApp extends ConsumerWidget {
  const TestifyApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final systemStatusAsync = ref.watch(systemStatusProvider);
    final authState = ref.watch(authProvider);

    return systemStatusAsync.when(
      loading: () => MaterialApp(
        theme: AppTheme.themeData,
        home: const Scaffold(body: Center(child: CircularProgressIndicator())),
      ),
      error: (e, st) => MaterialApp(
        theme: AppTheme.themeData,
        home: const Scaffold(body: Center(child: Text('Initialization Error'))),
      ),
      data: (statusData) {
        final isMaintenance = statusData['maintenance_mode'] == true;
        final message = statusData['message'] ?? 'Under Maintenance';

        if (isMaintenance && authState.role != 'god') {
          return MaterialApp(
            title: 'Testify Mobile',
            debugShowCheckedModeBanner: false,
            theme: AppTheme.themeData,
            home: MaintenanceScreen(message: message),
          );
        }

        Widget homeWidget = const LoginScreen();
        if (authState.status == AuthStatus.authenticated) {
          if (authState.role == 'student') {
            homeWidget = const StudentDashboard();
          } else if (authState.role == 'teacher') {
            homeWidget = const TeacherDashboard();
          } else if (authState.role == 'admin') {
            homeWidget = const AdminDashboard();
          } else if (authState.role == 'god') {
            homeWidget = const GodDashboard();
          }
        }

        return MaterialApp(
          title: 'Testify Mobile',
          debugShowCheckedModeBanner: false,
          theme: AppTheme.themeData,
          home: homeWidget,
        );
      },
    );
  }
}
