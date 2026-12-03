import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/user_model.dart';

class StorageService {
  static const String _keyToken = 'hannori_auth_token';
  static const String _keyUser = 'hannori_user_data';
  static const String _keyBaseUrl = 'hannori_custom_base_url';

  // Simpan Token
  static Future<bool> saveToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    return await prefs.setString(_keyToken, token);
  }

  // Ambil Token
  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyToken);
  }

  // Simpan User
  static Future<bool> saveUser(UserModel user) async {
    final prefs = await SharedPreferences.getInstance();
    return await prefs.setString(_keyUser, jsonEncode(user.toJson()));
  }

  // Ambil User
  static Future<UserModel?> getUser() async {
    final prefs = await SharedPreferences.getInstance();
    final userStr = prefs.getString(_keyUser);
    if (userStr != null) {
      try {
        final Map<String, dynamic> data = jsonDecode(userStr);
        final token = await getToken();
        return UserModel.fromJson(data, token: token);
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  // Simpan custom base url jika penguji ingin tes via IP Wifi
  static Future<bool> saveCustomBaseUrl(String url) async {
    final prefs = await SharedPreferences.getInstance();
    return await prefs.setString(_keyBaseUrl, url);
  }

  // Ambil custom base url
  static Future<String?> getCustomBaseUrl() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyBaseUrl);
  }

  // Hapus Sesi / Logout
  static Future<void> clearAuth() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_keyToken);
    await prefs.remove(_keyUser);
  }
}
