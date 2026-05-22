import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/repositories/auth_repository.dart';
import '../../data/api/api_client.dart';
import 'package:jwt_decoder/jwt_decoder.dart';
import 'package:dio/dio.dart';

enum AuthStatus { initial, authenticated, unauthenticated, loading, error, requires2fa }

class AuthState {
  final AuthStatus status;
  final String? role;
  final String? errorMessage;
  final String? userId;

  AuthState({this.status = AuthStatus.initial, this.role, this.errorMessage, this.userId});

  AuthState copyWith({AuthStatus? status, String? role, String? errorMessage, String? userId}) {
    return AuthState(
      status: status ?? this.status,
      role: role ?? this.role,
      errorMessage: errorMessage ?? this.errorMessage,
      userId: userId ?? this.userId,
    );
  }
}

class AuthNotifier extends Notifier<AuthState> {
  @override
  AuthState build() {
    _checkAuthStatus();
    return AuthState();
  }

  Future<void> _checkAuthStatus() async {
    final token = await secureStorage.read(key: 'access_token');
    if (token != null && !JwtDecoder.isExpired(token)) {
      final decodedToken = JwtDecoder.decode(token);
      final role = decodedToken['role'] as String?;
      state = state.copyWith(status: AuthStatus.authenticated, role: role);
    } else {
      state = state.copyWith(status: AuthStatus.unauthenticated);
    }
  }

  Future<void> login(String identifier, String password, String role, {String? godAccessKey}) async {
    state = AuthState(status: AuthStatus.loading);
    try {
      final repository = ref.read(authRepositoryProvider);
      final response = await repository.login(identifier, password, role, godAccessKey: godAccessKey);
      
      if (response['requires_2fa'] == true) {
        state = AuthState(status: AuthStatus.requires2fa, userId: response['user_id']);
        return;
      }

      final accessToken = response['access'];
      final refreshToken = response['refresh'];

      await secureStorage.write(key: 'access_token', value: accessToken);
      await secureStorage.write(key: 'refresh_token', value: refreshToken);
      if (godAccessKey != null) {
        await secureStorage.write(key: 'god_access_key', value: godAccessKey);
      }

      state = state.copyWith(status: AuthStatus.authenticated, role: role);
    } on DioException catch (e) {
      String msg = 'Login failed';
      if (e.response != null && e.response?.data != null) {
        msg = e.response?.data.toString() ?? msg;
      } else {
        msg = e.message ?? msg;
      }
      state = state.copyWith(status: AuthStatus.error, errorMessage: msg);
    } catch (e) {
      state = state.copyWith(status: AuthStatus.error, errorMessage: e.toString());
    }
  }

  Future<void> verify2FALogin(String token) async {
    if (state.userId == null) return;
    state = AuthState(status: AuthStatus.loading);
    try {
      final repository = ref.read(authRepositoryProvider);
      final response = await repository.verify2FALogin(state.userId!, token);
      final accessToken = response['access'];
      final refreshToken = response['refresh'];

      await secureStorage.write(key: 'access_token', value: accessToken);
      await secureStorage.write(key: 'refresh_token', value: refreshToken);
      await secureStorage.write(key: 'user_role', value: response['user']['role']);

      state = AuthState(status: AuthStatus.authenticated, role: response['user']['role']);
    } catch (e) {
      state = AuthState(status: AuthStatus.error, errorMessage: e.toString());
    }
  }

  Future<void> logout() async {
    await secureStorage.deleteAll();
    state = state.copyWith(status: AuthStatus.unauthenticated, role: null);
  }
}

final authProvider = NotifierProvider<AuthNotifier, AuthState>(() {
  return AuthNotifier();
});
