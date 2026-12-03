import 'package:flutter/material.dart';
import '../constants/api_constants.dart';
import '../models/order_model.dart';
import '../services/api_service.dart';

class OrderProvider with ChangeNotifier {
  List<OrderModel> _myOrders = [];
  List<OrderModel> _allOrders = [];
  OrderModel? _currentOrderDetail;
  bool _isLoading = false;
  String? _errorMessage;

  List<OrderModel> get myOrders => _myOrders;
  List<OrderModel> get allOrders => _allOrders;
  OrderModel? get currentOrderDetail => _currentOrderDetail;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  // BUAT PESANAN (PELANGGAN)
  Future<bool> createOrder({
    required List<Map<String, dynamic>> items,
    required String paymentMethod,
    String? customerNotes,
    String? tableNumber,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final response = await ApiService.post(ApiConstants.orders, {
      'items': items,
      'payment_method': paymentMethod,
      'customer_notes': customerNotes,
      'table_number': tableNumber,
    });

    _isLoading = false;

    if (response.success) {
      await fetchMyOrders();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }

  // AMBIL PESANAN PELANGGAN SENDIRI
  Future<void> fetchMyOrders() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final response = await ApiService.get(ApiConstants.myOrders);
    _isLoading = false;

    if (response.success && response.data != null) {
      final List list = response.data;
      _myOrders = list.map((item) => OrderModel.fromJson(item)).toList();
    } else {
      _errorMessage = response.message;
    }

    notifyListeners();
  }

  // AMBIL SEMUA PESANAN (ADMIN)
  Future<void> fetchAllOrders({String? status, String? search}) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    String url = ApiConstants.orders;
    List<String> params = [];
    if (status != null && status.isNotEmpty) params.add('status=$status');
    if (search != null && search.isNotEmpty) params.add('search=${Uri.encodeComponent(search)}');
    if (params.isNotEmpty) url += '?${params.join('&')}';

    final response = await ApiService.get(url);
    _isLoading = false;

    if (response.success && response.data != null) {
      final List list = response.data;
      _allOrders = list.map((item) => OrderModel.fromJson(item)).toList();
    } else {
      _errorMessage = response.message;
    }

    notifyListeners();
  }

  // AMBIL DETAIL PESANAN
  Future<bool> fetchOrderDetail(int orderId) async {
    _isLoading = true;
    _currentOrderDetail = null;
    notifyListeners();

    final response = await ApiService.get('${ApiConstants.orders}/$orderId');
    _isLoading = false;

    if (response.success && response.data != null) {
      _currentOrderDetail = OrderModel.fromJson(response.data);
      notifyListeners();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }

  // UPDATE STATUS PESANAN (ADMIN)
  Future<bool> updateOrderStatus(int orderId, String status) async {
    _isLoading = true;
    notifyListeners();

    final response = await ApiService.put('${ApiConstants.orders}/$orderId/status', {
      'status': status,
    });

    _isLoading = false;

    if (response.success) {
      await fetchAllOrders();
      if (_currentOrderDetail?.id == orderId) {
        await fetchOrderDetail(orderId);
      }
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }
}
