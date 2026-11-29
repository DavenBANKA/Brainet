// 07A — section 66 : « Ajouter une localisation » (lieux récents, autorisation,
// permission refusée, localisation désactivée, recherche, aucun résultat,
// chargement, erreur, lieu choisi, position actuelle autorisée).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'creation_screen.dart';
import 'galerie.dart' show NoticeCreation;

class LieuVue {
  const LieuVue(this.nom, {this.ville = 'Porto, Portugal'});
  final String nom, ville;
}

enum EtatLieux { recents, autorisation, refusee, desactivee, resultats, aucun, chargement, erreur, choisi, autorisee }

class LieuxScreen extends StatefulWidget {
  const LieuxScreen({
    super.key,
    this.lieux = const [LieuVue('Ribeira'), LieuVue('Jardins du Palais de Cristal'), LieuVue('Pont Dom-Luís')],
    this.requete = '',
    this.etat = EtatLieux.recents,
    this.clavier,
    this.onConfirmer,
  });
  final List<LieuVue> lieux;
  final String requete;
  final EtatLieux etat;
  final Widget? clavier;
  final ValueChanged<LieuVue?>? onConfirmer;
  @override
  State<LieuxScreen> createState() => _LieuxScreenState();
}

class _LieuxScreenState extends State<LieuxScreen> {
  late final requete = TextEditingController(text: widget.requete);
  final focus = FocusNode();
  late EtatLieux etat = widget.etat;
  LieuVue? choisi;

  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() {}));
    if (widget.etat == EtatLieux.choisi && widget.lieux.isNotEmpty) choisi = widget.lieux.first;
  }

  @override
  void dispose() {
    requete.dispose();
    focus.dispose();
    super.dispose();
  }

  void _saisie(String v) {
    final q = v.trim().toLowerCase();
    setState(() {
      if (q.isEmpty) {
        etat = EtatLieux.recents;
      } else {
        etat = widget.lieux.any((l) => l.nom.toLowerCase().contains(q) || l.ville.toLowerCase().contains(q)) ? EtatLieux.resultats : EtatLieux.aucun;
      }
    });
  }

  void _choisir(LieuVue l) => setState(() {
        choisi = l;
        etat = EtatLieux.choisi;
      });

  void _confirmer(LieuVue? l) {
    widget.onConfirmer?.call(l);
    Navigator.maybePop(context, l);
  }

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final info = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final actif = widget.clavier != null || focus.hasFocus;
    final style = BrainetText.regular15.copyWith(color: c.texte);
    final q = requete.text.trim().toLowerCase();
    final trouves = etat == EtatLieux.resultats && widget.clavier == null && q.isNotEmpty
        ? widget.lieux.where((l) => l.nom.toLowerCase().contains(q) || l.ville.toLowerCase().contains(q)).toList()
        : widget.lieux;
    Widget lieu(LieuVue l, {bool coche = false, String? prefixe}) => LigneOption(
          icone: BrainetIcons.repere,
          libelle: '${prefixe ?? ''}${l.nom}',
          precision: coche ? '${l.ville} · Lieu public' : l.ville,
          fin: coche ? BrainetIcon(BrainetIcons.coche, taille: 20, couleur: c.texte) : null,
          onTap: () => _choisir(l),
        );
    final recent = widget.lieux.isEmpty ? null : lieu(widget.lieux.first, prefixe: 'Récents · ');
    final sans = ActionCreation('Continuer sans localisation', onTap: () => _confirmer(null));
    final corps = <Widget>[
      Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Rechercher un lieu', style: BrainetText.medium13.copyWith(color: c.texteSecondaire)),
        const SizedBox(height: 8),
        Container(
          constraints: const BoxConstraints(minHeight: 52),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
          foregroundDecoration: BoxDecoration(border: Border.all(color: actif ? c.texte : c.bordure), borderRadius: BorderRadius.circular(8)),
          child: TextField(
            controller: requete,
            focusNode: focus,
            onChanged: _saisie,
            showCursor: widget.clavier == null,
            cursorColor: c.texte,
            style: style,
            decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none),
          ),
        ),
      ]),
      Text('Le lieu confirmé sera visible publiquement.', style: info),
      ...switch (etat) {
        EtatLieux.recents => [Text('Lieux récents', style: info), for (final l in widget.lieux) lieu(l)],
        EtatLieux.resultats => [Text('Résultats', style: info), for (final l in trouves) lieu(l)],
        EtatLieux.autorisation => [
            const LigneOption(icone: BrainetIcons.navigation, libelle: 'Afficher les lieux proches', precision: 'Votre autorisation sera demandée'),
            ActionCreation('Autoriser la localisation', principale: true, onTap: () => setState(() => etat = EtatLieux.autorisee)),
            sans,
            ?recent,
          ],
        EtatLieux.refusee => [
            const NoticeCreation('Autorisez la localisation pour afficher les lieux proches.'),
            const ActionCreation('Ouvrir les paramètres', principale: true),
            sans,
            Text('Vous pouvez aussi rechercher un lieu manuellement.', style: info),
          ],
        EtatLieux.desactivee => [
            const NoticeCreation('La localisation est désactivée', 'Recherchez un lieu par son nom ou activez la localisation dans les paramètres.'),
            const ActionCreation('Ouvrir les paramètres'),
            ?recent,
          ],
        EtatLieux.aucun => [const NoticeCreation('Aucun lieu trouvé', 'Essayez le nom d’une ville ou d’un lieu public.')],
        EtatLieux.chargement => [const NoticeCreation('Recherche de lieux…', 'Votre requête est conservée.')],
        EtatLieux.erreur => [
            const NoticeCreation('Impossible de charger les lieux', 'Votre recherche et votre contenu sont conservés.'),
            ActionCreation('Réessayer', principale: true, onTap: () => _saisie(requete.text)),
          ],
        EtatLieux.choisi => [
            const NoticeCreation('Lieu choisi · Pas encore ajouté'),
            if (choisi != null) lieu(choisi!, coche: true),
            ActionCreation('Confirmer ce lieu public', principale: true, onTap: () => _confirmer(choisi)),
            ActionCreation('Retirer la localisation', onTap: () => _confirmer(null)),
          ],
        EtatLieux.autorisee => [
            const LigneOption(icone: BrainetIcons.navigation, libelle: 'Rechercher autour de moi', precision: 'Autorisation accordée · Aucun lieu ajouté'),
            Text('Lieux récents', style: info),
            for (final l in widget.lieux) lieu(l),
          ],
      },
    ];
    return SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation(
          'Ajouter une localisation',
          retour: true,
          action: etat == EtatLieux.choisi ? 'Confirmer' : null,
          actionActive: true,
          onAction: () => _confirmer(choisi),
        ),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
            for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 16), x],
          ]),
        ),
        ?widget.clavier,
      ]),
    );
  }
}
