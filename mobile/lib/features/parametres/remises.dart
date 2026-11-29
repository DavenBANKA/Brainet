// 08B — section 110 : mes remises de parrainage (statuts, états).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'parametres_screen.dart';

enum VueRemises { disponibles, disponible, reservee, utilisee, expiree, expireBientot, aucune, chargement, erreur }

const _cumul = 'Les remises de parrainage ne sont pas cumulables. Une seule remise de 10 % peut être appliquée à un paiement.';

/// 110 — Mes remises.
class RemisesScreen extends StatelessWidget {
  const RemisesScreen({super.key, this.vue = VueRemises.disponibles});
  final VueRemises vue;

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
    PageParametre page(List<Widget> corps, {bool principale = false}) => PageParametre(titre: 'Mes remises', corps: corps, hautCorps: principale ? 8 : 16);
    // Carte de remise du Figma : décalée de 16 et rognée au bord droit de l'écran.
    Widget carte(String statut, List<String> details, String? action) {
      final lignes = details.length;
      final hauteur = 16 + 28 + 8 + (16 + 20 * (lignes + 1)) + (action == null ? 0 : 8 + 52) + 16;
      return SizedBox(
        height: hauteur.toDouble(),
        child: OverflowBox(
          alignment: Alignment.topLeft,
          minWidth: 374,
          maxWidth: 374,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 0, 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              SizedBox(height: 28, child: Text('10 % sur le badge Brainet', style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.texte))),
              const SizedBox(height: 8),
              LigneParametre(statut, icone: BrainetIcons.ticketPourcent, precision: details.join('\n'), recherche: true),
              if (action != null) ...[
                const SizedBox(height: 8),
                Container(
                  height: 52,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: c.actionFond, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
                  child: Text(action, style: BrainetText.regular14.copyWith(height: 20 / 14, color: c.actionTexte)),
                ),
              ],
            ]),
          ),
        ),
      );
    }
    final cumul = texteParametre(context, _cumul);
    switch (vue) {
      case VueRemises.disponibles:
        return page(principale: true, [
          SizedBox(
            height: 96,
            child: Align(
              alignment: Alignment.topLeft,
              child: Row(children: [
                for (final (i, f) in ['Disponibles', 'Réservées', 'Utilisées', 'Expirées'].indexed) ...[if (i > 0) const SizedBox(width: 4), onglet(f, i == 0)],
              ]),
            ),
          ),
          const SectionParametres('10 % sur le badge Brainet'),
          const LigneParametre('Disponible', icone: BrainetIcons.ticketPourcent, precision: '[ID_REMISE] · Filleul validé\nObtenue : [DATE_OBTENTION] · Expire : [DATE_EXPIRATION]', lignesPrecision: 3),
          const LigneParametre('Utiliser pour le badge', precision: '→ Choix de l’offre'),
          const InfoParametre(_cumul),
        ]);
      case VueRemises.disponible:
        return page([carte('Disponible', ['[ID_REMISE]', 'Filleul validé', 'Obtenue : [DATE_OBTENTION]', 'Expire : [DATE_EXPIRATION]'], 'Utiliser pour le badge'), cumul]);
      case VueRemises.reservee:
        return page([carte('Réservée', ['[ID_REMISE]', 'Filleul validé', 'Paiement : [RÉFÉRENCE_PAIEMENT]', 'Réservée jusqu’au [DATE_RÉSERVATION]'], 'Reprendre le paiement'), cumul]);
      case VueRemises.utilisee:
        return page([
          carte('Utilisée', ['[ID_REMISE]', 'Filleul validé', 'Utilisée : [DATE_UTILISATION]', 'Économie : montant officiel ci-dessous', '[RÉFÉRENCE_PAIEMENT]'], 'Voir le justificatif'),
          texteParametre(context, 'Économie réalisée', secondaire: false),
          texteParametre(context, '[MONTANT_OFFICIEL]', secondaire: false),
          cumul,
        ]);
      case VueRemises.expiree:
        return page([carte('Expirée', ['[ID_REMISE]', 'Filleul validé', 'Expirée : [DATE_EXPIRATION]'], null), cumul]);
      case VueRemises.expireBientot:
        return page([carte('Expire bientôt', ['[ID_REMISE]', 'Filleul validé', 'Expire : [DATE_EXPIRATION]', 'Échéance proche'], 'Utiliser pour le badge'), cumul]);
      case VueRemises.aucune:
        return page([titreParametre(context, 'Aucune remise disponible'), cumul, const BoutonParametre('Inviter un proche')]);
      case VueRemises.chargement:
        return page([...squeletteParametres(context, 9, court: 240, rayon: 0), cumul]);
      case VueRemises.erreur:
        return page([titreParametre(context, 'Les remises n’ont pas pu être chargées'), const BoutonParametre('Réessayer'), cumul]);
    }
  }
}
