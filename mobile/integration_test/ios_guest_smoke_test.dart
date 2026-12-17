import 'package:anideck_mobile/main.dart';
import 'package:anideck_mobile/provider_browser.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart' show MethodChannel;
import 'package:flutter/widgets.dart'
    show EditableText, EditableTextState, View;
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('iOS host reports its build and opens guest Home', (
    tester,
  ) async {
    final info = await tester.runAsync(
      () =>
          const MethodChannel('anideck/app')
              .invokeMapMethod<String, String>('getBuildInfo'),
    );
    expect(info?['version'], matches(RegExp(r'^\d+\.\d+\.\d+$')));
    expect(int.tryParse(info!['build']!), isPositive);

    await tester.pumpWidget(const AniDeckMobile(onboarding: true));
    final guest = find.text('Continue without an account');
    final catalog = find.byType(ProviderBrowser);
    Future<void> waitForCondition(
      bool Function() ready,
      String reason, {
      Duration timeout = const Duration(seconds: 15),
    }) async {
      final deadline = DateTime.now().add(timeout);
      while (!ready() && DateTime.now().isBefore(deadline)) {
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 100)),
        );
        await tester.pump();
      }
      expect(ready(), isTrue, reason: reason);
    }

    Future<void> waitFor(List<Finder> finders) => waitForCondition(
      () => finders.any((finder) => finder.evaluate().isNotEmpty),
      'Expected one of $finders',
    );

    // CI gives the simulator a fresh install. A local rerun can reuse guest setup.
    await waitFor([guest, catalog]);
    if (guest.evaluate().isNotEmpty) {
      expect(find.text('Sign in with private key'), findsNothing);
      await tester.tap(guest);
    }
    await waitFor([catalog]);
    expect(tester.widget<ProviderBrowser>(catalog).officialOnly, isTrue);
    expect(find.text('Search anime and animation'), findsOneWidget);
    final field = find.byType(EditableText);
    final searchButton = find.text('Search');
    double width() {
      final view = View.of(tester.element(field));
      return view.physicalSize.width / view.devicePixelRatio;
    }

    Future<void> verifyKeyboard() async {
      await tester.ensureVisible(field);
      await tester.tap(field);
      await tester.pumpAndSettle();
      await waitForCondition(
        () => View.of(tester.element(field)).viewInsets.bottom > 0,
        'Expected the iOS software keyboard to be visible',
      );
      expect(tester.widget<EditableText>(field).focusNode.hasFocus, isTrue);
      await tester.ensureVisible(searchButton);
      await tester.pumpAndSettle();
      expect(searchButton.hitTestable(), findsOneWidget);
      expect(tester.takeException(), isNull);
    }

    await verifyKeyboard();
    if (const bool.fromEnvironment('ANIDECK_TEST_DUO_FOLD')) {
      const draft = 'Fullmetal Alchemist';
      final outerWidth = width();
      final fieldState = tester.state<EditableTextState>(field);
      fieldState.widget.controller.text = draft;
      debugPrint('ANIDECK_DUO_OPEN coverWidth=$outerWidth');
      double latestWidth = outerWidth;
      await waitForCondition(
        () {
          final observed = width();
          if (latestWidth != observed) {
            debugPrint('ANIDECK_DUO_WIDTH $observed');
            latestWidth = observed;
          }
          return observed > outerWidth + 100;
        },
        'Expected the Duo to expand to the inner display',
        timeout: const Duration(seconds: 90),
      );
      expect(tester.state<EditableTextState>(field), same(fieldState));
      expect(fieldState.widget.controller.text, draft);
      await verifyKeyboard();
      debugPrint('ANIDECK_DUO_CLOSE');
      await waitForCondition(
        () => (width() - outerWidth).abs() < 2,
        'Expected the Duo to return to the outer display',
        timeout: const Duration(seconds: 90),
      );
      expect(tester.state<EditableTextState>(field), same(fieldState));
      expect(fieldState.widget.controller.text, draft);
      await verifyKeyboard();
    }
  }, skip: defaultTargetPlatform != TargetPlatform.iOS);
}
