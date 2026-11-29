// 08B — section 102 : comptes et conversations bloqués.
import 'package:flutter/material.dart';

import '../../ui/tokens.dart';
import 'parametres_screen.dart';

enum VueBloques { liste, comptes, conversations, recherche, aucunCompte, aucuneConversation, chargement, erreur, confirmation }

/// Compte bloqué (vue détaillée) : initiales 32 × 20 et ligne de 76.
class _CompteBloque extends StatelessWidget {
  const _CompteBloque(this.initiales, this.nom, this.pseudo, {this.debloquer = true});
  final String initiales, nom, pseudo;
  final bool debloquer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Row(children: [
      Container(
        width: 32,
        height: 20,
        decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(16)),
        child: Text(initiales, style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte)),
      ),
      const SizedBox(width: 12),
      Expanded(child: LigneParametre(nom, precision: '@$pseudo · [DATE_BLOCAGE]${debloquer ? '\nDébloquer' : ''}', recherche: true)),
    ]);
  }
}

/// 102 — Comptes bloqués.
class ComptesBloquesScreen extends StatelessWidget {
  const ComptesBloquesScreen({super.key, this.vue = VueBloques.liste, this.avatar});
  final VueBloques vue;
  final ImageProvider? avatar;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final List<Widget> corps;
    switch (vue) {
      case VueBloques.liste:
        Widget onglet(String t, bool actif) => Container(
              height: 44,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              alignment: Alignment.center,
              foregroundDecoration: actif ? BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))) : null,
              child: Text(t, style: (actif ? BrainetText.semi12Auto : BrainetText.regular12).copyWith(color: actif ? c.texte : c.texteSecondaire)),
            );
        return PageParametre(titre: 'Comptes bloqués', hautCorps: 8, corps: [
          SizedBox(height: 88, child: Align(alignment: Alignment.topCenter, child: _rechercheSimple(c))),
          SizedBox(height: 48, child: Align(alignment: Alignment.topLeft, child: Row(children: [onglet('Comptes', true), const SizedBox(width: 4), onglet('Conversations', false)]))),
          BlocCompte(nom: 'Claire Martin', pseudo: 'claire.photo', avatar: avatar),
          const LigneParametre('Compte bloqué', precision: '[DATE_BLOCAGE]'),
          const LigneParametre('Débloquer @claire.photo'),
          const BlocCompte(nom: 'Léo Dubois', pseudo: 'leo.vagabond'),
          const LigneParametre('Compte bloqué', precision: '[DATE_BLOCAGE]'),
          const LigneParametre('Débloquer @leo.vagabond'),
        ]);
      case VueBloques.comptes:
        corps = [
          const ChampParametre('Rechercher dans les comptes bloqués'),
          const _CompteBloque('CM', 'Claire Martin', 'claire.photo'),
          const _CompteBloque('LD', 'Léo', 'leo.vagabond'),
        ];
      case VueBloques.recherche:
        corps = [const ChampParametre('Rechercher dans les comptes bloqués', valeur: 'claire'), const _CompteBloque('CM', 'Claire Martin', 'claire.photo')];
      case VueBloques.conversations:
        corps = [
          for (var i = 0; i < 2; i++) const LigneParametre('Conversation bloquée', precision: '[DATE_BLOCAGE] · Débloquer', recherche: true),
        ];
      case VueBloques.aucunCompte:
        corps = [titreParametre(context, 'Aucun compte bloqué'), texteParametre(context, 'Les comptes que vous bloquez apparaîtront ici.')];
      case VueBloques.aucuneConversation:
        corps = [titreParametre(context, 'Aucune conversation bloquée')];
      case VueBloques.chargement:
        corps = squeletteParametres(context, 10);
      case VueBloques.erreur:
        corps = [titreParametre(context, 'La liste n’a pas pu être chargée'), const BoutonParametre('Réessayer')];
      case VueBloques.confirmation:
        return const PageParametre(
          titre: 'Comptes bloqués',
          corps: [
            _CompteBloque('CM', 'Claire Martin', 'claire.photo', debloquer: false),
            _CompteBloque('LD', 'Léo', 'leo.vagabond', debloquer: false),
          ],
          dialogue: DialogueParametre(
            titre: 'Débloquer @claire.photo ?',
            texte: 'Cette personne pourra de nouveau interagir avec vous selon vos paramètres de confidentialité.',
            action: 'Débloquer',
            plein: true,
          ),
        );
    }
    return PageParametre(titre: 'Comptes bloqués', corps: corps);
  }

  Widget _rechercheSimple(BrainetColors c) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: 16, child: Text('Rechercher dans les comptes bloqués', style: BrainetText.medium13.copyWith(color: c.texte))),
        const SizedBox(height: 8),
        Container(
          height: 52,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          alignment: Alignment.centerLeft,
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
          child: Text('Rechercher', style: BrainetText.regular15.copyWith(color: c.texteSecondaire)),
        ),
      ]);
}
