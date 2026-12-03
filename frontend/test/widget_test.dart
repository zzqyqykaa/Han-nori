// This is a basic Flutter widget test.
//
// To perform an interaction with a widget in your test, use the WidgetTester
// utility in the flutter_test package. For example, you can send tap and scroll
// gestures. You can also use WidgetTester to find child widgets in the widget
// tree, read text, and verify that the values of widget properties are correct.

import 'package:flutter_test/flutter_test.dart';
import 'package:hannori_app/main.dart';

void main() {
  testWidgets('Hannori app smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const HannoriApp());
    expect(find.byType(HannoriApp), findsOneWidget);
    // Selesaikan timer splash screen 1200ms
    await tester.pump(const Duration(milliseconds: 1500));
  });
}
