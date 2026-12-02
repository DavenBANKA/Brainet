// Reels (04) branchés sur l'API : flux « Pour vous » / « Abonnements », lecture,
// J'aime, commentaires, republication, enregistrement, partage, suivi de l'auteur.
import '../appels/lives.dart';
import 'package:flutter/material.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../core/suivis.dart';
import '../../ui/icons.dart';
import '../creation/creer.dart';
import '../fil/commentaires.dart';
import '../fil/fil_screen.dart' show publicationDepuisApi;
import '../fil/partage.dart';
import '../media.dart';
import '../profil/profil_screen.dart';
import 'reels_screen.dart';

/// Reel affiché : vue du lecteur + données utiles aux actions.
class _Reel {
  _Reel({required this.id, required this.auteurId, required this.video, required this.vue, this.mien = false, this.legendeLongue = false});
  final String id, auteurId;
  final String? video;
  ReelVue vue;
  final bool mien, legendeLongue;
  String? republication;
}

ReelVue _copie(ReelVue r, {bool? aime, int? jaime, bool? republie, int? republications, bool? enregistre, SuiviReel? suivi, int? commentaires}) => ReelVue(
      nom: r.nom,
      pseudo: r.pseudo,
      legende: r.legende,
      legendeComplete: r.legendeComplete,
      avatar: r.avatar,
      initiales: r.initiales,
      couverture: r.couverture,
      suivi: suivi ?? r.suivi,
      prive: r.prive,
      officiel: r.officiel,
      jaime: jaime ?? r.jaime,
      commentaires: commentaires ?? r.commentaires,
      republications: republications ?? r.republications,
      aime: aime ?? r.aime,
      republie: republie ?? r.republie,
      enregistre: enregistre ?? r.enregistre,
      date: r.date,
    );

class ReelsEnDirect extends StatefulWidget {
  const ReelsEnDirect({super.key});
  @override
  State<ReelsEnDirect> createState() => _ReelsEnDirectState();
}

class _ReelsEnDirectState extends State<ReelsEnDirect> {
  late final Session _s = SessionScope.of(context);
  int _flux = 0;
  List<_Reel>? _reels;
  bool _erreur = false;
  int _index = 0;
  bool _pause = false, _son = true, _developpe = false;
  String? _toast;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_reels == null && !_erreur) _charger();
  }

  Future<void> _charger() async {
    setState(() => (_erreur = false, _reels = null));
    try {
      final r = await _s.api.get('/api/social/feed', {..._s.identity, 'mediaType': 'reel', if (_flux == 1) 'scope': 'following', 'limit': 50});
      final liste = <_Reel>[];
      for (final m in rows(r)) {
        final p = publicationDepuisApi(m, _s.api.mediaUrl);
        if (p == null) continue;
        final a = m['author'] is Map ? Map<String, dynamic>.from(m['author']) : const <String, dynamic>{};
        final auteurId = '${m['author_id'] ?? a['id'] ?? ''}';
        final mien = Suivis.estMoi(_s, auteurId) || Suivis.estMoi(_s, '${a['uid'] ?? ''}') || Suivis.estMoi(_s, '${a['id'] ?? ''}');
        final suit = m['isFollowing'] == true || a['isFollowing'] == true || _flux == 1 || Suivis.instance.suit(auteurId) || Suivis.instance.suit('${a['uid'] ?? ''}');
        final texte = p.texte.isEmpty ? p.titre : p.texte;
        final court = texte.length > 90 ? '${texte.substring(0, 90).trimRight()}…' : texte;
        final url = '${m['media_url'] ?? ''}';
        liste.add(_Reel(
          id: p.id,
          auteurId: auteurId,
          video: p.videoUrl ?? (url.isEmpty || url.trim().startsWith('{') || url.trim().startsWith('[') ? null : _s.api.mediaUrl(url)),
          mien: mien,
          legendeLongue: texte.length > 90,
          vue: ReelVue(
            nom: p.nom,
            pseudo: p.pseudo.startsWith('@') ? p.pseudo : '@${p.pseudo}',
            legende: court,
            legendeComplete: texte,
            avatar: p.avatar,
            initiales: p.initiales,
            couverture: p.media,
            suivi: mien ? SuiviReel.aucun : (suit ? SuiviReel.abonne : SuiviReel.suivre),
            officiel: p.officiel,
            jaime: p.jaime,
            commentaires: p.commentaires,
            republications: p.republications,
            aime: p.aime,
            republie: p.republie,
            enregistre: p.enregistre,
            date: p.dateLongue.isEmpty ? p.date : p.dateLongue,
          ),
        ));
      }
      if (mounted) setState(() => (_reels = liste, _index = 0));
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  void _maj(_Reel r, ReelVue v) => setState(() => r.vue = v);

  void _montrer(String t) {
    setState(() => _toast = t);
    Future.delayed(const Duration(seconds: 3), () {
      if (mounted && _toast == t) setState(() => _toast = null);
    });
  }

  Future<void> _jaime(_Reel r) async {
    final avant = r.vue;
    _maj(r, _copie(avant, aime: !avant.aime, jaime: avant.jaime + (avant.aime ? -1 : 1)));
    try {
      final x = await _s.api.post('/api/social/posts/${r.id}/like', _s.identity);
      if (x is Map && mounted) {
        final aime = x['liked'] ?? x['isLiked'];
        final n = x['likes_count'] ?? x['likesCount'];
        _maj(r, _copie(r.vue, aime: aime is bool ? aime : null, jaime: n is num ? n.toInt() : null));
      }
    } catch (_) {
      if (mounted) _maj(r, avant);
    }
  }

  Future<void> _enregistrer(_Reel r) async {
    final avant = r.vue;
    _maj(r, _copie(avant, enregistre: !avant.enregistre));
    try {
      await _s.api.post('/api/favorites/toggle', {..._s.identity, 'itemId': r.id, 'itemType': 'post'});
      if (mounted) _montrer(avant.enregistre ? 'Retiré des favoris' : 'Reel enregistré');
    } catch (_) {
      if (mounted) _maj(r, avant);
    }
  }

  Future<void> _republier(_Reel r) async {
    final avant = r.vue;
    if (avant.republie) {
      _maj(r, _copie(avant, republie: false, republications: avant.republications > 0 ? avant.republications - 1 : 0));
      final id = r.republication;
      r.republication = null;
      if (id == null) return;
      try {
        await _s.api.delete('/api/social/posts/$id', _s.identity);
      } catch (_) {
        if (mounted) _maj(r, avant);
      }
      return;
    }
    final ok = await showDialog<bool>(
      context: context,
      barrierColor: Colors.transparent,
      builder: (c) => GestureDetector(
        onTap: () => Navigator.pop(c, false),
        child: const DialogueReel(titre: 'Republier ce Reel ?', texte: 'Il apparaîtra dans le fil de vos abonnés.', principal: 'Republier'),
      ),
    );
    if (ok != true) return;
    _maj(r, _copie(avant, republie: true, republications: avant.republications + 1));
    try {
      final x = await _s.api.post('/api/social/posts/${r.id}/repost', {'authorId': _s.id, 'authorType': 'student', 'content': ''});
      if (x is Map && x['id'] != null) r.republication = '${x['id']}';
      if (mounted) _montrer('Reel republié');
    } catch (_) {
      if (mounted) _maj(r, avant);
    }
  }

  Future<void> _suivre(_Reel r) async {
    final avant = r.vue;
    if (avant.suivi == SuiviReel.abonne) return;
    _maj(r, _copie(avant, suivi: SuiviReel.abonne));
    try {
      final suivi = await Suivis.instance.basculer(_s, r.auteurId);
      // L'appui a annulé un abonnement existant (état périmé) : on le rétablit aussitôt.
      if (!suivi) await Suivis.instance.basculer(_s, r.auteurId);
      if (mounted) _actualiserSuivi();
    } catch (_) {
      if (mounted) _maj(r, avant);
    }
  }

  /// Tous les Reels du même auteur prennent le nouvel état.
  void _actualiserSuivi() {
    for (final x in _reels ?? const <_Reel>[]) {
      if (x.mien) continue;
      final suit = Suivis.instance.suit(x.auteurId);
      final voulu = suit ? SuiviReel.abonne : SuiviReel.suivre;
      if (x.vue.suivi != voulu && suit) _maj(x, _copie(x.vue, suivi: voulu));
    }
  }

  Future<void> _commenter(_Reel r) async {
    final n = await PanneauCommentaires.ouvrir(context, postId: r.id, total: r.vue.commentaires);
    if (n != null && mounted) _maj(r, _copie(r.vue, commentaires: n));
  }

  void _auteur(_Reel r) {
    if (r.auteurId.isEmpty) return;
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: ProfilScreen(membreId: r.auteurId))));
  }

  @override
  Widget build(BuildContext context) {
    final reels = _reels;
    Widget lecteur;
    if (_erreur) {
      lecteur = EtatReel(icone: YannIcons.alerte, titre: 'Les Reels n’ont pas pu être chargés', texte: 'Vérifiez votre connexion puis réessayez.', principal: 'Réessayer', onPrincipal: _charger);
    } else if (reels == null) {
      lecteur = const Center(child: SizedBox.square(dimension: 32, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)));
    } else if (reels.isEmpty) {
      lecteur = EtatReel(
        icone: YannIcons.video,
        titre: _flux == 1 ? 'Aucun Reel de vos abonnements' : 'Aucun Reel pour le moment',
        texte: 'Créez une vidéo courte pour la partager ici.',
        principal: 'Créer un Reel',
        onPrincipal: _camera,
      );
    } else {
      lecteur = PageView.builder(
        scrollDirection: Axis.vertical,
        itemCount: reels.length,
        onPageChanged: (i) => setState(() => (_index = i, _pause = false, _developpe = false)),
        itemBuilder: (context, i) {
          final r = reels[i];
          final actif = i == _index;
          return LecteurReel(
            r: r.vue,
            mien: r.mien,
            pause: actif && _pause,
            developpe: actif && _developpe,
            fond: r.video == null ? null : MediaView(source: r.video, type: 'reel', active: actif && !_pause, nu: true),
            onTouche: () => setState(() => _pause = !_pause),
            onAuteur: () => _auteur(r),
            onSuivre: () => _suivre(r),
            onPlus: r.legendeLongue ? () => setState(() => _developpe = !_developpe) : null,
            onJaime: () => _jaime(r),
            onCommenter: () => _commenter(r),
            onRepublier: () => _republier(r),
            onEnregistrer: () => _enregistrer(r),
            onPartager: () => PanneauPartage.ouvrir(context, postId: r.id, titre: r.vue.legende),
          );
        },
      );
    }
    return ReelsScreen(
      lecteur: lecteur,
      son: _son,
      flux: _flux,
      live: true,
      onSon: () => setState(() => _son = !_son),
      onCamera: _camera,
      onFlux: (f) {
        if (f == 2) {
          Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const LivesEnDirect()));
          return;
        }
        if (f == _flux) return;
        setState(() => _flux = f);
        _charger();
      },
      toast: _toast == null ? null : ConfirmationReel(_toast!),
    );
  }

  Future<void> _camera() async {
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const CreerScreen(format: 'reel')));
    if (mounted) _charger();
  }
}
