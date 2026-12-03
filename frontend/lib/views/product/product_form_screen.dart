import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../../constants/api_constants.dart';
import '../../constants/app_colors.dart';
import '../../models/product_model.dart';
import '../../providers/category_provider.dart';
import '../../providers/product_provider.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/custom_text_field.dart';

class ProductFormScreen extends StatefulWidget {
  final ProductModel? product; // null jika mode tambah, ada isi jika mode edit

  const ProductFormScreen({super.key, this.product});

  @override
  State<ProductFormScreen> createState() => _ProductFormScreenState();
}

class _ProductFormScreenState extends State<ProductFormScreen> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _nameController;
  late TextEditingController _priceController;
  late TextEditingController _stockController;
  late TextEditingController _descriptionController;

  int? _selectedCategoryId;
  bool _isAvailable = true;
  XFile? _selectedImage;
  final ImagePicker _picker = ImagePicker();

  bool get isEditing => widget.product != null;

  @override
  void initState() {
    super.initState();
    final p = widget.product;
    _nameController = TextEditingController(text: p?.name ?? '');
    _priceController = TextEditingController(text: p != null ? p.price.toStringAsFixed(0) : '');
    _stockController = TextEditingController(text: p != null ? p.stock.toString() : '50');
    _descriptionController = TextEditingController(text: p?.description ?? '');
    _selectedCategoryId = p?.categoryId;
    _isAvailable = p?.isAvailable ?? true;

    WidgetsBinding.instance.addPostFrameCallback((_) {
      final catProvider = Provider.of<CategoryProvider>(context, listen: false);
      if (catProvider.categories.isEmpty) {
        catProvider.fetchCategories().then((_) {
          if (mounted && _selectedCategoryId == null && catProvider.categories.isNotEmpty) {
            setState(() {
              _selectedCategoryId = catProvider.categories.first.id;
            });
          }
        });
      } else if (_selectedCategoryId == null && catProvider.categories.isNotEmpty) {
        setState(() {
          _selectedCategoryId = catProvider.categories.first.id;
        });
      }
    });
  }

  @override
  void dispose() {
    _nameController.dispose();
    _priceController.dispose();
    _stockController.dispose();
    _descriptionController.dispose();
    super.dispose();
  }

  Future<void> _pickImage(ImageSource source) async {
    try {
      final XFile? picked = await _picker.pickImage(
        source: source,
        maxWidth: 1024,
        maxHeight: 1024,
        imageQuality: 85,
      );
      if (picked != null) {
        setState(() {
          _selectedImage = picked;
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Gagal memilih gambar: $e'),
            backgroundColor: AppColors.error,
          ),
        );
      }
    }
  }

  void _showImagePickerOptions() {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'Pilih Sumber Foto Menu',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 16),
              ListTile(
                leading: const CircleAvatar(
                  backgroundColor: AppColors.primaryLight,
                  child: Icon(Icons.photo_library, color: AppColors.primary),
                ),
                title: const Text('Buka Galeri Foto'),
                onTap: () {
                  Navigator.pop(ctx);
                  _pickImage(ImageSource.gallery);
                },
              ),
              ListTile(
                leading: const CircleAvatar(
                  backgroundColor: AppColors.primaryLight,
                  child: Icon(Icons.camera_alt, color: AppColors.primary),
                ),
                title: const Text('Ambil dari Kamera'),
                onTap: () {
                  Navigator.pop(ctx);
                  _pickImage(ImageSource.camera);
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _handleSubmit() async {
    if (!_formKey.currentState!.validate()) return;
    final catProvider = Provider.of<CategoryProvider>(context, listen: false);
    if (_selectedCategoryId == null && catProvider.categories.isNotEmpty) {
      _selectedCategoryId = catProvider.categories.first.id;
    }
    if (_selectedCategoryId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Silakan pilih kategori menu terlebih dahulu!')),
      );
      return;
    }

    final productProvider = Provider.of<ProductProvider>(context, listen: false);
    final double price = double.tryParse(_priceController.text) ?? 0.0;
    final int stock = int.tryParse(_stockController.text) ?? 0;

    bool success = false;
    if (isEditing) {
      success = await productProvider.updateProduct(
        id: widget.product!.id,
        name: _nameController.text.trim(),
        categoryId: _selectedCategoryId!,
        price: price,
        stock: stock,
        description: _descriptionController.text.trim(),
        isAvailable: _isAvailable,
        imageFile: _selectedImage,
      );
    } else {
      success = await productProvider.addProduct(
        name: _nameController.text.trim(),
        categoryId: _selectedCategoryId!,
        price: price,
        stock: stock,
        description: _descriptionController.text.trim(),
        isAvailable: _isAvailable,
        imageFile: _selectedImage,
      );
    }

    if (!mounted) return;

    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(isEditing ? 'Menu berhasil diperbarui!' : 'Menu baru berhasil ditambahkan!'),
          backgroundColor: AppColors.success,
          behavior: SnackBarBehavior.floating,
        ),
      );
      Navigator.pop(context);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(productProvider.errorMessage ?? 'Gagal menyimpan menu makanan.'),
          backgroundColor: AppColors.error,
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final categoryProvider = Provider.of<CategoryProvider>(context);
    final productProvider = Provider.of<ProductProvider>(context);

    final existingImageUrl = isEditing
        ? ApiConstants.resolveImageUrl(widget.product!.imageUrl ?? widget.product!.image)
        : null;

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: Text(isEditing ? 'Edit Product' : 'Add New Product'),
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        elevation: 0,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Upload & Preview Gambar
              Center(
                child: GestureDetector(
                  onTap: _showImagePickerOptions,
                  child: Container(
                    width: double.infinity,
                    height: 200,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.border, width: 1.5),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.04),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: _selectedImage != null
                          ? Stack(
                              fit: StackFit.expand,
                              children: [
                                kIsWeb
                                    ? Image.network(_selectedImage!.path, fit: BoxFit.cover)
                                    : Image.file(File(_selectedImage!.path), fit: BoxFit.cover),
                                Container(
                                  color: Colors.black26,
                                  alignment: Alignment.bottomRight,
                                  padding: const EdgeInsets.all(12),
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                    decoration: BoxDecoration(
                                      color: Colors.black87,
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                    child: const Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(Icons.edit, size: 14, color: Colors.white),
                                        SizedBox(width: 4),
                                        Text('Ganti Foto', style: TextStyle(color: Colors.white, fontSize: 11)),
                                      ],
                                    ),
                                  ),
                                ),
                              ],
                            )
                          : existingImageUrl != null && existingImageUrl.isNotEmpty
                              ? Stack(
                                  fit: StackFit.expand,
                                  children: [
                                    Image.network(existingImageUrl, fit: BoxFit.cover),
                                    Container(
                                      color: Colors.black26,
                                      alignment: Alignment.bottomRight,
                                      padding: const EdgeInsets.all(12),
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                        decoration: BoxDecoration(
                                          color: Colors.black87,
                                          borderRadius: BorderRadius.circular(8),
                                        ),
                                        child: const Row(
                                          mainAxisSize: MainAxisSize.min,
                                          children: [
                                            Icon(Icons.edit, size: 14, color: Colors.white),
                                            SizedBox(width: 4),
                                            Text('Ubah Foto', style: TextStyle(color: Colors.white, fontSize: 11)),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ],
                                )
                              : const Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Icon(Icons.add_a_photo, size: 48, color: AppColors.primary),
                                    SizedBox(height: 8),
                                    Text(
                                      'Upload Foto Menu Makanan',
                                      style: TextStyle(fontWeight: FontWeight.bold, color: AppColors.textPrimary),
                                    ),
                                    SizedBox(height: 4),
                                    Text(
                                      'Format JPG, PNG, WEBP (Maksimal 5MB)',
                                      style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
                                    ),
                                  ],
                                ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 24),

              // Nama Menu
              CustomTextField(
                label: 'Product Name *',
                hint: 'contoh: Spicy Miso Ramen',
                controller: _nameController,
                prefixIcon: Icons.restaurant_menu,
                validator: (val) => val == null || val.trim().isEmpty ? 'Nama menu wajib diisi!' : null,
              ),
              const SizedBox(height: 16),

              // Dropdown Kategori
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Product Category *',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.textPrimary),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppColors.border),
                    ),
                    child: DropdownButtonHideUnderline(
                      child: DropdownButton<int>(
                        value: categoryProvider.categories.any((c) => c.id == _selectedCategoryId)
                            ? _selectedCategoryId
                            : (categoryProvider.categories.isNotEmpty ? categoryProvider.categories.first.id : null),
                        isExpanded: true,
                        hint: const Text('Pilih Kategori Menu'),
                        items: categoryProvider.categories.map((cat) {
                          return DropdownMenuItem<int>(
                            value: cat.id,
                            child: Row(
                              children: [
                                const Icon(Icons.bookmark_border, size: 18, color: AppColors.primary),
                                const SizedBox(width: 8),
                                Text(cat.name),
                              ],
                            ),
                          );
                        }).toList(),
                        onChanged: (val) {
                          setState(() => _selectedCategoryId = val);
                        },
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // Harga & Stok (Row berdampingan)
              Row(
                children: [
                  Expanded(
                    child: CustomTextField(
                      label: 'Price (Rp) *',
                      hint: 'contoh: 38000',
                      controller: _priceController,
                      keyboardType: TextInputType.number,
                      prefixIcon: Icons.monetization_on_outlined,
                      validator: (val) {
                        if (val == null || val.trim().isEmpty) return 'Harga wajib diisi!';
                        if (double.tryParse(val) == null) return 'Harus angka!';
                        return null;
                      },
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: CustomTextField(
                      label: 'Stock Quantity *',
                      hint: 'contoh: 50',
                      controller: _stockController,
                      keyboardType: TextInputType.number,
                      prefixIcon: Icons.inventory_2_outlined,
                      validator: (val) {
                        if (val == null || val.trim().isEmpty) return 'Stok wajib!';
                        if (int.tryParse(val) == null) return 'Harus angka bulat!';
                        return null;
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // Deskripsi
              CustomTextField(
                label: 'Product Description',
                hint: 'Jelaskan rasa, racikan kuah, bumbu, atau isian menu...',
                controller: _descriptionController,
                maxLines: 3,
                prefixIcon: Icons.description_outlined,
              ),
              const SizedBox(height: 16),

              // Status Ketersediaan
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppColors.border),
                ),
                child: SwitchListTile(
                  title: const Text(
                    'Product Available',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  subtitle: Text(
                    _isAvailable ? 'Menu aktif dan dapat dipesan pelanggan' : 'Menu dinonaktifkan sementara',
                    style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                  ),
                  value: _isAvailable,
                  activeColor: AppColors.primary,
                  onChanged: (val) => setState(() => _isAvailable = val),
                ),
              ),
              const SizedBox(height: 32),

              // Tombol Simpan
              CustomButton(
                text: isEditing ? 'Save Changes' : 'Publish Product',
                isLoading: productProvider.isLoading,
                icon: Icons.check_circle_outline,
                onPressed: _handleSubmit,
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}
