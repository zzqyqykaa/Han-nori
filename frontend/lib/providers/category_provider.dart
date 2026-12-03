import 'package:flutter/material.dart';
import '../constants/api_constants.dart';
import '../models/category_model.dart';
import '../services/api_service.dart';

class CategoryProvider with ChangeNotifier {
  List<CategoryModel> _categories = [];
  bool _isLoading = false;
  String? _errorMessage;

  List<CategoryModel> get categories => _categories;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  // FETCH ALL CATEGORIES
  Future<void> fetchCategories() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    final response = await ApiService.get(ApiConstants.categories);
    _isLoading = false;

    if (response.success && response.data != null) {
      final List list = response.data;
      _categories = list.map((item) => CategoryModel.fromJson(item)).toList();
      _errorMessage = null;
    } else {
      _errorMessage = response.message;
    }

    notifyListeners();
  }

  // ADD CATEGORY (Admin Only)
  Future<bool> addCategory(String name, String? description, String icon) async {
    _isLoading = true;
    notifyListeners();

    final response = await ApiService.post(ApiConstants.categories, {
      'name': name,
      'description': description,
      'icon': icon,
    });

    _isLoading = false;

    if (response.success) {
      await fetchCategories();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }

  // UPDATE CATEGORY (Admin Only)
  Future<bool> updateCategory(int id, String name, String? description, String icon) async {
    _isLoading = true;
    notifyListeners();

    final response = await ApiService.put('${ApiConstants.categories}/$id', {
      'name': name,
      'description': description,
      'icon': icon,
    });

    _isLoading = false;

    if (response.success) {
      await fetchCategories();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }

  // DELETE CATEGORY (Admin Only)
  Future<bool> deleteCategory(int id) async {
    _isLoading = true;
    notifyListeners();

    final response = await ApiService.delete('${ApiConstants.categories}/$id');
    _isLoading = false;

    if (response.success) {
      _categories.removeWhere((c) => c.id == id);
      notifyListeners();
      return true;
    } else {
      _errorMessage = response.message;
      notifyListeners();
      return false;
    }
  }
}
