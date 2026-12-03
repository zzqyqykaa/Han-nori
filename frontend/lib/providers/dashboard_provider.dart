import 'package:flutter/material.dart';
import '../constants/api_constants.dart';
import '../services/api_service.dart';

class DashboardProvider with ChangeNotifier {
  int _totalProducts = 0;
  int _totalCustomers = 0;
  int _totalOrders = 0;
  int _pendingOrders = 0;
  double _totalRevenue = 0.0;
  List<dynamic> _lowStockProducts = [];
  List<dynamic> _recentOrders = [];
  bool _isLoading = false;
  String? _errorMessage;

  int get totalProducts => _totalProducts;
  int get totalCustomers => _totalCustomers;
  int get totalOrders => _totalOrders;
  int get pendingOrders => _pendingOrders;
  double get totalRevenue => _totalRevenue;
  List<dynamic> get lowStockProducts => _lowStockProducts;
  List<dynamic> get recentOrders => _recentOrders;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  Future<void> fetchStats() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final response = await ApiService.get(ApiConstants.dashboardStats);
    _isLoading = false;

    if (response.success && response.data != null) {
      final data = response.data;
      _totalProducts = data['total_products'] ?? 0;
      _totalCustomers = data['total_customers'] ?? 0;
      _totalOrders = data['total_orders'] ?? 0;
      _pendingOrders = data['pending_orders'] ?? 0;
      _totalRevenue = data['total_revenue'] != null
          ? double.tryParse(data['total_revenue'].toString()) ?? 0.0
          : 0.0;
      _lowStockProducts = data['low_stock_products'] ?? [];
      _recentOrders = data['recent_orders'] ?? [];
    } else {
      _errorMessage = response.message;
    }

    notifyListeners();
  }
}
