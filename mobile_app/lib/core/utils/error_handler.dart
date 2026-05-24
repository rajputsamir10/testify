import 'package:dio/dio.dart';

class ErrorHandler {
  static String getErrorMessage(dynamic error) {
    if (error is DioException) {
      if (error.response != null && error.response?.data != null) {
        final data = error.response?.data;
        if (data is Map<String, dynamic>) {
          List<String> errorMessages = [];
          
          data.forEach((key, value) {
            String fieldName = _formatFieldName(key);
            if (value is List) {
              for (var msg in value) {
                errorMessages.add('$fieldName: $msg');
              }
            } else if (value is String) {
              errorMessages.add(key == 'error' || key == 'detail' ? value : '$fieldName: $value');
            } else {
              errorMessages.add('$fieldName: $value');
            }
          });
          
          if (errorMessages.isNotEmpty) {
            return errorMessages.join('\n');
          }
        }
        return data.toString();
      } else {
        return error.message ?? 'An unknown network error occurred';
      }
    }
    return error.toString();
  }

  static String _formatFieldName(String key) {
    if (key == 'non_field_errors' || key == 'error' || key == 'detail') return '';
    return key.split('_').map((word) {
      if (word.isEmpty) return '';
      return word[0].toUpperCase() + word.substring(1);
    }).join(' ');
  }
}
