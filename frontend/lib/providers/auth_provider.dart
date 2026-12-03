import 'package:flutter/material.dart';
import '../constants/api_constants.dart';
import '../models/user_model.dart';
import '../services/api_service.dart';
import '../services/storage_service.dart';

class AuthProvider with ChangeNotifier {
  UserModel? _user;
  String? _token;
  bool _isLoading = false;
  String? _errorMessage;

  UserModel? get user => _user;
  String? get token => _token;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  bool get isAuthenticated => _token != null && _user != null;
  bool get isAdmin => _user?.isAdmin ?? false;

  // Inisialisasi dari Local Storage saat aplikasi dibuka
  Future<void> initAuth() async {
    _isLoading = true;
    notifyListeners();

    // Cek custom base URL
    final customUrl = await StorageService.getCustomBaseUrl();
    if (customUrl != null && customUrl.isNotEmpty) {
      ApiConstants.baseUrl = customUrl;
    }

    _token = await StorageService.getToken();
    _user = await StorageService.getUser();

    if (_token != null) {
      // Verifikasi token dengan endpoint /me
      final response = await ApiService.get(ApiConstants.me);
      if (response.success && response.data != null) {
        final userData = response.data['user'];
        _user = UserModel.fromJson(userData, token: _token);
        await StorageService.saveUser(_user!);
      } else {
        // Token invalid atau kedaluwarsa
        await logout();
      }
    }

    _isLoading = false;
    notifyListeners();
  }

  // LOGIN
  Future<bool> login(String email, String password) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final response = await ApiService.post(ApiConstants.login, {
      'email': email,
      'password': password,
    });

    _isLoading = false;

    if (response.success && response.data != null) {
      final token = response.data['token'];
      final userData = response.data['user'];

      _token = token;
      _user = UserModel.fromJson(userData, token: token);

      await StorageService.saveToken(token);
      await StorageService.saveUser(_user!);

      notifyListeners();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }

  // REGISTER
  Future<bool> register({
    required String name,
    required String email,
    required String password,
    String? phone,
    String? address,
    String? role,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final response = await ApiService.post(ApiConstants.register, {
      'name': name,
      'email': email,
      'password': password,
      'phone': phone,
      'address': address,
      'role': role ?? 'pelanggan',
    });

    _isLoading = false;

    if (response.success && response.data != null) {
      final token = response.data['token'];
      final userData = response.data['user'];

      _token = token;
      _user = UserModel.fromJson(userData, token: token);

      await StorageService.saveToken(token);
      await StorageService.saveUser(_user!);

      notifyListeners();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }

  // UPDATE PROFIL
  Future<bool> updateProfile({required String name, String? phone, String? address}) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final response = await ApiService.put(ApiConstants.profile, {
      'name': name,
      'phone': phone,
      'address': address,
    });

    _isLoading = false;

    if (response.success && response.data != null) {
      final userData = response.data['user'];
      _user = UserModel.fromJson(userData, token: _token);
      await StorageService.saveUser(_user!);
      notifyListeners();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }

  // Ganti IP Server Base URL
  Future<void> setCustomBaseUrl(String url) async {
    ApiConstants.baseUrl = url;
    await StorageService.saveCustomBaseUrl(url);
    notifyListeners();
  }

  // LOGOUT
  Future<void> logout() async {
    _user = null;
    _token = null;
    _errorMessage = null;
    await StorageService.clearAuth();
    notifyListeners();
  }
}
