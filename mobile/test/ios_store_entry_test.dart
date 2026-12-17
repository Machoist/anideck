import 'package:anideck_mobile/main.dart';
import 'package:anideck_mobile/provider_browser.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart' show EditableText, Size;
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('iPhone starts in the official catalog', (tester) async {
    debugDefaultTargetPlatformOverride = TargetPlatform.iOS;
    addTearDown(() => debugDefaultTargetPlatformOverride = null);
    addTearDown(() => tester.binding.setSurfaceSize(null));
    addTearDown(tester.view.resetViewInsets);

    await tester.binding.setSurfaceSize(const Size(390, 844));
    await tester.pumpWidget(const AniDeckMobile());

    final browser = tester.widget<ProviderBrowser>(
      find.byType(ProviderBrowser),
    );
    expect(browser.officialOnly, isTrue);
    expect(find.byType(PreviewHome), findsNothing);
    expect(find.text('Search anime and animation'), findsOneWidget);

    final search = find.byType(EditableText);
    await tester.enterText(search, 'Fullmetal Alchemist');
    tester.view.viewInsets = const FakeViewPadding(bottom: 300);
    // Representative logical viewports, including a live fold and rotation.
    for (final size in [
      const Size(466, 678),
      const Size(890, 626),
      const Size(626, 890),
      const Size(466, 678),
      const Size(390, 844),
    ]) {
      await tester.binding.setSurfaceSize(size);
      await tester.pumpAndSettle();
      expect(
        tester.widget<EditableText>(search).controller.text,
        'Fullmetal Alchemist',
      );
      expect(tester.widget<EditableText>(search).focusNode.hasFocus, isTrue);
      await tester.ensureVisible(find.text('Search'));
      await tester.pumpAndSettle();
      expect(find.text('Search').hitTestable(), findsOneWidget);
      expect(tester.takeException(), isNull);
    }
    tester.view.resetViewInsets();
    await tester.pumpAndSettle();
    expect(
      tester.widget<EditableText>(search).controller.text,
      'Fullmetal Alchemist',
    );
  });
}
