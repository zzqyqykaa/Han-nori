import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';

class ApiConstants {
  // Port default express backend
  static const int port = 5000;

  // Auto-detect base host based on platform
  static String get defaultBaseUrl {
    if (kIsWeb) {
      return 'http://localhost:$port';
    } else if (Platform.isAndroid) {
      // 10.0.2.2 connects from Android emulator to host machine localhost
      return 'http://10.0.2.2:$port';
    } else {
      // Windows desktop, macOS, Linux
      return 'http://localhost:$port';
    }
  }

  // Active base URL (can be customized at runtime if testing physical device)
  static String baseUrl = defaultBaseUrl;

  // Endpoint routes
  static String get login => '$baseUrl/api/auth/login';
  static String get register => '$baseUrl/api/auth/register';
  static String get me => '$baseUrl/api/auth/me';
  static String get profile => '$baseUrl/api/auth/profile';

  static String get categories => '$baseUrl/api/categories';
  static String get products => '$baseUrl/api/products';
  static String get orders => '$baseUrl/api/orders';
  static String get myOrders => '$baseUrl/api/orders/my-orders';
  static String get dashboardStats => '$baseUrl/api/dashboard/stats';

  // Helper untuk gambar produk
  static String resolveImageUrl(String? rawUrl) {
    if (rawUrl == null || rawUrl.isEmpty) {
      return '';
    }
    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
      // Jika url localhost tapi sedang di android emulator, ganti localhost dengan 10.0.2.2
      if (!kIsWeb && Platform.isAndroid && rawUrl.contains('localhost:5000')) {
        return rawUrl.replaceAll('localhost:5000', '10.0.2.2:5000');
      }
      return rawUrl;
    }
    // Jika hanya filename
    return '$baseUrl/uploads/products/$rawUrl';
  }
}
