import 'package:intl/intl.dart';

class CurrencyFormatter {
  static final NumberFormat _formatter = NumberFormat.currency(
    locale: 'id_ID',
    symbol: 'Rp ',
    decimalDigits: 0,
  );

  static String format(dynamic amount) {
    if (amount == null) return 'Rp 0';
    num numericAmount = 0;
    if (amount is num) {
      numericAmount = amount;
    } else {
      numericAmount = num.tryParse(amount.toString()) ?? 0;
    }
    return _formatter.format(numericAmount);
  }
}
