// 07A — section 67 : « Inviter des collaborateurs » (aucun, sélection,
// sans résultat, non éligible, limite, invitation en attente/acceptée/refusée,
// recherche, chargement, échec).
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

enum EtatCollaborateurs { pret, sansResultat, nonEligible, limite, attente, acceptee, refusee, chargement, echec }

class CollaborateursScreen extends StatefulWidget {
  const CollaborateursScreen({
    super.key,
    this.recents = const [],
    this.selection = const [],
    this.requete = '',
    this.etat = EtatCollaborateurs.pret,
    this.photo,
    this.clavier,
    this.maximum = 3,
    this.onTerminer,
  });
  final List<PersonneVue> recents;
  final List<String> selection;
  final String requete;
  final EtatCollaborateurs etat;
  /// Média de la publication (suivi de l'invitation).
  final ImageProvider? photo;
  final Widget? clavier;
  final int maximum;
  final ValueChanged<List<PersonneVue>>? onTerminer;
  @override
  State<CollaborateursScreen> createState() => _CollaborateursScreenState();
}

class _CollaborateursScreenState extends State<CollaborateursScreen> {
  late final requete = TextEditingController(text: widget.requete);
  final focus = FocusNode();
  late List<PersonneVue> personnes = widget.recents;
  late List<PersonneVue> choisis = [for (final id in widget.selection) ...widget.recents.where((p) => p.id == id)];
  late EtatCollaborateurs etat = widget.etat;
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
        etat = EtatCollaborateurs.pret;
      });
      return;
    }
    setState(() => etat = EtatCollaborateurs.chargement);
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
        etat = trouves.isEmpty ? EtatCollaborateurs.sansResultat : EtatCollaborateurs.pret;
      });
    } catch (_) {
      if (mounted && n == _demande) setState(() => etat = EtatCollaborateurs.echec);
    }
  }

  void _basculer(PersonneVue p) => setState(() {
        if (choisis.any((x) => x.id == p.id)) {
          choisis = [...choisis]..removeWhere((x) => x.id == p.id);
          if (etat == EtatCollaborateurs.limite) etat = EtatCollaborateurs.pret;
        } else if (choisis.length >= widget.maximum) {
          etat = EtatCollaborateurs.limite;
        } else {
          choisis = [...choisis, p];
        }
      });

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final info = YannText.regular13h189.copyWith(color: c.texteSecondaire);
    final titre = YannText.semi13.copyWith(height: 1.45, color: c.texte);
    final actif = widget.clavier != null || focus.hasFocus;
    final style = YannText.regular15.copyWith(color: c.texte);
    PersonneVue invite(PersonneVue p) => PersonneVue(id: p.id, nom: p.nom, pseudo: p.pseudo, avatar: p.avatar, initiales: p.initiales, contexte: 'Sera invité');
    Widget ligne(PersonneVue p, String libelle, {VoidCallback? onTap}) => LigneResultatPersonne(p, libelleBouton: libelle, boutonPlein: true, onSuivre: onTap);
    final suivi = switch (etat) {
      EtatCollaborateurs.attente => ('En attente', 'Invitation en attente', 'apparaîtra comme coauteur uniquement après acceptation.'),
      EtatCollaborateurs.acceptee => ('Coauteur', 'Invitation acceptée', 'apparaît désormais comme coauteur.'),
      EtatCollaborateurs.refusee => ('Refusée', 'Invitation refusée', 'ne sera pas coauteur. Votre publication reste en ligne.'),
      _ => null,
    };
    final selectionnes = choisis.isNotEmpty && widget.requete.isEmpty && etat != EtatCollaborateurs.nonEligible;
    final corps = <Widget>[
      Text('Les collaborateurs apparaîtront comme coauteurs si leur invitation est acceptée.', style: YannText.regular13h189.copyWith(color: c.texte)),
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
      if (suivi != null && choisis.isNotEmpty) ...[
        if (widget.photo != null) SizedBox(height: 200, child: Image(image: widget.photo!, fit: BoxFit.cover)),
        Text('Votre publication reste visible', style: titre),
        ligne(choisis.first, suivi.$1),
        NoticeCreation(suivi.$2, '${choisis.first.nom.split(' ').first} ${suivi.$3}'),
      ] else ...switch (etat) {
        EtatCollaborateurs.sansResultat => [const NoticeCreation('Aucune personne trouvée', 'Essayez un autre nom ou pseudo.')],
        EtatCollaborateurs.chargement => [const NoticeCreation('Chargement des comptes…')],
        EtatCollaborateurs.echec => [
            const NoticeCreation('Impossible de rechercher des collaborateurs', 'Vos sélections sont conservées.'),
            ActionCreation('Réessayer', principale: true, onTap: () => _chercher(requete.text)),
          ],
        _ when selectionnes => [
            Text('Personnes sélectionnées', style: titre),
            for (final p in choisis) ligne(invite(p), 'Retirer', onTap: () => _basculer(p)),
            if (etat == EtatCollaborateurs.limite) const NoticeCreation('Limite de collaborateurs atteinte', 'Retirez une personne pour en sélectionner une autre.'),
          ],
        _ => [
            Text(widget.requete.isNotEmpty ? 'Résultats' : 'Comptes récents', style: info),
            for (final (i, p) in personnes.indexed)
              etat == EtatCollaborateurs.nonEligible && i == 0 ? ligne(p, 'Non éligible') : ligne(p, 'Sélectionner', onTap: () => _basculer(p)),
            if (etat == EtatCollaborateurs.nonEligible) const NoticeCreation('Ce compte n’est pas éligible', 'Vous ne pouvez pas lui envoyer d’invitation pour ce contenu.'),
            if (choisis.isEmpty && widget.requete.isEmpty && etat == EtatCollaborateurs.pret) Text('Aucun collaborateur sélectionné. Votre contenu peut être publié sans invitation.', style: info),
          ],
      },
    ];
    return SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation(
          'Inviter des collaborateurs',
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
      ]),
    );
  }
}
