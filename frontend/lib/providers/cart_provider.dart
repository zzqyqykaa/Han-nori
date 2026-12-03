import 'package:flutter/material.dart';
import '../models/cart_item_model.dart';
import '../models/product_model.dart';

class CartProvider with ChangeNotifier {
  final Map<int, CartItemModel> _items = {};
  String _paymentMethod = 'Cash / Tunai';
  String _tableNumber = '';
  String _customerNotes = '';

  Map<int, CartItemModel> get items => _items;
  List<CartItemModel> get itemList => _items.values.toList();
  String get paymentMethod => _paymentMethod;
  String get tableNumber => _tableNumber;
  String get customerNotes => _customerNotes;

  int get totalItemCount {
    int count = 0;
    _items.forEach((key, item) {
      count += item.quantity;
    });
    return count;
  }

  double get totalAmount {
    double total = 0.0;
    _items.forEach((key, item) {
      total += item.subtotal;
    });
    return total;
  }

  bool get isEmpty => _items.isEmpty;

  void setPaymentMethod(String method) {
    _paymentMethod = method;
    notifyListeners();
  }

  void setTableNumber(String table) {
    _tableNumber = table;
    notifyListeners();
  }

  void setCustomerNotes(String notes) {
    _customerNotes = notes;
    notifyListeners();
  }

  // Tambah item ke keranjang
  void addItem(ProductModel product, {int quantity = 1}) {
    if (_items.containsKey(product.id)) {
      _items[product.id]!.quantity += quantity;
    } else {
      _items[product.id] = CartItemModel(product: product, quantity: quantity);
    }
    notifyListeners();
  }

  // Tambah kuantitas (+1)
  void increment(int productId) {
    if (_items.containsKey(productId)) {
      if (_items[productId]!.quantity < _items[productId]!.product.stock) {
        _items[productId]!.quantity += 1;
        notifyListeners();
      }
    }
  }

  // Kurang kuantitas (-1)
  void decrement(int productId) {
    if (_items.containsKey(productId)) {
      if (_items[productId]!.quantity > 1) {
        _items[productId]!.quantity -= 1;
      } else {
        _items.remove(productId);
      }
      notifyListeners();
    }
  }

  // Hapus item dari keranjang
  void removeItem(int productId) {
    _items.remove(productId);
    notifyListeners();
  }

  // Kosongkan keranjang
  void clear() {
    _items.clear();
    _tableNumber = '';
    _customerNotes = '';
    notifyListeners();
  }
}
