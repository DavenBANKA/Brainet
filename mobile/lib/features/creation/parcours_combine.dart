// 07B — parcours complet du Combiné : intro → parties (Post / Mémo) → assemblage
// → présentation → aperçu → publication (POST /api/social/combined).
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/session.dart';
import '../../ui/envoi_publication.dart';
import 'apercu_final.dart';
import 'assemblage.dart';
import 'combine.dart';
import 'galerie.dart';
import 'partie_memo.dart';
import 'partie_post.dart';
import 'presentation.dart';

/// Partie en cours de création (avant envoi).
class PartieBrouillon {
  PartieBrouillon.post(this.medias, this.legende) : titre = '', texte = '';
  PartieBrouillon.memo(this.titre, this.texte)
      : medias = const [],
        legende = '';
  final List<MediaGalerie> medias;
  final String legende, titre, texte;
  bool get memo => medias.isEmpty;

  PartieVue vue() {
    if (memo) return PartieVue(type: 'Mémo', titre: titre.isEmpty ? 'Sans titre' : titre, nature: _extrait(texte));
    final video = medias.first.duree != null;
    return PartieVue(
      type: 'Post',
      titre: legende.isEmpty ? 'Sans légende' : _extrait(legende),
      nature: medias.length > 1 ? 'Carrousel' : (video ? 'Vidéo' : 'Photo'),
      duree: medias.length > 1 ? '${medias.length} médias' : (video ? medias.first.duree : (legende.isEmpty ? null : 'Avec légende')),
      miniature: medias.first.image,
    );
  }

  static String _extrait(String t) => t.length <= 32 ? t : '${t.substring(0, 30).trimRight()}…';
}

/// Envoi : téléversement des médias, puis création du Combiné avec ses parties.
Future<void> publierCombine(Session s, List<PartieBrouillon> parties, {required String titre, String presentation = '', String? lieu}) async {
  final fichiersParPartie = <List<XFile>>[for (final p in parties) p.memo ? const <XFile>[] : await GalerieScreen.fichiersDe(p.medias)];
  final octets = <List<Uint8List>>[for (final l in fichiersParPartie) [for (final f in l) await f.readAsBytes()]];
  final total = octets.expand((l) => l).fold<int>(0, (a, b) => a + b.length);
  await EnvoiPublication.instance.suivre('Combiné', (avance) async {
    var faits = 0;
    final corps = <Map<String, dynamic>>[];
    for (final (k, p) in parties.indexed) {
      if (p.memo) {
        corps.add({'type': 'memo', 'content': [p.titre, p.texte].where((t) => t.trim().isNotEmpty).join('\n\n')});
        continue;
      }
      for (final (i, f) in fichiersParPartie[k].indexed) {
        final taille = octets[k][i].length;
        final r = await s.api.upload(octets[k][i], f.name, mime: f.mimeType, progression: (x) {
          if (total > 0) avance(0.92 * (faits + x * taille) / total);
        });
        faits += taille;
        corps.add({
          'type': '${r['type']}' == 'video' ? 'video' : 'image',
          'mediaUrl': r['url'],
          if (i == 0 && p.legende.trim().isNotEmpty) 'content': p.legende.trim(),
          if (p.medias[i].asset?.videoDuration case final d?) 'durationSeconds': d.inSeconds,
        });
      }
    }
    avance(0.95);
    await s.api.post('/api/social/combined', {
      'parts': corps,
      'content': [titre, presentation].where((t) => t.trim().isNotEmpty).join('\n\n'),
      'coverPartIndex': corps.indexWhere((p) => p['mediaUrl'] != null).clamp(0, corps.length),
      'location': ?lieu,
    });
  });
}

/// Parcours de création d'un Combiné, ouvert depuis « Créer ».
class ParcoursCombine extends StatefulWidget {
  const ParcoursCombine({super.key});
  @override
  State<ParcoursCombine> createState() => _ParcoursCombineState();
}

class _ParcoursCombineState extends State<ParcoursCombine> {
  final parties = <PartieBrouillon>[];
  final nav = GlobalKey<NavigatorState>();

  NavigatorState get _n => nav.currentState!;
  Route<void> _page(Widget w) => MaterialPageRoute(builder: (_) => Scaffold(body: w));

  void _choix() => _n.push(_page(ChoixPartieScreen(
        nombre: parties.length,
        onFermer: parties.isEmpty ? () => Navigator.of(context).pop() : null,
        onPost: _post,
        onMemo: _memo,
      )));

  void _post() => _n.push(_page(GalerieScreen(
        onChoisis: (medias) => _n.push(_page(PartiePostScreen(
          image: medias.first.image,
          nature: medias.length > 1 ? 'Carrousel · ${medias.length} médias' : (medias.first.duree != null ? 'Vidéo' : 'Photo'),
          indication: medias.length > 1 ? '1 / ${medias.length}' : medias.first.duree,
          onAjouter: (legende) => _ajoutee(PartieBrouillon.post(medias, legende)),
        ))),
      )));

  void _memo() => _n.push(_page(PartieMemoScreen(
        numero: parties.length + 1,
        onAjouter: (titre, texte) {
          if (texte.trim().isEmpty) return;
          _ajoutee(PartieBrouillon.memo(titre, texte));
        },
      )));

  void _ajoutee(PartieBrouillon p) {
    setState(() => parties.add(p));
    _n.pushAndRemoveUntil(
      _page(PartieAjouteeScreen(
        numero: parties.length,
        partie: p.vue(),
        onAutre: _choix,
        onOrganiser: _assemblage,
        onPlusTard: () => Navigator.of(context).pop(),
      )),
      (r) => r.isFirst,
    );
  }

  List<(int, PartieVue)> get _vues => [for (final (i, p) in parties.indexed) (i + 1, p.vue())];

  void _assemblage() => _n.push(MaterialPageRoute(
        builder: (_) => StatefulBuilder(
          builder: (ctx, maj) => Scaffold(
            body: AssemblageScreen(
              parties: _vues,
              etat: parties.length < 2 ? EtatAssemblage.unePartie : EtatAssemblage.normal,
              onFermer: () => Navigator.of(context).pop(),
              onAjouter: _choix,
              onCouverture: _presentation,
              onSuivant: _presentation,
              onMenu: (k) => _n.push(_page(ReorganiserScreen(
                parties: _vues,
                onAnnuler: () => _n.pop(),
                onTerminer: () {
                  setState(() {});
                  maj(() {});
                  _n.pop();
                },
              ))),
            ),
          ),
        ),
      ));

  void _presentation() {
    if (parties.length < 2) return;
    final couverture = parties.firstWhere((p) => !p.memo, orElse: () => parties.first).medias.firstOrNull?.image;
    _n.push(_page(PresentationScreen(
      couverture: couverture,
      titre: '',
      presentation: '',
      onSuivant: (titre, presentation, lieu) => _apercu(couverture, titre, presentation, lieu),
    )));
  }

  void _apercu(ImageProvider? couverture, String titre, String presentation, String? lieu) {
    final s = SessionScope.of(context);
    _n.push(_page(ApercuFinalScreen(
      couverture: couverture,
      parties: _vues,
      titre: titre,
      presentation: presentation,
      nom: s.name,
      pseudo: s.username,
      lieu: lieu,
      onPublier: () => _publier(titre, presentation, lieu),
    )));
  }

  Future<void> _publier(String titre, String presentation, [String? lieu]) async {
    final s = SessionScope.of(context);
    final premiere = parties.first.vue();
    _n.push(_page(PublicationCombineScreen(etape: EtapePublication.televersement, partie: (1, premiere))));
    try {
      await publierCombine(s, parties, titre: titre, presentation: presentation, lieu: lieu);
      if (!mounted) return;
      _n.pushReplacement(_page(PublicationCombineScreen(etape: EtapePublication.succes, partie: (1, premiere), actions: [() => Navigator.of(context).pop(), () => Navigator.of(context).pop(), null])));
    } catch (_) {
      if (!mounted) return;
      _n.pushReplacement(_page(PublicationCombineScreen(etape: EtapePublication.echec, partie: (1, premiere), actions: [() => _publier(titre, presentation, lieu), () => _n.popUntil((r) => r.isFirst), () => Navigator.of(context).pop()])));
    }
  }

  @override
  Widget build(BuildContext context) => Navigator(
        key: nav,
        onGenerateRoute: (_) => _page(IntroCombineScreen(onFermer: () => Navigator.of(context).pop(), onCreer: _choix)),
      );
}
