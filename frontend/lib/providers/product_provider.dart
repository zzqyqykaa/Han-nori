import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../constants/api_constants.dart';
import '../models/product_model.dart';
import '../services/api_service.dart';

class ProductProvider with ChangeNotifier {
  List<ProductModel> _products = [];
  bool _isLoading = false;
  String? _errorMessage;
  int? _selectedCategoryId;
  String _searchQuery = '';

  List<ProductModel> get products => _products;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  int? get selectedCategoryId => _selectedCategoryId;
  String get searchQuery => _searchQuery;

  // FETCH PRODUCTS DENGAN FILTER & PENCARIAN
  Future<void> fetchProducts({int? categoryId, String? search}) async {
    _isLoading = true;
    _errorMessage = null;
    if (categoryId != null) _selectedCategoryId = categoryId;
    if (search != null) _searchQuery = search;
    notifyListeners();

    String url = ApiConstants.products;
    List<String> queryParams = [];

    if (_selectedCategoryId != null && _selectedCategoryId! > 0) {
      queryParams.add('category_id=$_selectedCategoryId');
    }
    if (_searchQuery.trim().isNotEmpty) {
      queryParams.add('search=${Uri.encodeComponent(_searchQuery.trim())}');
    }

    if (queryParams.isNotEmpty) {
      url += '?${queryParams.join('&')}';
    }

    final response = await ApiService.get(url);
    _isLoading = false;

    if (response.success && response.data != null) {
      final List list = response.data;
      _products = list.map((item) => ProductModel.fromJson(item)).toList();
      _errorMessage = null;
    } else {
      _errorMessage = response.message;
    }

    notifyListeners();
  }

  // Pilih kategori filter
  void selectCategory(int? categoryId) {
    if (_selectedCategoryId == categoryId) {
      _selectedCategoryId = null; // Unselect filter
    } else {
      _selectedCategoryId = categoryId;
    }
    fetchProducts();
  }

  // Set pencarian
  void search(String query) {
    _searchQuery = query;
    fetchProducts();
  }

  // TAMBAH PRODUK DENGAN UPLOAD GAMBAR (ADMIN)
  Future<bool> addProduct({
    required String name,
    required int categoryId,
    required double price,
    required int stock,
    String? description,
    bool isAvailable = true,
    XFile? imageFile,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final Map<String, String> fields = {
      'name': name,
      'category_id': categoryId.toString(),
      'price': price.toString(),
      'stock': stock.toString(),
      'description': description ?? '',
      'is_available': isAvailable ? '1' : '0',
    };

    final response = await ApiService.multipart(
      url: ApiConstants.products,
      method: 'POST',
      fields: fields,
      imageFile: imageFile,
    );

    _isLoading = false;

    if (response.success) {
      await fetchProducts();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }

  // UPDATE PRODUK (ADMIN)
  Future<bool> updateProduct({
    required int id,
    required String name,
    required int categoryId,
    required double price,
    required int stock,
    String? description,
    bool isAvailable = true,
    XFile? imageFile,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final Map<String, String> fields = {
      'name': name,
      'category_id': categoryId.toString(),
      'price': price.toString(),
      'stock': stock.toString(),
      'description': description ?? '',
      'is_available': isAvailable ? '1' : '0',
    };

    final response = await ApiService.multipart(
      url: '${ApiConstants.products}/$id',
      method: 'PUT',
      fields: fields,
      imageFile: imageFile,
    );

    _isLoading = false;

    if (response.success) {
      await fetchProducts();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }

  // HAPUS PRODUK (ADMIN)
  Future<bool> deleteProduct(int id) async {
    _isLoading = true;
    notifyListeners();

    final response = await ApiService.delete('${ApiConstants.products}/$id');
    _isLoading = false;

    if (response.success) {
      _products.removeWhere((p) => p.id == id);
      notifyListeners();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }
}
