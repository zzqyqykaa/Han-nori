import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';
import 'package:http_parser/http_parser.dart';
import 'storage_service.dart';

class ApiResponse {
  final bool success;
  final String message;
  final dynamic data;
  final int statusCode;

  ApiResponse({
    required this.success,
    required this.message,
    this.data,
    required this.statusCode,
  });
}

class ApiService {
  // Helper mendapatkan header standar + token jika ada
  static Future<Map<String, String>> _getHeaders({bool isMultipart = false}) async {
    final token = await StorageService.getToken();
    final Map<String, String> headers = {
      'Accept': 'application/json',
    };

    if (!isMultipart) {
      headers['Content-Type'] = 'application/json';
    }

    if (token != null && token.isNotEmpty) {
      headers['Authorization'] = 'Bearer $token';
    }

    return headers;
  }

  // GET Request
  static Future<ApiResponse> get(String url) async {
    try {
      final headers = await _getHeaders();
      final response = await http.get(Uri.parse(url), headers: headers);
      return _handleResponse(response);
    } catch (e) {
      return ApiResponse(
        success: false,
        message: 'Gagal terhubung ke server backend: ${e.toString()}',
        statusCode: 500,
      );
    }
  }

  // POST Request
  static Future<ApiResponse> post(String url, Map<String, dynamic> body) async {
    try {
      final headers = await _getHeaders();
      final response = await http.post(
        Uri.parse(url),
        headers: headers,
        body: jsonEncode(body),
      );
      return _handleResponse(response);
    } catch (e) {
      return ApiResponse(
        success: false,
        message: 'Gagal terhubung ke server backend: ${e.toString()}',
        statusCode: 500,
      );
    }
  }

  // PUT Request
  static Future<ApiResponse> put(String url, Map<String, dynamic> body) async {
    try {
      final headers = await _getHeaders();
      final response = await http.put(
        Uri.parse(url),
        headers: headers,
        body: jsonEncode(body),
      );
      return _handleResponse(response);
    } catch (e) {
      return ApiResponse(
        success: false,
        message: 'Gagal terhubung ke server backend: ${e.toString()}',
        statusCode: 500,
      );
    }
  }

  // DELETE Request
  static Future<ApiResponse> delete(String url) async {
    try {
      final headers = await _getHeaders();
      final response = await http.delete(Uri.parse(url), headers: headers);
      return _handleResponse(response);
    } catch (e) {
      return ApiResponse(
        success: false,
        message: 'Gagal terhubung ke server backend: ${e.toString()}',
        statusCode: 500,
      );
    }
  }

  // MULTIPART Request (Upload Gambar Menu)
  static Future<ApiResponse> multipart({
    required String url,
    required String method, // 'POST' or 'PUT'
    required Map<String, String> fields,
    XFile? imageFile,
    String fileFieldName = 'image',
  }) async {
    try {
      final uri = Uri.parse(url);
      final request = http.MultipartRequest(method, uri);

      // Tambahkan headers (Authorization)
      final headers = await _getHeaders(isMultipart: true);
      request.headers.addAll(headers);

      // Tambahkan fields teks
      request.fields.addAll(fields);

      // Tambahkan file gambar jika ada
      if (imageFile != null) {
        final bytes = await imageFile.readAsBytes();
        final ext = imageFile.name.split('.').last.toLowerCase();
        MediaType mediaType;
        if (ext == 'png') {
          mediaType = MediaType('image', 'png');
        } else if (ext == 'webp') {
          mediaType = MediaType('image', 'webp');
        } else {
          mediaType = MediaType('image', 'jpeg');
        }

        final multipartFile = http.MultipartFile.fromBytes(
          fileFieldName,
          bytes,
          filename: imageFile.name,
          contentType: mediaType,
        );
        request.files.add(multipartFile);
      }

      final streamedResponse = await request.send();
      final response = await http.Response.fromStream(streamedResponse);
      return _handleResponse(response);
    } catch (e) {
      return ApiResponse(
        success: false,
        message: 'Gagal mengunggah data/gambar ke server: ${e.toString()}',
        statusCode: 500,
      );
    }
  }

  // Parser respon HTTP
  static ApiResponse _handleResponse(http.Response response) {
    try {
      final decoded = jsonDecode(response.body);
      final bool isSuccess = response.statusCode >= 200 && response.statusCode < 300;

      String message = '';
      if (decoded is Map<String, dynamic>) {
        message = decoded['message'] ?? (isSuccess ? 'Operasi berhasil.' : 'Terjadi kesalahan.');
      } else {
        message = isSuccess ? 'Operasi berhasil.' : 'Terjadi kesalahan.';
      }

      return ApiResponse(
        success: isSuccess && (decoded is Map && decoded['success'] != null ? decoded['success'] == true : true),
        message: message,
        data: decoded is Map ? decoded['data'] : decoded,
        statusCode: response.statusCode,
      );
    } catch (e) {
      return ApiResponse(
        success: false,
        message: 'Respon server tidak valid (${response.statusCode}): ${response.body}',
        statusCode: response.statusCode,
      );
    }
  }
}
