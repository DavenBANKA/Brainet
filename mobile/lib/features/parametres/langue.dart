// 08B — section 104 : langue de l'application.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import 'parametres_screen.dart';

enum VueLangue { principale, detail, recherche, changement, indisponible, echec }

/// 104 — Langue.
class LangueScreen extends StatelessWidget {
  const LangueScreen({super.key, this.vue = VueLangue.principale, this.clavier});
  final VueLangue vue;
  final Widget? clavier;

  @override
  Widget build(BuildContext context) {
    switch (vue) {
      case VueLangue.principale:
        return const PageParametre(titre: 'Langue', hautCorps: 8, corps: [
          RechercheSimple('Rechercher une langue'),
          LigneParametre('Français', fin: BrainetIcons.cercleCoche),
          InfoParametre('Français est la seule langue confirmée pour l’application.'),
        ]);
      case VueLangue.detail:
        return PageParametre(titre: 'Langue', corps: [
          const ChampParametre('Rechercher une langue'),
          const ChoixParametre('Français', choisi: true),
          texteParametre(context, 'Les autres traductions ne sont pas confirmées comme disponibles.'),
        ]);
      case VueLangue.recherche:
        return PageParametre(titre: 'Langue', clavier: clavier, corps: const [ChampParametre('Rechercher une langue', valeur: 'fr'), ChoixParametre('Français', choisi: true)]);
      case VueLangue.changement:
        return const PageParametre(titre: 'Langue', corps: [ChoixParametre('Français', choisi: true), BoutonParametre('Modification…', actif: false)]);
      case VueLangue.indisponible:
        return PageParametre(titre: 'Langue', corps: [
          const ChampParametre('Rechercher une langue', valeur: 'autre'),
          titreParametre(context, 'Cette langue n’est pas disponible'),
          texteParametre(context, 'Français reste la langue de l’application.'),
        ]);
      case VueLangue.echec:
        return const PageParametre(titre: 'Langue', corps: [
          InfoParametre('La langue n’a pas pu être modifiée.', principal: true),
          ChoixParametre('Français', choisi: true),
          BoutonParametre('Réessayer'),
        ]);
    }
  }
}
