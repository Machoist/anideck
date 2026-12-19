import 'dart:convert';

import 'package:anideck_mobile/animation_catalog.dart';
import 'package:anideck_mobile/main.dart';
import 'package:anideck_mobile/provider_browser.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart' show MethodChannel;
import 'package:flutter/widgets.dart'
    show
        EditableText,
        EditableTextState,
        Navigator,
        Scrollable,
        ScrollableState,
        View;
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart' show MaterialPageRoute;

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
    const duo = bool.fromEnvironment('ANIDECK_TEST_DUO_FOLD');
    final outerWidth = width();
    if (duo) {
      const draft = 'Fullmetal Alchemist';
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

    tester.widget<EditableText>(field).focusNode.unfocus();
    final episodeCatalog = AnimationCatalog(
      client: MockClient((request) async {
        expect(request.url.path, '/shows/37196/episodes');
        return http.Response(
          jsonEncode([
            for (var number = 1; number <= 36; number++)
              {
                'id': number,
                'name': 'Chapter $number',
                'season': 1,
                'number': number,
              },
          ]),
          200,
        );
      }),
    );
    addTearDown(episodeCatalog.close);
    const title = AnimationTitle(
      id: 37196,
      name: 'Invincible',
      year: '2021',
      channel: 'Prime Video',
      synopsis: '',
    );
    final watchlist = CatalogWatchlist.instance;
    await tester.runAsync(() => watchlist.setSaved(title, false));
    final navigator = Navigator.of(tester.element(catalog));
    navigator.push<void>(
      MaterialPageRoute(
        builder: (_) => AnimationDetails(
          title: title,
          catalog: episodeCatalog,
          watchlist: watchlist,
        ),
      ),
    );
    final detail = find.byType(AnimationDetails);
    await waitFor([find.text('Chapter 1')]);
    await tester.pumpAndSettle();
    if (duo) {
      final detailState = tester.state(detail);
      final guide = find.descendant(
        of: detail,
        matching: find.byType(Scrollable),
      );
      final position = tester.state<ScrollableState>(guide).position;
      final episode = find.text('Chapter 15');
      await tester.ensureVisible(episode);
      await tester.pumpAndSettle();
      final offset = position.pixels;
      expect(offset, greaterThan(300));
      double detailWidth() {
        final view = View.of(tester.element(detail));
        return view.physicalSize.width / view.devicePixelRatio;
      }

      void verifyGuide() {
        expect(tester.state(detail), same(detailState));
        expect(tester.widget<AnimationDetails>(detail).title.id, title.id);
        expect(find.text(title.name), findsOneWidget);
        expect(tester.state<ScrollableState>(guide).position, same(position));
        expect(position.pixels, closeTo(offset, 2));
        expect(episode.hitTestable(), findsOneWidget);
        expect(tester.takeException(), isNull);
        debugPrint(
          'ANIDECK_DUO_GUIDE width=${detailWidth()} offset=${position.pixels}',
        );
      }

      verifyGuide();
      debugPrint('ANIDECK_DUO_TITLE_OPEN');
      await waitForCondition(
        () => detailWidth() > outerWidth + 100,
        'Expected the open episode guide to move to the inner display',
        timeout: const Duration(seconds: 90),
      );
      await tester.pumpAndSettle();
      verifyGuide();
      debugPrint('ANIDECK_DUO_TITLE_CLOSE');
      await waitForCondition(
        () => (detailWidth() - outerWidth).abs() < 2,
        'Expected the open episode guide to return to the cover display',
        timeout: const Duration(seconds: 90),
      );
      await tester.pumpAndSettle();
      verifyGuide();
    }
    Future<void> tapText(String label) async {
      final button = find.text(label);
      await waitFor([button]);
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pump();
    }

    final detailScroll = find.descendant(
      of: detail,
      matching: find.byType(Scrollable),
    );
    final scrollPosition = tester.state<ScrollableState>(detailScroll).position;
    scrollPosition.jumpTo(scrollPosition.minScrollExtent);
    await tester.pumpAndSettle();
    await tapText('Add to My list');
    await waitFor([find.text('Remove from My list')]);
    navigator.pop();
    await tester.pumpAndSettle();
    navigator.push<void>(
      MaterialPageRoute(
        builder: (_) => CatalogWatchlistPage(catalog: episodeCatalog),
      ),
    );
    await waitFor([find.text(title.name)]);
    await tapText(title.name);
    await waitFor([find.text('Chapter 1')]);
    expect(tester.widget<AnimationDetails>(detail).title.id, title.id);
    await tapText('Remove from My list');
    await waitFor([find.text('Add to My list')]);
    navigator.pop();
    await waitFor([find.text('Your watchlist is empty.')]);
    debugPrint('ANIDECK_WATCHLIST_VERIFIED');
  }, skip: defaultTargetPlatform != TargetPlatform.iOS);
}
