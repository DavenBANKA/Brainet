import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';

final hashtagPattern = RegExp(r'#([\p{L}\p{N}_]+)', unicode: true);

class HashtagScreen extends StatefulWidget {
  final Set<String> selected;
  const HashtagScreen({super.key, this.selected = const {}});
  @override
  State<HashtagScreen> createState() => _HashtagScreenState();
}

class _HashtagScreenState extends State<HashtagScreen> {
  final query = TextEditingController();
  late final selected = {...widget.selected};
  Future<dynamic>? future;
  Timer? debounce;
  List<String> recent = [];
  static const limit = 10;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (future == null) {
      future = fetch();
      loadRecent();
    }
  }

  Future<dynamic> fetch() => SessionScope.of(context).api.get(
    '/api/social/search/hashtags',
    {'q': query.text.trim(), 'limit': 10},
  );
  Future<void> loadRecent() async {
    final key = 'hashtags.${SessionScope.of(context).id}';
    final prefs = await SharedPreferences.getInstance();
    if (mounted) setState(() => recent = prefs.getStringList(key) ?? []);
  }

  void toggle(String tag) => setState(() {
    if (selected.contains(tag)) {
      selected.remove(tag);
    } else if (selected.length < limit) {
      selected.add(tag);
    } else {
      showMessage(context, '$limit hashtags maximum.');
    }
  });
  Future<void> finish() async {
    final key = 'hashtags.${SessionScope.of(context).id}';
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(key, {...selected, ...recent}.take(10).toList());
    if (mounted) Navigator.pop(context, selected);
  }

  @override
  void dispose() {
    debounce?.cancel();
    query.dispose();
    super.dispose();
  }

  Widget asset(String name) => SvgPicture.asset(
    'assets/figma/$name.svg',
    colorFilter: ColorFilter.mode(
      Theme.of(context).colorScheme.onSurface,
      BlendMode.srcIn,
    ),
  );
  @override
  Widget build(BuildContext context) {
    final typed = query.text
        .trim()
        .replaceFirst(RegExp(r'^#'), '')
        .toLowerCase();
    final valid = RegExp(
      r'^[\p{L}\p{N}_]{1,50}$',
      unicode: true,
    ).hasMatch(typed);
    return Scaffold(
      appBar: AppBar(
        shape: Border(
          bottom: BorderSide(color: Theme.of(context).colorScheme.outline),
        ),
        leading: IconButton(
          tooltip: 'Retour',
          onPressed: () => Navigator.pop(context),
          icon: const FigmaIcon('imgArrowLeft'),
        ),
        title: const Text(
          'Ajouter des hashtags',
          style: TextStyle(fontSize: 15),
        ),
        centerTitle: true,
        actions: [TextButton(onPressed: finish, child: const Text('Terminer'))],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          FormFieldBox(
            label: 'Rechercher ou créer un hashtag',
            labelStyle: const TextStyle(fontSize: 13, color: Color(0xffa3a3a3)),
            controller: query,
            onChanged: (_) {
              setState(() {});
              debounce?.cancel();
              debounce = Timer(const Duration(milliseconds: 300), () {
                if (mounted) setState(() => future = fetch());
              });
            },
          ),
          const Text(
            'Hashtags sélectionnés',
            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            children: selected
                .map(
                  (tag) => InputChip(
                    label: Text('#$tag'),
                    shape: const StadiumBorder(),
                    side: BorderSide(
                      color: Theme.of(context).colorScheme.outline,
                    ),
                    backgroundColor: Theme.of(context).colorScheme.surface,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 10,
                    ),
                    labelStyle: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w400,
                      color: Theme.of(context).colorScheme.onSurface,
                    ),
                    deleteIconColor: Theme.of(context).colorScheme.onSurface,
                    onDeleted: () => toggle(tag),
                  ),
                )
                .toList(),
          ),
          const SizedBox(height: 12),
          const Text(
            'Suggestions liées à votre texte',
            style: TextStyle(fontSize: 13, color: Color(0xffa3a3a3)),
          ),
          const SizedBox(height: 12),
          if (valid && !selected.contains(typed))
            TextButton(
              onPressed: () => toggle(typed),
              child: Text('Ajouter #$typed'),
            ),
          if (typed.isNotEmpty && !valid)
            const Text(
              'Utilisez des lettres, chiffres ou _ sans espace (50 caractères maximum).',
            ),
          AsyncPanel(
            future: future!,
            retry: () => setState(() => future = fetch()),
            builder: (data) {
              final suggestions = rows(data);
              return Column(
                children: suggestions.map((item) {
                  final tag = '${item['tag']}';
                  return DecoratedBox(
                    decoration: const BoxDecoration(
                      border: Border(
                        bottom: BorderSide(color: Color(0xff262626)),
                      ),
                    ),
                    child: ListTile(
                      contentPadding: EdgeInsets.zero,
                      minTileHeight: 60,
                      leading: asset('imgHashtag'),
                      title: Text(
                        '#$tag',
                        style: const TextStyle(fontSize: 14),
                      ),
                      trailing: asset(
                        selected.contains(tag)
                            ? 'imgHashtagCheck'
                            : 'imgHashtagPlus',
                      ),
                      onTap: () => toggle(tag),
                    ),
                  );
                }).toList(),
              );
            },
          ),
          if (recent.isNotEmpty) ...[
            const SizedBox(height: 12),
            const Text(
              'Récents',
              style: TextStyle(fontSize: 13, color: Color(0xffa3a3a3)),
            ),
            Wrap(
              spacing: 8,
              children: recent
                  .map(
                    (tag) => ActionChip(
                      label: Text('#$tag'),
                      onPressed: () => toggle(tag),
                    ),
                  )
                  .toList(),
            ),
          ],
        ],
      ),
    );
  }
}
