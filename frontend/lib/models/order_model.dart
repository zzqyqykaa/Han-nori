class OrderItemModel {
  final int id;
  final int orderId;
  final int productId;
  final String productName;
  final double price;
  final int quantity;
  final double subtotal;
  final String? imageUrl;
  final String? categoryName;

  OrderItemModel({
    required this.id,
    required this.orderId,
    required this.productId,
    required this.productName,
    required this.price,
    required this.quantity,
    required this.subtotal,
    this.imageUrl,
    this.categoryName,
  });

  factory OrderItemModel.fromJson(Map<String, dynamic> json) {
    return OrderItemModel(
      id: json['id'] is int ? json['id'] : int.tryParse(json['id'].toString()) ?? 0,
      orderId: json['order_id'] is int ? json['order_id'] : int.tryParse(json['order_id'].toString()) ?? 0,
      productId: json['product_id'] is int ? json['product_id'] : int.tryParse(json['product_id'].toString()) ?? 0,
      productName: json['product_name'] ?? '',
      price: json['price'] != null ? double.tryParse(json['price'].toString()) ?? 0.0 : 0.0,
      quantity: json['quantity'] != null ? int.tryParse(json['quantity'].toString()) ?? 1 : 1,
      subtotal: json['subtotal'] != null ? double.tryParse(json['subtotal'].toString()) ?? 0.0 : 0.0,
      imageUrl: json['image_url'],
      categoryName: json['category_name'],
    );
  }
}

class OrderModel {
  final int id;
  final String orderNumber;
  final int userId;
  final String? customerName;
  final String? customerEmail;
  final String? customerPhone;
  final double totalAmount;
  final String status; // 'pending', 'processing', 'completed', 'cancelled'
  final String paymentMethod;
  final String? customerNotes;
  final String? tableNumber;
  final int totalItems;
  final DateTime? createdAt;
  final List<OrderItemModel> items;

  OrderModel({
    required this.id,
    required this.orderNumber,
    required this.userId,
    this.customerName,
    this.customerEmail,
    this.customerPhone,
    required this.totalAmount,
    required this.status,
    required this.paymentMethod,
    this.customerNotes,
    this.tableNumber,
    this.totalItems = 0,
    this.createdAt,
    this.items = const [],
  });

  factory OrderModel.fromJson(Map<String, dynamic> json) {
    List<OrderItemModel> parsedItems = [];
    if (json['items'] != null && json['items'] is List) {
      parsedItems = (json['items'] as List)
          .map((i) => OrderItemModel.fromJson(i))
          .toList();
    }

    return OrderModel(
      id: json['id'] is int ? json['id'] : int.tryParse(json['id'].toString()) ?? 0,
      orderNumber: json['order_number'] ?? '',
      userId: json['user_id'] is int ? json['user_id'] : int.tryParse(json['user_id'].toString()) ?? 0,
      customerName: json['customer_name'],
      customerEmail: json['customer_email'],
      customerPhone: json['customer_phone'],
      totalAmount: json['total_amount'] != null ? double.tryParse(json['total_amount'].toString()) ?? 0.0 : 0.0,
      status: json['status'] ?? 'pending',
      paymentMethod: json['payment_method'] ?? 'Cash / Tunai',
      customerNotes: json['customer_notes'],
      tableNumber: json['table_number'],
      totalItems: json['total_items'] != null ? int.tryParse(json['total_items'].toString()) ?? 0 : parsedItems.length,
      createdAt: json['created_at'] != null ? DateTime.tryParse(json['created_at'].toString()) : null,
      items: parsedItems,
    );
  }

  String get statusDisplay {
    switch (status) {
      case 'pending':
        return 'Menunggu Konfirmasi';
      case 'processing':
        return 'Sedang Dimasak';
      case 'completed':
        return 'Selesai Disajikan';
      case 'cancelled':
        return 'Dibatalkan';
      default:
        return status;
    }
  }
}
