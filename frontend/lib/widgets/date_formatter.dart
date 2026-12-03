import 'package:intl/intl.dart';

class DateFormatter {
  static String formatShort(DateTime? dateTime) {
    if (dateTime == null) return '-';
    try {
      return DateFormat('dd MMM yyyy, HH:mm', 'id_ID').format(dateTime);
    } catch (_) {
      try {
        return DateFormat('dd MMM yyyy, HH:mm').format(dateTime);
      } catch (_) {
        return '${dateTime.day}/${dateTime.month}/${dateTime.year} ${dateTime.hour.toString().padLeft(2, '0')}:${dateTime.minute.toString().padLeft(2, '0')}';
      }
    }
  }

  static String formatFull(DateTime? dateTime) {
    if (dateTime == null) return '-';
    try {
      return '${DateFormat('dd MMMM yyyy, HH:mm', 'id_ID').format(dateTime)} WIB';
    } catch (_) {
      try {
        return '${DateFormat('dd MMMM yyyy, HH:mm').format(dateTime)} WIB';
      } catch (_) {
        return '${dateTime.day}/${dateTime.month}/${dateTime.year} ${dateTime.hour.toString().padLeft(2, '0')}:${dateTime.minute.toString().padLeft(2, '0')} WIB';
      }
    }
  }
}
