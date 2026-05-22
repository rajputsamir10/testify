import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../data/api/api_client.dart';

final systemStatusProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  final dio = ref.read(apiClientProvider);
  try {
    final response = await dio.get('god/public/status/');
    return response.data as Map<String, dynamic>;
  } catch (e) {
    // If backend is entirely down, we assume maintenance or error
    return {'maintenance_mode': true, 'message': 'Unable to reach the server.'};
  }
});
