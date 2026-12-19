import 'dart:convert';

import 'package:anideck_mobile/animation_catalog.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

void main() {
  test(
    'catalog watchlist restores exact titles and supports removal',
    () async {
      sqfliteFfiInit();
      final db = await databaseFactoryFfi.openDatabase(
        inMemoryDatabasePath,
        options: OpenDatabaseOptions(
          version: 1,
          onCreate: CatalogWatchlist.createSchema,
        ),
      );
      addTearDown(db.close);
      final watchlist = CatalogWatchlist(open: () async => db);
      final title = AnimationTitle(
        id: 41,
        name: 'Test anime',
        year: '2024',
        channel: 'Example',
        synopsis: 'A < B & C',
        official: Uri.https('example.com', '/show'),
      );
      await watchlist.setSaved(title, true);
      await watchlist.setSaved(title, true);
      final reopened = CatalogWatchlist(open: () async => db);
      final saved = (await reopened.titles()).single;
      expect(saved.id, title.id);
      expect(saved.synopsis, title.synopsis);
      expect(saved.official, title.official);
      await reopened.setSaved(title, false);
      expect(await watchlist.contains(title.id), isFalse);
    },
  );

  test(
    'filters live-action and loads seasons by exact catalog identity',
    () async {
      final show = <String, Object>{
        'id': 37196,
        'name': 'Invincible',
        'type': 'Animation',
        'premiered': '2021-03-25',
        'officialSite': 'https://www.amazon.com/dp/B08WJP55PR',
        'webChannel': {'name': 'Prime Video'},
      };
      final client = MockClient((request) async {
        expect(request.url.host, 'api.tvmaze.com');
        if (request.url.path == '/search/shows') {
          expect(request.url.queryParameters['q'], 'Invincible');
          return http.Response(
            jsonEncode([
              {'show': show},
              {
                'show': {...show, 'id': 7, 'type': 'Scripted'},
              },
            ]),
            200,
          );
        }
        expect(request.url.path, '/shows/37196/episodes');
        expect(request.url.queryParameters["specials"], "1");
        return http.Response(
          '[{"id":1,"name":"First","number":1,"season":1},{"id":2,"name":"Atom Eve","season":1,"type":"significant_special"}]',
          200,
        );
      });
      final catalog = AnimationCatalog(client: client);
      addTearDown(catalog.close);
      final title = (await catalog.search('Invincible')).single;
      expect(title.official?.host, 'www.amazon.com');
      expect(title.channel, 'Prime Video');
      expect(
        (await catalog.episodes(title.id)).map((episode) => episode.season),
        [1, 0],
      );
      expect(
        AnimationTitle.parse({...show, 'officialSite': 'javascript:alert(1)'})
            ?.official,
        isNull,
      );
    },
  );

  testWidgets('details displays seasons and opens the official platform link', (
    tester,
  ) async {
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.binding.setSurfaceSize(const Size(390, 844));
    const channel = MethodChannel('anideck/app');
    final messenger =
        TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
    final calls = <MethodCall>[];
    messenger.setMockMethodCallHandler(channel, (call) async {
      calls.add(call);
      return null;
    });
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    final catalog = AnimationCatalog(
      client: MockClient(
        (_) async => http.Response(
          '[{"id":1,"name":"First episode","number":1,"season":1}]',
          200,
        ),
      ),
    );
    addTearDown(catalog.close);
    final title = AnimationTitle(
      id: 37196,
      name: 'Invincible',
      year: '2021',
      channel: 'Prime Video',
      synopsis: '',
      official: Uri.https('www.amazon.com', '/dp/B08WJP55PR'),
    );
    await tester.pumpWidget(
      MaterialApp(
        home: AnimationDetails(title: title, catalog: catalog),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Invincible'), findsOneWidget);
    expect(find.text('Season 1'), findsOneWidget);
    expect(find.text('First episode'), findsOneWidget);
    for (final size in [
      const Size(466, 678),
      const Size(890, 626),
      const Size(626, 890),
      const Size(466, 678),
    ]) {
      await tester.binding.setSurfaceSize(size);
      await tester.pumpAndSettle();
      expect(find.text('Invincible'), findsOneWidget);
      expect(find.text('First episode'), findsOneWidget);
      expect(find.text('Open Prime Video').hitTestable(), findsOneWidget);
      expect(tester.takeException(), isNull);
    }
    await tester.tap(find.text('Open Prime Video'));
    expect(calls.single.method, 'openPublicLink');
    expect(calls.single.arguments, title.official.toString());
  });
}
