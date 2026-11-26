// 08A — section 96 « Activité et notifications » : filtres, notifications, décisions, états.
import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import '../fil/commentaires.dart' show momentCourt;

/// Deux mises en page du Figma : liste continue (96.1-96.6) ou cartes (96.7 et suivants).
enum VarianteActivite { liste, cartes }

class NotifVue {
  const NotifVue({
    required this.texte,
    this.id = '',
    this.initiales,
    this.avatar,
    this.icone,
    this.badge,
    this.temps,
    this.etat,
    this.nonLu = false,
    this.actions = const [],
    this.vignette,
    this.categorie = '',
  });
  final String id, texte, categorie;
  final String? initiales, badge, temps, etat;
  final ImageProvider? avatar, vignette;
  final BrainetIconData? icone;
  final bool nonLu;
  /// (libellé, principal)
  final List<(String, bool)> actions;
}

enum TypeBloc { periode, notif, actions, texte, vide, squelette }

class BlocActivite {
  const BlocActivite._(this.type, {this.texte = '', this.texte2 = '', this.notif, this.actionsListe = const [], this.titre = false});
  const BlocActivite.periode(String t) : this._(TypeBloc.periode, texte: t);
  const BlocActivite.notif(NotifVue n) : this._(TypeBloc.notif, notif: n);
  const BlocActivite.actions(List<(String, bool)> a) : this._(TypeBloc.actions, actionsListe: a);
  const BlocActivite.texte(String t, {bool titre = false}) : this._(TypeBloc.texte, texte: t, titre: titre);
  const BlocActivite.vide(String t, String t2) : this._(TypeBloc.vide, texte: t, texte2: t2);
  const BlocActivite.squelette() : this._(TypeBloc.squelette);
  final TypeBloc type;
  final String texte, texte2;
  final NotifVue? notif;
  final List<(String, bool)> actionsListe;
  final bool titre;
}

/// Écran « Activité ».
class ActiviteScreen extends StatefulWidget {
  const ActiviteScreen({
    super.key,
    this.variante = VarianteActivite.cartes,
    this.filtres = const ['Tout', 'Interactions', 'Abonnements', 'Mentions', 'Communautés'],
    this.filtre = 'Tout',
    this.blocs,
    this.onAction,
  });
  final VarianteActivite variante;
  final List<String> filtres;
  final String filtre;
  /// Captures : contenu imposé (sinon notifications du serveur).
  final List<BlocActivite>? blocs;
  final void Function(NotifVue n, String action)? onAction;

  @override
  State<ActiviteScreen> createState() => _ActiviteScreenState();
}

class _ActiviteScreenState extends State<ActiviteScreen> {
  late String filtre = widget.filtre;
  late List<BlocActivite> blocs = widget.blocs ?? const [BlocActivite.squelette(), BlocActivite.squelette(), BlocActivite.squelette(), BlocActivite.squelette(), BlocActivite.texte('Chargement de votre activité…')];
  List<NotifVue> _toutes = const [];

  @override
  void initState() {
    super.initState();
    if (widget.blocs == null) WidgetsBinding.instance.addPostFrameCallback((_) => unawaited(charger()));
  }

  Session get _s => SessionScope.of(context);

  static const _categories = {
    'Interactions': {'like', 'comment', 'reply', 'repost', 'share'},
    'Abonnements': {'follow', 'follow_request', 'follow_accepted'},
    'Mentions': {'mention', 'tag', 'collaboration'},
    'Communautés': {'group', 'community', 'group_invite'},
  };

  Future<void> charger() async {
    try {
      final r = await _s.api.get('/api/notifications/${_s.id}');
      final l = <NotifVue>[];
      for (final n in (r is List ? r : (r is Map && r['notifications'] is List ? r['notifications'] as List : const []))) {
        if (n is! Map) continue;
        final type = '${n['type'] ?? ''}';
        final nom = '${n['actor_name'] ?? n['emitter_name'] ?? ''}';
        final lu = n['is_read'] == true || n['read'] == true;
        l.add(NotifVue(
          id: '${n['id']}',
          texte: '${n['message'] ?? n['content'] ?? n['title'] ?? ''}',
          initiales: initialesDe(nom.isEmpty ? 'Brainet' : nom),
          temps: momentCourt(DateTime.tryParse('${n['created_at'] ?? ''}')?.toLocal() ?? DateTime.now()),
          etat: lu ? 'Lue' : 'Non lue',
          nonLu: !lu,
          categorie: type,
          actions: switch (type) {
            'follow_request' || 'collaboration' || 'group_invite' => const [('Accepter', false), ('Refuser', false)],
            'follow' => const [('Suivre', false)],
            'comment' || 'reply' => const [('Voir le commentaire', false)],
            _ => n['post_id'] != null ? const [('Ouvrir la publication', false)] : const [],
          },
        ));
      }
      if (mounted) setState(() {
        _toutes = l;
        _filtrer();
      });
    } catch (_) {
      if (mounted) {
        setState(() => blocs = const [BlocActivite.texte('Impossible de charger l’activité', titre: true), BlocActivite.texte('Vérifiez votre connexion et réessayez.'), BlocActivite.actions([('Réessayer', true)])]);
      }
    }
  }

  void _filtrer() {
    final cat = _categories[filtre];
    final l = cat == null ? _toutes : _toutes.where((n) => cat.contains(n.categorie)).toList();
    blocs = l.isEmpty
        ? const [BlocActivite.vide('Aucune nouvelle activité', 'Les interactions avec votre compte apparaîtront ici.')]
        : [
            for (final n in l) ...[
              BlocActivite.notif(NotifVue(texte: n.texte, id: n.id, initiales: n.initiales, temps: n.temps, etat: n.etat, nonLu: n.nonLu, categorie: n.categorie)),
              if (n.actions.isNotEmpty) BlocActivite.actions(n.actions),
            ],
          ];
  }

  Future<void> _toutLu() async {
    if (widget.blocs != null) return;
    setState(() => blocs = [const BlocActivite.texte('Mise à jour en cours. Vos notifications ne sont pas encore marquées comme lues.'), ...blocs]);
    try {
      await _s.api.post('/api/notifications/${_s.id}/read-all', const {});
      if (!mounted) return;
      setState(() {
        _toutes = [for (final n in _toutes) NotifVue(texte: n.texte, id: n.id, initiales: n.initiales, temps: n.temps, etat: 'Lue', categorie: n.categorie, actions: n.actions)];
        _filtrer();
        blocs = [const BlocActivite.texte('Toutes vos notifications ont été marquées comme lues.'), ...blocs];
      });
    } catch (_) {
      if (mounted) setState(_filtrer);
    }
  }

  void _choisir(String f) => setState(() {
        filtre = f;
        if (widget.blocs == null) _filtrer();
      });

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final liste = widget.variante == VarianteActivite.liste;
    return ColoredBox(
      color: c.fond,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: MediaQuery.paddingOf(context).top),
        SizedBox(
          height: 56,
          child: Row(children: [
            const SizedBox(width: 8),
            Touche(libelle: 'Retour', onTap: () => Navigator.maybePop(context), child: BrainetIcon(BrainetIcons.retour, taille: 22, couleur: c.texte)),
            const SizedBox(width: 4),
            Expanded(child: Semantics(header: true, child: Text('Activité', style: BrainetText.titre17.copyWith(height: 20.6 / 17, color: c.texte)))),
          ]),
        ),
        Expanded(child: liste ? _liste(c) : _cartes(c)),
      ]),
    );
  }

  // ——— Variante « liste » (96.1-96.6)
  Widget _liste(BrainetColors c) => ListView(padding: EdgeInsets.zero, children: [
        SizedBox(
          height: 44,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(children: [
              Expanded(child: Text('Votre activité', style: BrainetText.semi12Auto.copyWith(fontVariations: const [FontVariation.weight(400)], color: c.texteSecondaire))),
              _Lien('Tout marquer comme lu', _toutLu, Text('Tout marquer comme lu', style: BrainetText.semi12Auto.copyWith(color: c.texte))),
            ]),
          ),
        ),
        SizedBox(
          height: 52,
          child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.fromLTRB(16, 8, 16, 8), children: [
            for (final (i, f) in widget.filtres.indexed) ...[
              if (i > 0) const SizedBox(width: 8),
              _Lien(
                'Filtre $f',
                () => _choisir(f),
                Container(
                  height: 36,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: f == filtre ? c.actionFond : c.surface, borderRadius: BorderRadius.circular(18)),
                  child: Text(f, style: BrainetText.semi12Auto.copyWith(fontVariations: const [FontVariation.weight(500)], color: f == filtre ? c.actionTexte : c.texteSecondaire)),
                ),
              ),
            ],
          ]),
        ),
        for (final b in blocs)
          switch (b.type) {
            TypeBloc.periode => SizedBox(
                height: 40,
                child: Padding(padding: const EdgeInsets.fromLTRB(16, 12, 16, 0), child: Text(b.texte, style: BrainetText.regular13.copyWith(color: c.texte))),
              ),
            TypeBloc.notif => _LigneListe(b.notif!, onAction: (a) => widget.onAction?.call(b.notif!, a)),
            _ => _blocCommun(c, b),
          },
      ]);

  // ——— Variante « cartes » (96.7 et suivants)
  Widget _cartes(BrainetColors c) {
    final rangees = <List<String>>[for (var i = 0; i < widget.filtres.length; i += 3) widget.filtres.sublist(i, i + 3 > widget.filtres.length ? widget.filtres.length : i + 3)];
    final enfants = <Widget>[
      _BoutonAction('Tout marquer comme lu', false, _toutLu),
      Column(children: [
        for (final (r, rangee) in rangees.indexed) ...[
          if (r > 0) const SizedBox(height: 8),
          Row(children: [
            for (final (i, f) in rangee.indexed) ...[
              if (i > 0) const SizedBox(width: 8),
              _Lien(
                'Filtre $f',
                () => _choisir(f),
                Container(
                  width: 110,
                  height: 44,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: f == filtre ? c.actionFond : c.surfaceTertiaire, borderRadius: BorderRadius.circular(22)),
                  child: Text(f, style: (f == filtre ? BrainetText.semi12 : BrainetText.meta12).copyWith(height: 1.5, color: f == filtre ? c.actionTexte : c.texteSecondaire)),
                ),
              ),
            ],
          ]),
        ],
      ]),
      for (final b in blocs) b.type == TypeBloc.notif ? _Carte(b.notif!) : _blocCommun(c, b),
    ];
    return ListView(padding: const EdgeInsets.fromLTRB(16, 12, 16, 16), children: [
      for (var i = 0; i < enfants.length; i++) ...[if (i > 0) const SizedBox(height: 12), enfants[i]],
    ]);
  }

  Widget _blocCommun(BrainetColors c, BlocActivite b) => switch (b.type) {
        TypeBloc.actions => Row(children: [
            for (final (i, (l, p)) in b.actionsListe.indexed) ...[
              if (i > 0) const SizedBox(width: 8),
              Expanded(child: _BoutonAction(l, p, () => l == 'Réessayer' ? charger() : null)),
            ],
          ]),
        TypeBloc.texte => Semantics(
            liveRegion: true,
            child: Text(b.texte, style: b.titre ? BrainetText.titre18.copyWith(color: c.texte) : BrainetText.texte14.copyWith(color: c.texteSecondaire)),
          ),
        TypeBloc.vide => Padding(
            padding: const EdgeInsets.all(24),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(b.texte, style: BrainetText.titre18.copyWith(color: c.texte)),
              const SizedBox(height: 12),
              Text(b.texte2, style: BrainetText.texte14.copyWith(color: c.texteSecondaire)),
            ]),
          ),
        TypeBloc.squelette => Container(
            height: 56,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(width: 240, height: 12, decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: BorderRadius.circular(4))),
              const SizedBox(height: 8),
              Container(width: 180, height: 12, decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: BorderRadius.circular(4))),
            ]),
          ),
        _ => const SizedBox.shrink(),
      };
}

class _Lien extends StatelessWidget {
  const _Lien(this.libelle, this.onTap, this.child);
  final String libelle;
  final VoidCallback? onTap;
  final Widget child;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: libelle,
        excludeSemantics: true,
        child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: onTap, child: child),
      );
}

class _BoutonAction extends StatelessWidget {
  const _BoutonAction(this.libelle, this.principal, this.onTap);
  final String libelle;
  final bool principal;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return _Lien(
      libelle,
      onTap,
      Container(
        height: 48,
        alignment: Alignment.center,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(color: principal ? c.actionFond : c.surfaceTertiaire, borderRadius: BorderRadius.circular(8)),
        child: Text(libelle, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.bouton14.copyWith(color: principal ? c.actionTexte : c.texte)),
      ),
    );
  }
}

Widget _avatarOuIcone(BrainetColors c, NotifVue n) => n.icone != null
    ? Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle),
        alignment: Alignment.center,
        child: BrainetIcon(n.icone!, taille: 22, couleur: c.texte),
      )
    : AvatarBrainet(taille: 44, image: n.avatar, initiales: n.initiales ?? '', styleInitiales: BrainetText.medium13);

Widget _point(BrainetColors c) => Semantics(label: 'Non lue', child: Container(width: 6, height: 6, decoration: BoxDecoration(color: c.texte, shape: BoxShape.circle)));

/// Ligne de la variante « liste » : fond surface, actions dans la ligne, vignette 44 × 56.
class _LigneListe extends StatelessWidget {
  const _LigneListe(this.n, {this.onAction});
  final NotifVue n;
  final void Function(String a)? onAction;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final petit = BrainetText.semi12Auto.copyWith(fontSize: 11, height: 13.3 / 11, fontVariations: const [FontVariation.weight(400)], color: c.texteSecondaire);
    return Container(
      color: c.surface,
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _avatarOuIcone(c, n),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(child: Text(n.texte, style: BrainetText.regular13.copyWith(height: 18.2 / 13, color: c.texte))),
              if (n.nonLu) ...[const SizedBox(width: 8), Padding(padding: const EdgeInsets.only(top: 6), child: _point(c))],
            ]),
            if (n.badge != null) ...[const SizedBox(height: 4), Text(n.badge!, style: petit.copyWith(fontVariations: const [FontVariation.weight(600)]))],
            if (n.temps != null) ...[const SizedBox(height: 4), Text(n.temps!, style: petit)],
            if (n.actions.isNotEmpty) ...[
              const SizedBox(height: 4),
              Row(children: [
                for (final (i, (l, p)) in n.actions.indexed) ...[
                  if (i > 0) const SizedBox(width: 8),
                  Expanded(
                    child: _Lien(
                      l,
                      () => onAction?.call(l),
                      Container(
                        height: 44,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: p ? c.actionFond : c.surface,
                          border: Border.all(color: p ? c.actionFond : c.bordure),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(l, style: BrainetText.semi13.copyWith(color: p ? c.actionTexte : c.texte)),
                      ),
                    ),
                  ),
                ],
              ]),
            ],
          ]),
        ),
        if (n.vignette != null) ...[
          const SizedBox(width: 12),
          ClipRRect(borderRadius: BorderRadius.circular(4), child: Container(width: 44, height: 56, decoration: BoxDecoration(image: DecorationImage(image: n.vignette!, fit: BoxFit.cover)))),
        ],
      ]),
    );
  }
}

/// Carte « Brainet/Profil/Notification » : rayon 8, avatar 44, texte 14, temps et état 12, point non lu.
class _Carte extends StatelessWidget {
  const _Carte(this.n);
  final NotifVue n;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _avatarOuIcone(c, n),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(n.texte, style: BrainetText.texte14.copyWith(color: c.texte)),
            if (n.temps != null) ...[const SizedBox(height: 4), Text(n.temps!, style: BrainetText.meta12.copyWith(color: c.texteSecondaire))],
            if (n.etat != null) ...[const SizedBox(height: 4), Text(n.etat!, style: BrainetText.meta12.copyWith(color: c.texteSecondaire))],
          ]),
        ),
        const SizedBox(width: 12),
        SizedBox(width: 6, child: n.nonLu ? _point(c) : null),
      ]),
    );
  }
}
