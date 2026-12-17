import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:html/parser.dart' as html;
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';

import 'poster_artwork.dart';

class AnimationCatalog {
  AnimationCatalog({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;

  void close() => _client.close();

  Future<Object?> _read(String path, [Map<String, String>? query]) async {
    final response = await _client
        .get(Uri.https('api.tvmaze.com', path, query))
        .timeout(const Duration(seconds: 7));
    if (response.statusCode != 200) {
      throw const FormatException('Animation catalog is unavailable');
    }
    return jsonDecode(utf8.decode(response.bodyBytes));
  }

  Future<List<AnimationTitle>> _search(String query) async {
    final rows = await _read('/search/shows', {'q': query});
    if (rows is! List) throw const FormatException('Invalid animation results');
    return rows
        .whereType<Map<String, dynamic>>()
        .map((row) => AnimationTitle.parse(row['show']))
        .whereType<AnimationTitle>()
        .take(20)
        .toList(growable: false);
  }

  Future<List<AnimationTitle>> search(String query) async {
    String key(String title) =>
        title.trim().toLowerCase().replaceAll(RegExp(r'\s+'), ' ');
    final wanted = key(query);
    final results = await _search(query);
    final matches = results
        .where((show) => key(show.name).startsWith(wanted))
        .toList();
    if (matches.isNotEmpty || wanted.length < 4) {
      return [...matches, ...results.where((show) => !matches.contains(show))];
    }
    try {
      final response = await _client
          .get(
            Uri.https('en.wikipedia.org', '/w/api.php', {
              'action': 'opensearch',
              'search': query,
              'namespace': '0',
              'limit': '8',
              'format': 'json',
            }),
          )
          .timeout(const Duration(milliseconds: 3500));
      if (response.statusCode != 200) return results;
      final payload = jsonDecode(utf8.decode(response.bodyBytes));
      if (payload is! List || payload.length < 2 || payload[1] is! List) {
        return results;
      }
      final names = <String>{};
      for (final raw in (payload[1] as List).whereType<String>()) {
        if (!RegExp(
          r'\((?:animated |.*? )?TV series\)$',
          caseSensitive: false,
        ).hasMatch(raw)) {
          continue;
        }
        final name = raw.replaceFirst(RegExp(r'\s+\([^()]+\)$'), '');
        if (key(name).startsWith(wanted) && key(name) != wanted) {
          names.add(name);
        }
      }
      final completed = await Future.wait(
        names.take(2).map((name) async {
          try {
            return (await _search(name))
                .where((show) => key(show.name) == key(name))
                .toList();
          } catch (_) {
            return <AnimationTitle>[];
          }
        }),
      );
      final byId = <int, AnimationTitle>{};
      for (final show in [...completed.expand((group) => group), ...results]) {
        byId.putIfAbsent(show.id, () => show);
      }
      return byId.values.take(20).toList();
    } catch (_) {
      return results;
    }
  }

  Future<List<AnimationEpisode>> episodes(int id) async {
    if (id < 1) throw const FormatException('Invalid animation title');
    final rows = await _read('/shows/$id/episodes', {'specials': '1'});
    if (rows is! List) throw const FormatException('Invalid episode details');
    return rows
        .whereType<Map<String, dynamic>>()
        .map(AnimationEpisode.parse)
        .whereType<AnimationEpisode>()
        .toList();
  }
}

class AnimationTitle {
  const AnimationTitle({
    required this.id,
    required this.name,
    required this.year,
    required this.channel,
    required this.synopsis,
    this.poster,
    this.official,
  });

  final int id;
  final String name, year, channel, synopsis;
  final Uri? poster, official;

  static Uri? _https(Object? value) {
    if (value is! String) return null;
    final uri = Uri.tryParse(value);
    return uri?.scheme == 'https' &&
            uri!.host.isNotEmpty &&
            uri.userInfo.isEmpty
        ? uri
        : null;
  }

  static AnimationTitle? parse(Object? value) {
    if (value is! Map<String, dynamic> || value['type'] != 'Animation') {
      return null;
    }
    final id = value['id'], name = value['name'], image = value['image'];
    if (id is! int || id < 1 || name is! String || name.trim().isEmpty) {
      return null;
    }
    final channel = value['webChannel'] ?? value['network'];
    return AnimationTitle(
      id: id,
      name: name,
      year: RegExp(r'^\d{4}').stringMatch('${value['premiered'] ?? ''}') ?? '',
      channel: channel is Map ? '${channel['name'] ?? ''}' : '',
      synopsis: html.parseFragment('${value['summary'] ?? ''}').text ?? '',
      poster: image is Map ? _https(image['medium']) : null,
      official: _https(value['officialSite']),
    );
  }
}

class AnimationEpisode {
  const AnimationEpisode(
    this.name,
    this.season,
    this.number,
    this.date,
    this.summary,
    this.image,
  );
  final String name, date, summary;
  final int season;
  final int? number;
  final Uri? image;

  static AnimationEpisode? parse(Map<String, dynamic> row) {
    final id = row['id'],
        name = row['name'],
        season = row['season'],
        number = row['number'],
        image = row['image'];
    if (id is! int || name is! String) return null;
    final special = (row['type']?.toString() ?? '').contains('special');
    return AnimationEpisode(
      name,
      !special && season is int && season > 0 ? season : 0,
      number is int ? number : null,
      row['airdate']?.toString() ?? '',
      html.parseFragment(row['summary']?.toString() ?? '').text ?? '',
      image is Map ? AnimationTitle._https(image['medium']) : null,
    );
  }
}

class AnimationDetails extends StatefulWidget {
  const AnimationDetails({
    super.key,
    required this.title,
    required this.catalog,
  });

  final AnimationTitle title;
  final AnimationCatalog catalog;

  @override
  State<AnimationDetails> createState() => _AnimationDetailsState();
}

class _AnimationDetailsState extends State<AnimationDetails> {
  late Future<List<AnimationEpisode>> _episodes = widget.catalog.episodes(
    widget.title.id,
  );

  Future<void> _open(Uri uri) async {
    try {
      await const MethodChannel('anideck/app')
          .invokeMethod<void>('openPublicLink', uri.toString());
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Couldn’t open the link.')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final title = widget.title;
    return Scaffold(
      appBar: AppBar(title: Text(title.name)),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 700),
            child: ListView(
              padding: const EdgeInsets.all(20),
              children: [
                if (title.poster case final poster?)
                  Align(
                    alignment: Alignment.centerLeft,
                    child: PosterArtwork(uri: poster, width: 130, height: 195),
                  ),
                const SizedBox(height: 12),
                Text(
                  [
                    'Animation',
                    title.year,
                    title.channel,
                  ].where((part) => part.isNotEmpty).join(' · '),
                ),
                if (title.synopsis.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Text(title.synopsis),
                ],
                const SizedBox(height: 16),
                if (title.official case final link?)
                  FilledButton.icon(
                    onPressed: () => _open(link),
                    icon: const Icon(Icons.open_in_new),
                    label: Text(
                      title.channel.isEmpty
                          ? 'Open official site'
                          : 'Open ${title.channel}',
                    ),
                  )
                else
                  const Text('No official watch link listed.'),
                const SizedBox(height: 16),
                Text('Episodes', style: Theme.of(context).textTheme.titleLarge),
                FutureBuilder<List<AnimationEpisode>>(
                  future: _episodes,
                  builder: (context, snapshot) {
                    if (snapshot.hasError) {
                      return TextButton(
                        onPressed: () => setState(
                          () => _episodes = widget.catalog.episodes(title.id),
                        ),
                        child: const Text('Couldn’t load episodes. Try again'),
                      );
                    }
                    if (!snapshot.hasData) {
                      return const LinearProgressIndicator();
                    }
                    final episodes = snapshot.data!;
                    if (episodes.isEmpty) {
                      return const Text('No episodes listed yet.');
                    }
                    final groups = <int, List<AnimationEpisode>>{};
                    for (final episode in episodes) {
                      groups.putIfAbsent(episode.season, () => []).add(episode);
                    }
                    final seasons =
                        groups.keys.where((season) => season != 0).toList()
                          ..sort();
                    if (groups.containsKey(0)) seasons.add(0);
                    return Column(
                      children: [
                        for (final season in seasons)
                          ExpansionTile(
                            key: PageStorageKey('animation-$season'),
                            initiallyExpanded: season == seasons.first,
                            title: Text(
                              season == 0 ? 'Specials' : 'Season $season',
                            ),
                            children: [
                              for (final episode in groups[season]!)
                                ListTile(
                                  leading: episode.image == null
                                      ? null
                                      : PosterArtwork(
                                          uri: episode.image!,
                                          width: 80,
                                          height: 45,
                                        ),
                                  title: Text(episode.name),
                                  subtitle: Text(
                                    [
                                      if (season > 0 && episode.number != null)
                                        'Episode ${episode.number}',
                                      if (episode.date.isNotEmpty) episode.date,
                                      if (episode.summary.isNotEmpty)
                                        episode.summary,
                                    ].join(' · '),
                                    maxLines: 3,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                            ],
                          ),
                      ],
                    );
                  },
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
