// 07A — section 64 : « Mentionner des personnes » (comptes récents, recherche,
// aucun résultat, compte non mentionnable, limite, chargement, échec,
// identification sur la photo).
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../ui/social_kit.dart' show initialesDe;
import '../../ui/tokens.dart';
import '../explorer/explorer_screen.dart' show LigneResultatPersonne;
import '../profil/personnes.dart' show PersonneVue;
import 'creation_screen.dart';
import 'galerie.dart' show NoticeCreation;

enum EtatMentions { pret, aucun, nonMentionnable, limite, chargement, echec }

class MentionsScreen extends StatefulWidget {
  const MentionsScreen({
    super.key,
    this.recents = const [],
    this.selection = const [],
    this.requete = '',
    this.etat = EtatMentions.pret,
    this.photo,
    this.etiquette,
    this.clavier,
    this.maximum = 20,
    this.onTerminer,
  });
  final List<PersonneVue> recents;
  /// Identifiants sélectionnés, dans l'ordre.
  final List<String> selection;
  final String requete;
  final EtatMentions etat;
  /// Identification sur la photo : média et étiquette posée.
  final ImageProvider? photo;
  final String? etiquette;
  final Widget? clavier;
  final int maximum;
  final ValueChanged<List<PersonneVue>>? onTerminer;
  @override
  State<MentionsScreen> createState() => _MentionsScreenState();
}

class _MentionsScreenState extends State<MentionsScreen> {
  late final requete = TextEditingController(text: widget.requete);
  final focus = FocusNode();
  late List<PersonneVue> personnes = widget.recents;
  late List<PersonneVue> choisis = [for (final id in widget.selection) ...widget.recents.where((p) => p.id == id)];
  late EtatMentions etat = widget.etat;
  var _demande = 0;

  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    requete.dispose();
    focus.dispose();
    super.dispose();
  }

  Future<void> _chercher(String q) async {
    final n = ++_demande;
    if (q.trim().isEmpty) {
      setState(() {
        personnes = widget.recents;
        etat = EtatMentions.pret;
      });
      return;
    }
    setState(() => etat = EtatMentions.chargement);
    final s = SessionScope.of(context);
    try {
      final data = await s.api.get('/api/social/explore', {'q': q.trim(), 'userId': s.id});
      if (!mounted || n != _demande) return;
      final trouves = [
        for (final p in rows(data, 'students'))
          PersonneVue(
            id: '${p['id']}',
            nom: displayName(p),
            pseudo: '${p['username'] ?? ''}',
            initiales: initialesDe(displayName(p)),
            avatar: '${p['avatar_url'] ?? ''}'.isEmpty ? null : CachedNetworkImageProvider(s.api.mediaUrl('${p['avatar_url']}')),
          ),
      ];
      setState(() {
        personnes = trouves;
        etat = trouves.isEmpty ? EtatMentions.aucun : EtatMentions.pret;
      });
    } catch (_) {
      if (mounted && n == _demande) setState(() => etat = EtatMentions.echec);
    }
  }

  void _basculer(PersonneVue p) => setState(() {
        if (choisis.any((x) => x.id == p.id)) {
          choisis = [...choisis]..removeWhere((x) => x.id == p.id);
          if (etat == EtatMentions.limite) etat = EtatMentions.pret;
        } else if (choisis.length >= widget.maximum) {
          etat = EtatMentions.limite;
        } else {
          choisis = [...choisis, p];
        }
      });

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final info = YannText.regular13h189.copyWith(color: c.texteSecondaire);
    final actif = widget.clavier != null || focus.hasFocus;
    final style = YannText.regular15.copyWith(color: c.texte);
    final indisponible = etat == EtatMentions.nonMentionnable;
    final lignes = [
      for (final (i, p) in (etat == EtatMentions.chargement ? personnes.take(1) : personnes).indexed)
        LigneResultatPersonne(
          p,
          libelleBouton: etat == EtatMentions.chargement
              ? 'Chargement'
              : indisponible && i == 0
                  ? 'Indisponible'
                  : choisis.any((x) => x.id == p.id)
                      ? 'Sélectionné'
                      : 'Sélectionner',
          boutonPlein: true,
          onSuivre: indisponible && i == 0 ? null : () => _basculer(p),
        ),
    ];
    final corps = <Widget>[
      Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Rechercher une personne', style: YannText.medium13.copyWith(color: c.texteSecondaire)),
        const SizedBox(height: 8),
        Container(
          constraints: const BoxConstraints(minHeight: 52),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
          foregroundDecoration: BoxDecoration(border: Border.all(color: actif ? c.texte : c.bordure), borderRadius: BorderRadius.circular(8)),
          child: TextField(
            controller: requete,
            focusNode: focus,
            onChanged: _chercher,
            showCursor: widget.clavier == null,
            cursorColor: c.texte,
            style: style,
            decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none),
          ),
        ),
      ]),
      if (choisis.isNotEmpty)
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final p in choisis) PastilleCreation('${p.nom.split(' ').first} ×', onTap: () => _basculer(p)),
        ]),
      if (widget.photo != null) ...[
        SizedBox(
          height: 240,
          child: Stack(fit: StackFit.expand, children: [
            Image(image: widget.photo!, fit: BoxFit.cover),
            if (widget.etiquette != null)
              Positioned(
                left: 128,
                top: 156,
                child: Container(
                  width: 156,
                  padding: const EdgeInsets.fromLTRB(8, 8, 8, 8),
                  decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
                  child: Text(widget.etiquette!, style: YannText.regular13h189.copyWith(color: c.texte)),
                ),
              ),
          ]),
        ),
        Text('Touchez une zone, puis choisissez une personne.', style: info),
      ],
      Text(widget.requete.isNotEmpty && etat == EtatMentions.pret ? 'Résultats' : 'Comptes récents', style: info),
      if (etat == EtatMentions.aucun) const NoticeCreation('Aucune personne trouvée', 'Essayez un autre nom ou pseudo.'),
      if (etat == EtatMentions.chargement) const NoticeCreation('Recherche en cours…'),
      if (etat == EtatMentions.echec) ...[
        const NoticeCreation('La recherche n’a pas abouti', 'Vos personnes sélectionnées sont conservées.'),
        ActionCreation('Réessayer', principale: true, onTap: () => _chercher(requete.text)),
      ],
      if (etat != EtatMentions.aucun && etat != EtatMentions.echec) ...lignes,
      if (indisponible) const NoticeCreation('Ce compte ne peut pas être mentionné', 'Ses paramètres ne permettent pas les mentions.'),
      if (etat == EtatMentions.limite) const NoticeCreation('Limite de mentions atteinte', 'Retirez une personne pour en sélectionner une autre.'),
      Text('Les personnes sélectionnées seront mentionnées dans votre légende.', style: YannText.regular12.copyWith(height: 1.45, color: c.texteSecondaire)),
    ];
    final page = Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      EnTeteCreation(
        'Mentionner des personnes',
        retour: true,
        action: 'Terminer',
        actionActive: true,
        onAction: () {
          widget.onTerminer?.call(choisis);
          Navigator.maybePop(context, choisis);
        },
      ),
      Expanded(
        child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
          for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), x],
        ]),
      ),
      ?widget.clavier,
    ]);
    return SafeArea(bottom: widget.clavier == null, child: page);
  }
}
