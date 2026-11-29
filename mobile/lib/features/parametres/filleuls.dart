// 08B — section 109 : mes filleuls (filtres, statuts, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'parametres_screen.dart';

enum VueFilleuls { liste, listeSuite, tous, enAttente, valides, aucun, chargement, pagination, erreur }

/// 109 — Mes filleuls.
class FilleulsScreen extends StatelessWidget {
  const FilleulsScreen({super.key, this.vue = VueFilleuls.liste, this.avatarClaire, this.avatarInes});
  final VueFilleuls vue;
  final ImageProvider? avatarClaire, avatarInes;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget onglet(String t, bool actif) => Container(
          height: 44,
          padding: const EdgeInsets.symmetric(horizontal: 8),
          alignment: Alignment.center,
          foregroundDecoration: actif ? BoxDecoration(border: Border.all(color: c.bordure)) : null,
          child: Text(t, style: (actif ? BrainetText.semi12Auto : BrainetText.regular12).copyWith(color: actif ? c.texte : c.texteSecondaire)),
        );
    // Ligne avec pastille d'initiales (32 x 20) à gauche.
    Widget compte(String initiales, String libelle, String precision) => Row(crossAxisAlignment: CrossAxisAlignment.center, children: [
          Container(
            width: 32,
            height: 20,
            alignment: Alignment.centerLeft,
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(16)),
            child: Text(initiales, style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte)),
          ),
          const SizedBox(width: 12),
          Expanded(child: LigneParametre(libelle, precision: precision, recherche: true)),
        ]);
    final claire = compte('CM', 'Claire Martin · @claire.photo', 'Inscription : [DATE_INSCRIPTION]\nEn attente · E-mail non vérifié');
    final leo = compte('LD', 'Léo · @leo.vagabond', 'Inscription : [DATE_INSCRIPTION]\nEn attente · Profil incomplet');
    final ines = compte('IC', 'Inès · @ines.crea', 'Inscription : [DATE_INSCRIPTION]\nValidation en cours');
    final filleul = compte('?', 'Filleul · @pseudo', 'Inscription : [DATE_INSCRIPTION]');
    const valide = LigneParametre('Validé', icone: BrainetIcons.badgeCoche, precision: '[DATE_VALIDATION]\nRemise de 10 % générée', recherche: true);
    const filtres = LigneParametre('Tous · En attente · Validés', recherche: true);
    PageParametre page(List<Widget> corps, {String? p}) => PageParametre(titre: 'Mes filleuls', corps: corps, hautCorps: p == null ? 16 : 8, page: p);
    switch (vue) {
      case VueFilleuls.liste:
        return page(p: '1 / 2', [
          SizedBox(
            height: 48,
            child: Align(
              alignment: Alignment.topLeft,
              child: Row(children: [onglet('Tous', true), const SizedBox(width: 4), onglet('En attente', false), const SizedBox(width: 4), onglet('Validés', false)]),
            ),
          ),
          BlocCompte(nom: 'Claire Martin', pseudo: 'claire.photo', avatar: avatarClaire),
          const LigneParametre('En attente de vérification e-mail', precision: 'Inscription : [DATE_INSCRIPTION]\nLe filleul doit vérifier son adresse e-mail.'),
          const BlocCompte(nom: 'Léo Dubois', pseudo: 'leo.vagabond'),
          const LigneParametre('Profil à compléter', precision: 'Inscription : [DATE_INSCRIPTION]\nLa validation attend un profil complété.'),
          const LigneParametre('Validation en cours', precision: '[DATE_INSCRIPTION]\nLes conditions sont en cours de vérification.'),
          BlocCompte(nom: 'Inès Moreau', pseudo: 'ines.cree', avatar: avatarInes),
          const LigneParametre('Validé', icone: BrainetIcons.badgeCoche, precision: '[DATE_VALIDATION]\nRemise de 10 % générée'),
        ]);
      case VueFilleuls.listeSuite:
        return page(p: '2 / 2', [const LigneParametre('Non admissible', precision: '[DATE_INSCRIPTION]\nLes conditions du programme ne sont pas remplies.')]);
      case VueFilleuls.tous:
        return page([filtres, claire, leo, ines, filleul, valide, compte('?', 'Filleul · @pseudo', 'Non admissible')]);
      case VueFilleuls.enAttente:
        return page([const LigneParametre('En attente · Sélectionné', recherche: true), claire, leo, ines]);
      case VueFilleuls.valides:
        return page([const LigneParametre('Validés · Sélectionné', recherche: true), filleul, valide]);
      case VueFilleuls.aucun:
        return page([
          filtres,
          titreParametre(context, 'Aucun filleul'),
          texteParametre(context, 'Partagez votre lien pour inviter votre premier filleul.'),
          const BoutonParametre('Partager mon lien'),
        ]);
      case VueFilleuls.chargement:
        return page([filtres, ...squeletteParametres(context, 10, court: 240, rayon: 0)]);
      case VueFilleuls.pagination:
        return page([filtres, claire, leo, ines, ...squeletteParametres(context, 3, court: 240, rayon: 0), texteParametre(context, 'Chargement des filleuls suivants…')]);
      case VueFilleuls.erreur:
        return page([filtres, titreParametre(context, 'Les filleuls n’ont pas pu être chargés'), const BoutonParametre('Réessayer')]);
    }
  }
}
