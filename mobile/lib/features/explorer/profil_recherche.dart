// 03B — section 31A : profil ouvert depuis les résultats de recherche
// (public, abonné, privé, demande en attente, mon profil).
import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../core/suivis.dart';
import '../../ui/icons.dart';
import '../../ui/pictos.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import '../fil/detail.dart';
import '../fil/fil_screen.dart' show publicationDepuisApi;
import '../profil/personnes.dart' show SuiviLigne;
import '../profil/profil_screen.dart' show ProfilVue, TuileVue, milliers, profilDepuisApi, tuileDepuisApi;
import 'explorer_screen.dart' show GrilleExplorer;

class ProfilRecherche extends StatefulWidget {
  const ProfilRecherche({super.key, this.membreId, this.profil, this.suivi, this.prive = false, this.tuiles = const [], this.onRetour, this.onTuile});

  /// Membre à charger (null : données fournies, captures).
  final String? membreId;
  final ProfilVue? profil;
  /// Relation de suivi ; null : mon propre profil (pas de bouton).
  final SuiviLigne? suivi;
  /// Compte privé non suivi : publications masquées.
  final bool prive;
  final List<TuileVue> tuiles;
  final VoidCallback? onRetour;
  final void Function(TuileVue t)? onTuile;

  @override
  State<ProfilRecherche> createState() => _ProfilRechercheState();
}

class _ProfilRechercheState extends State<ProfilRecherche> {
  late ProfilVue? profil = widget.profil;
  late SuiviLigne? suivi = widget.suivi;
  late bool prive = widget.prive;
  late List<TuileVue> tuiles = widget.tuiles;
  final _brut = <String, Map<String, dynamic>>{};

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (profil == null && widget.membreId != null) _charger();
  }

  Future<void> _charger() async {
    final s = SessionScope.of(context);
    try {
      final r = await s.api.get('/api/social/profile/${widget.membreId}', {'userType': 'student', 'viewerId': s.id});
      if (r is! Map) return;
      final m = Map<String, dynamic>.from(r);
      final moi = Suivis.estMoi(s, widget.membreId) || m['isSelf'] == true;
      final suit = m['isFollowing'] == true;
      final estPrive = m['is_private'] == true || m['isPrivate'] == true;
      final f = moi || suit || !estPrive ? await s.api.get('/api/social/feed', {...s.identity, 'profileUserId': widget.membreId, 'limit': 60}) : const [];
      if (!mounted) return;
      setState(() {
        profil = profilDepuisApi(m, s.api.mediaUrl);
        suivi = moi ? null : (suit ? SuiviLigne.abonne : (m['followRequested'] == true ? SuiviLigne.demande : (estPrive ? SuiviLigne.demander : SuiviLigne.suivre)));
        prive = estPrive && !suit && !moi;
        final lignes = [for (final l in (f is List ? f : const [])) if (l is Map) Map<String, dynamic>.from(l)];
        tuiles = [for (final l in lignes) tuileDepuisApi(l, s.api.mediaUrl)];
        for (final l in lignes) {
          _brut['${l['id']}'] = l;
        }
      });
    } catch (_) {}
  }

  void _ouvrirTuile(TuileVue t) {
    if (widget.onTuile != null) {
      widget.onTuile!(t);
      return;
    }
    final b = _brut[t.id];
    final p = b == null ? null : publicationDepuisApi(b, SessionScope.of(context).api.mediaUrl);
    if (p != null) DetailPublication.ouvrir(context, p, actif: Destination.explorer);
  }

  Future<void> _suivre() async {
    final s = SessionScope.of(context);
    final avant = suivi;
    setState(() => suivi = switch (suivi) {
          SuiviLigne.suivre => SuiviLigne.abonne,
          SuiviLigne.demander => SuiviLigne.demande,
          SuiviLigne.abonne => SuiviLigne.suivre,
          SuiviLigne.demande => SuiviLigne.demander,
          null => null,
        });
    try {
      final r = await s.api.post('/api/social/follow', {'followerId': s.id, 'followerType': s.identity['userType'], 'followingId': profil?.id ?? widget.membreId, 'followingType': 'student'});
      if (r is Map && r.containsKey('followed')) Suivis.instance.maj([profil?.id, widget.membreId], r['followed'] == true);
    } catch (_) {
      if (mounted) setState(() => suivi = avant);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final p = profil;
    return SafeArea(
      bottom: false,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(
          height: 56,
          child: Row(children: [
            const SizedBox(width: 16),
            Touche(libelle: 'Retour', onTap: widget.onRetour ?? () => Navigator.maybePop(context), child: YannIcon(YannIcons.retour, taille: 22, couleur: c.texte)),
            const SizedBox(width: 12),
            Expanded(child: Semantics(header: true, child: Text(p == null ? '' : '@${p.pseudo}', maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi15.copyWith(color: c.texte)))),
          ]),
        ),
        Expanded(
          child: p == null
              ? const SizedBox()
              : SingleChildScrollView(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Padding(padding: const EdgeInsets.fromLTRB(16, 8, 16, 0), child: _apercu(context, p)),
                    const SizedBox(height: 20),
                    if (prive)
                      _Prive()
                    else ...[
                      Container(
                        height: 44,
                        decoration: BoxDecoration(border: Border.symmetric(horizontal: BorderSide(color: c.bordure))),
                        child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                          YannIcon(YannIcons.grille, taille: 20, couleur: c.texte),
                          const SizedBox(width: 8),
                          Text('Publications', style: YannText.semi13.copyWith(color: c.texte)),
                        ]),
                      ),
                      const SizedBox(height: 3),
                      GrilleExplorer(tuiles: tuiles, onTuile: _ouvrirTuile),
                    ],
                  ]),
                ),
        ),
      ]),
    );
  }

  Widget _apercu(BuildContext context, ProfilVue p) {
    final c = YannColors.of(context);
    final meta = YannText.meta12.copyWith(color: c.texteSecondaire);
    Widget compteur(int v, String l) => Expanded(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            Text(milliers(v), maxLines: 1, style: YannText.compteur18.copyWith(color: c.texte)),
            const SizedBox(height: 4),
            Text(l, maxLines: 1, style: YannText.legende10.copyWith(color: c.texteSecondaire)),
          ]),
        );
    final s = suivi;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      SizedBox(
        height: 80,
        child: Row(children: [
          AvatarYann(
            taille: 80,
            image: p.avatar,
            initiales: p.initiales,
            styleInitiales: YannText.titre24,
            bord: p.avatar == null ? null : Colors.transparent,
          ),
          const SizedBox(width: 16),
          compteur(p.publications, 'Publications'),
          const SizedBox(width: 4),
          compteur(p.abonnes, 'Abonnés'),
          const SizedBox(width: 4),
          compteur(p.abonnements, 'Abonnements'),
        ]),
      ),
      const SizedBox(height: 16),
      // Identité : cadre de 40, contenu de 42 centré (Figma).
      SizedBox(
        height: 40,
        child: OverflowBox(
          maxHeight: 42,
          alignment: Alignment.center,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(
              height: 20,
              child: Row(children: [
                Expanded(child: Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi14.copyWith(height: 20 / 14, color: c.texte))),
                if (p.badge) ...[
                  const SizedBox(width: 6),
                  const SizedBox.square(dimension: 18, child: Center(child: Pictogramme(picBadgeOfficiel, taille: Size(17, 17)))),
                ],
              ]),
            ),
            const SizedBox(height: 4),
            SizedBox(
              height: 18,
              child: Row(children: [Text('@${p.pseudo}', style: meta), const SizedBox(width: 6), Text('·', style: meta)]),
            ),
          ]),
        ),
      ),
      if (p.bio.isNotEmpty) ...[
        const SizedBox(height: 16),
        Text(p.bio, style: YannText.menu14.copyWith(color: c.texte)),
      ],
      if (s != null) ...[
        const SizedBox(height: 16),
        _BoutonSuivi(s, onTap: _suivre),
      ],
    ]);
  }
}

class _BoutonSuivi extends StatelessWidget {
  const _BoutonSuivi(this.s, {this.onTap});
  final SuiviLigne s;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final (libelle, plein) = switch (s) {
      SuiviLigne.suivre => ('Suivre', true),
      SuiviLigne.abonne => ('Abonné', false),
      SuiviLigne.demander => ('Demander', true),
      SuiviLigne.demande => ('Demandé', false),
    };
    return Semantics(
      button: true,
      label: libelle,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          height: 44,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: plein ? c.actionFond : c.surface,
            border: Border.all(color: plein ? c.actionFond : c.bordure),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Text(libelle, style: (plein ? YannText.semi13 : YannText.semi15).copyWith(color: plein ? c.actionTexte : c.texte)),
        ),
      ),
    );
  }
}

/// « Ce compte est privé » : marges 32, haut 64, cadenas 32, titre 20/29, texte 14/20,3.
class _Prive extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(32, 64, 32, 0),
      child: Column(children: [
        YannIcon(YannIcons.cadenas, taille: 32, couleur: c.texte),
        const SizedBox(height: 16),
        Semantics(header: true, child: Text('Ce compte est privé', textAlign: TextAlign.center, style: YannText.titre20.copyWith(color: c.texte))),
        const SizedBox(height: 16),
        Text('Ses publications sont réservées aux abonnés approuvés.', textAlign: TextAlign.center, style: YannText.menu14.copyWith(color: c.texteSecondaire)),
      ]),
    );
  }
}
