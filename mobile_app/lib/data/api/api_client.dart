import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:uuid/uuid.dart';

const secureStorage = FlutterSecureStorage();

Future<String> getDeviceFingerprint() async {
  String? fingerprint = await secureStorage.read(key: 'device_fingerprint');
  if (fingerprint == null) {
    fingerprint = const Uuid().v4();
    await secureStorage.write(key: 'device_fingerprint', value: fingerprint);
  }
  return fingerprint;
}

final apiClientProvider = Provider<Dio>((ref) {
  final dio = Dio(BaseOptions(
    baseUrl: 'https://testifyapp-gvctbqahhegkabc4.eastasia-01.azurewebsites.net/api/',
    connectTimeout: const Duration(seconds: 10),
    receiveTimeout: const Duration(seconds: 10),
  ));

  dio.interceptors.add(InterceptorsWrapper(
    onRequest: (options, handler) async {
      final token = await secureStorage.read(key: 'access_token');
      if (token != null) {
        options.headers['Authorization'] = 'Bearer $token';
      }
      
      final fingerprint = await getDeviceFingerprint();
      options.headers['X-Device-Fingerprint'] = fingerprint;
      
      final godAccessKey = await secureStorage.read(key: 'god_access_key');
      if (godAccessKey != null) {
        options.headers['Cookie'] = 'god_access_key=$godAccessKey';
      }
      
      return handler.next(options);
    },
    onError: (DioException error, handler) async {
      if (error.response?.statusCode == 401) {
        final refreshToken = await secureStorage.read(key: 'refresh_token');
        if (refreshToken != null) {
          try {
            final tokenDio = Dio(BaseOptions(baseUrl: 'https://testifyapp-gvctbqahhegkabc4.eastasia-01.azurewebsites.net/api/'));
            final response = await tokenDio.post('auth/token/refresh/', data: {'refresh': refreshToken});
            
            final newAccessToken = response.data['access'];
            final newRefreshToken = response.data['refresh'];
            
            if (newAccessToken != null) {
              await secureStorage.write(key: 'access_token', value: newAccessToken);
              if (newRefreshToken != null) {
                await secureStorage.write(key: 'refresh_token', value: newRefreshToken);
              }
              
              final opts = error.requestOptions;
              opts.headers['Authorization'] = 'Bearer $newAccessToken';
              
              final retryResponse = await tokenDio.request(
                opts.path,
                options: Options(
                  method: opts.method,
                  headers: opts.headers,
                ),
                data: opts.data,
                queryParameters: opts.queryParameters,
              );
              return handler.resolve(retryResponse);
            }
          } catch (_) {
            return handler.next(error);
          }
        }
      }
      return handler.next(error);
    },
  ));

  return dio;
});
