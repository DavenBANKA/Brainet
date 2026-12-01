// 07B — Combiné : introduction (74) et choix de partie (75).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'partie_post.dart' show AvisPartie;

/// Symbole du Combiné : deux cadres empilés (24 × 24, trait 1,6 intérieur).
class SymboleCombine extends StatelessWidget {
  const SymboleCombine({super.key, this.taille = 24});
  final double taille;
  @override
  Widget build(BuildContext context) => SizedBox.square(
        dimension: taille,
        child: CustomPaint(painter: _Symbole(BrainetColors.of(context).texte)),
      );
}

class _Symbole extends CustomPainter {
  _Symbole(this.couleur);
  final Color couleur;
  @override
  void paint(Canvas canvas, Size size) {
    final k = size.width / 24;
    final p = Paint()
      ..color = couleur
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6 * k;
    canvas.drawRRect(RRect.fromLTRBR(0.8 * k, 0.8 * k, 23.2 * k, 7.6 * k, Radius.circular(1.6 * k)), p);
    canvas.drawRRect(RRect.fromLTRBR(0.8 * k, 16.4 * k, 23.2 * k, 23.2 * k, Radius.circular(1.6 * k)), p);
  }

  @override
  bool shouldRepaint(_Symbole old) => old.couleur != couleur;
}

/// En-tête du Combiné : bouton gauche (86 × 44, icône 22 à [decalage]), titre centré, action.
class EnTeteCombine extends StatelessWidget {
  const EnTeteCombine(this.titre, {super.key, this.retour = false, this.decalage = 32, this.gauche, this.tailleGauche = 12, this.action, this.actionActive = true, this.actionGrisee = false, this.onFermer, this.onAction});
  final String titre;
  final bool retour;
  final double decalage;
  /// Libellé à la place de l'icône (« Fermer », « Annuler »), 12 Regular centré.
  final String? gauche;
  final double tailleGauche;
  final String? action;
  final bool actionActive;
  /// Action affichée en couleur secondaire (indisponible pendant un panneau).
  final bool actionGrisee;
  final VoidCallback? onFermer, onAction;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget zone(Widget? enfant, String libelle, VoidCallback? onTap) => Semantics(
          button: onTap != null,
          label: libelle,
          excludeSemantics: true,
          child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: onTap, child: SizedBox(width: 86, height: 44, child: enfant)),
        );
    return Container(
      height: 56,
      padding: const EdgeInsets.only(left: 8, right: 8),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
      child: Row(children: [
        zone(
          gauche != null
              ? Center(child: OverflowBox(maxWidth: double.infinity, child: Text(gauche!, softWrap: false, style: (tailleGauche == 12 ? BrainetText.regular12 : BrainetText.regular13).copyWith(color: c.texte))))
              : Padding(
            padding: EdgeInsets.only(left: decalage),
            child: Align(alignment: Alignment.centerLeft, child: BrainetIcon(retour ? BrainetIcons.retour : BrainetIcons.fermer, taille: 22, couleur: c.texte)),
          ),
          gauche ?? (retour ? 'Retour' : 'Fermer'),
          onFermer ?? () => Navigator.maybePop(context),
        ),
        const SizedBox(width: 4),
        Expanded(child: Semantics(header: true, child: Text(titre, textAlign: TextAlign.center, maxLines: 1, style: BrainetText.semi15.copyWith(color: c.texte)))),
        const SizedBox(width: 4),
        zone(
          action == null ? null : Opacity(opacity: actionActive ? 1 : 0.35, child: Center(child: Text(action!, style: BrainetText.semi13.copyWith(color: actionGrisee ? c.texteSecondaire : c.texte)))),
          action ?? '',
          actionActive ? onAction : null,
        ),
      ]),
    );
  }
}

/// Bouton du Combiné : 48 de haut, rayon 12 ; principal plein, secondaire sur le fond.
class BoutonCombine extends StatelessWidget {
  const BoutonCombine(this.libelle, {super.key, this.principal = false, this.actif = true, this.onTap});
  final String libelle;
  final bool principal, actif;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      enabled: actif,
      label: libelle,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: actif ? onTap : null,
        child: Opacity(
          opacity: actif ? 1 : 0.35,
          child: Container(
            height: 48,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: principal ? c.actionFond : c.fond,
              border: Border.all(color: principal ? c.actionFond : c.bordure),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(libelle, style: BrainetText.semi15.copyWith(color: principal ? c.actionTexte : c.texte)),
          ),
        ),
      ),
    );
  }
}

/// Actions fixes en bas d'écran : filet haut, marges 16/12, écart 8.
class PiedCombine extends StatelessWidget {
  const PiedCombine(this.actions, {super.key});
  final List<Widget> actions;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      decoration: BoxDecoration(color: c.fond, border: Border(top: BorderSide(color: c.bordure))),
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final (i, a) in actions.indexed) ...[if (i > 0) const SizedBox(height: 8), a],
      ]),
    );
  }
}

/// Partie d'un Combiné telle que montrée dans les listes (numéro, type, aperçu).
class PartieVue {
  const PartieVue({required this.type, required this.titre, required this.nature, this.miniature, this.texte, this.duree, this.entete});
  /// Première ligne imposée (« Partie 3 sur 6 · Post », « Brouillon conservé · 6 parties »).
  final String? entete;
  /// « Post » ou « Mémo ».
  final String type;
  final String titre;
  /// « Photo », « Vidéo », « Texte », « Carrousel »…
  final String nature;
  final ImageProvider? miniature;
  final String? texte;
  final String? duree;
  bool get memo => type == 'Mémo';
}

/// Carte numérotée de l'introduction : numéro et ligne de continuité, miniature 40 × 44.
class CartePartieIntro extends StatelessWidget {
  const CartePartieIntro(this.numero, this.partie, {super.key});
  final int numero;
  final PartieVue partie;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final t = BrainetText.regular13h189.copyWith(color: c.texte);
    return Container(
      height: 79,
      padding: const EdgeInsets.fromLTRB(8, 8, 8, 8),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
      foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
      child: Row(children: [
        SizedBox(
          width: 20,
          child: Column(children: [
            SizedBox(height: 15, child: Text('$numero', style: BrainetText.regular12.copyWith(color: c.texte))),
            const SizedBox(height: 4),
            Container(width: 1, height: 44, color: c.bordure),
          ]),
        ),
        const SizedBox(width: 8),
        if (partie.miniature != null) ...[
          ClipRRect(borderRadius: BorderRadius.circular(4), child: Image(image: partie.miniature!, width: 40, height: 44, fit: BoxFit.cover)),
          const SizedBox(width: 8),
        ],
        Expanded(child: Text('Partie $numero · ${partie.type}\n${partie.titre} · ${partie.nature}', maxLines: 2, style: t)),
      ]),
    );
  }
}

/// 74 — Introduction au Combiné et exemple consultable.
class IntroCombineScreen extends StatefulWidget {
  const IntroCombineScreen({super.key, this.exemple = false, this.parties = const [], this.onCreer, this.onFermer, this.onMasquer});
  final bool exemple;
  final List<PartieVue> parties;
  final VoidCallback? onCreer, onFermer;
  /// « Ne plus afficher cette introduction ».
  final ValueChanged<bool>? onMasquer;
  @override
  State<IntroCombineScreen> createState() => _IntroCombineScreenState();
}

class _IntroCombineScreenState extends State<IntroCombineScreen> {
  late bool exemple = widget.exemple;
  bool masquer = false;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final texte = BrainetText.regular13h189.copyWith(color: c.texte);
    final secondaire = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final corps = exemple
        ? ListView(padding: const EdgeInsets.fromLTRB(16, 12, 16, 16), children: [
            Text('Au fil des ruelles', style: BrainetText.titre26.copyWith(color: c.texte)),
            const SizedBox(height: 8),
            Text('Un exemple de Combiné consultable, sans publication. Trois parties : photo, texte, vidéo.', style: BrainetText.menu14.copyWith(color: c.texte)),
            const SizedBox(height: 8),
            _MiniCombine(widget.parties),
            const SizedBox(height: 8),
            Text('Consultation uniquement · Aucune publication possible depuis cet écran.', style: secondaire),
          ])
        : ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            const Align(alignment: Alignment.centerLeft, child: SymboleCombine()),
            const SizedBox(height: 12),
            Text('Créez votre premier Combiné', style: BrainetText.titre26.copyWith(color: c.texte)),
            const SizedBox(height: 12),
            Text('Rassemblez plusieurs Posts et Mémos dans une seule publication pour raconter, expliquer ou partager une idée en profondeur.',
                style: BrainetText.menu14.copyWith(color: c.texte)),
            const SizedBox(height: 12),
            for (final (i, p) in widget.parties.indexed) ...[if (i > 0) const SizedBox(height: 8), CartePartieIntro(i + 1, p)],
            const SizedBox(height: 12),
            Text('Mélangez médias et textes.\nOrganisez les parties dans l’ordre souhaité.\nPubliez l’ensemble comme un contenu unique.', style: texte),
            const SizedBox(height: 12),
            Semantics(
              checked: masquer,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () {
                  setState(() => masquer = !masquer);
                  widget.onMasquer?.call(masquer);
                },
                child: Text('${masquer ? '■' : '□'}  Ne plus afficher cette introduction', style: secondaire),
              ),
            ),
          ]);
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine(exemple ? 'Exemple de Combiné' : 'Combiné', retour: exemple, onFermer: exemple ? () => setState(() => exemple = false) : widget.onFermer),
        Expanded(child: corps),
        PiedCombine([
          BoutonCombine('Créer un Combiné', principal: true, onTap: widget.onCreer),
          BoutonCombine(exemple ? 'Retour' : 'Voir un exemple', onTap: () => setState(() => exemple = !exemple)),
        ]),
      ]),
    );
  }
}

/// Aperçu compact d'un Combiné : parties empilées, filets entre elles.
class _MiniCombine extends StatelessWidget {
  const _MiniCombine(this.parties);
  final List<PartieVue> parties;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final texte = BrainetText.regular13h189.copyWith(color: c.texte);
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
      foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final (i, p) in parties.indexed)
          Container(
            padding: const EdgeInsets.all(12),
            foregroundDecoration: i < parties.length - 1 ? BoxDecoration(border: Border.all(color: c.bordure)) : null,
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              SizedBox(
                height: 19,
                child: Row(children: [
                  Expanded(child: Text('Partie ${i + 1} · ${p.type}', style: BrainetText.semi13h189.copyWith(color: c.texte))),
                  const SizedBox(width: 8),
                  Text(p.nature, style: BrainetText.regular11.copyWith(color: c.texteSecondaire)),
                ]),
              ),
              const SizedBox(height: 8),
              if (p.miniature != null) ...[
                ClipRRect(borderRadius: BorderRadius.circular(8), child: Image(image: p.miniature!, height: 68, fit: BoxFit.cover)),
                const SizedBox(height: 8),
              ],
              Text(p.texte ?? p.titre, maxLines: 2, overflow: TextOverflow.ellipsis, style: texte),
            ]),
          ),
      ]),
    );
  }
}

/// 75 — « Ajouter une partie » : Post ou Mémo.
class ChoixPartieScreen extends StatelessWidget {
  const ChoixPartieScreen({super.key, this.nombre = 0, this.onPost, this.onMemo, this.onFermer});
  /// Parties déjà ajoutées.
  final int nombre;
  final VoidCallback? onPost, onMemo, onFermer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget choix(BrainetIconData icone, String titre, String texte, String precision, VoidCallback? onTap) => Semantics(
          button: true,
          label: '$titre. $texte',
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onTap,
            child: Container(
              height: 222,
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
              foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                BrainetIcon(icone, taille: 32, couleur: c.texte),
                const SizedBox(height: 16),
                Text(titre, style: BrainetText.titre26.copyWith(color: c.texte)),
                const SizedBox(height: 16),
                Text(texte, style: BrainetText.texte15h218.copyWith(color: c.texte)),
                const SizedBox(height: 16),
                Text(precision, style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
              ]),
            ),
          ),
        );
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine('Ajouter une partie', retour: nombre > 0, onFermer: onFermer),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            const Align(alignment: Alignment.centerLeft, child: SymboleCombine()),
            const SizedBox(height: 12),
            Text(nombre <= 1 ? '$nombre partie ajoutée' : '$nombre parties ajoutées', style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 12),
            Text(nombre == 0 ? 'Commencez par un Post ou un Mémo.' : 'Ajoutez une nouvelle partie à votre Combiné.', style: BrainetText.titre26.copyWith(color: c.texte)),
            const SizedBox(height: 12),
            choix(BrainetIcons.image, 'Post', 'Ajoutez une photo, une vidéo ou plusieurs médias avec une légende.', 'Photo · Vidéo · Carrousel', onPost),
            const SizedBox(height: 16),
            choix(BrainetIcons.lignesTexte, 'Mémo', 'Développez une idée avec du texte, des mentions et des hashtags.', 'Texte court ou long · Titre facultatif', onMemo),
          ]),
        ),
      ]),
    );
  }
}

/// Carte d'une partie ajoutée : numéro centré, miniature 48 × 60, trois lignes, menu.
class CartePartie extends StatelessWidget {
  const CartePartie(this.numero, this.partie, {super.key, this.hauteur = 84, this.icone = BrainetIcons.options, this.deplacement = false, this.menu = true, this.onMenu});
  /// Bouton de menu (absent dans le panneau de retrait).
  final bool menu;
  /// Carte en cours de déplacement : sans marges latérales, éléments alignés en haut.
  final bool deplacement;
  final int numero;
  final PartieVue partie;
  /// Hauteur fixe (84) ou selon le texte (null).
  final double? hauteur;
  /// Menu (options) ou poignée de réorganisation.
  final BrainetIconData icone;
  final VoidCallback? onMenu;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    if (deplacement) {
      return Container(
        height: 84,
        padding: const EdgeInsets.symmetric(vertical: 8),
        decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
        foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SizedBox(
            width: 20,
            child: Column(children: [
              SizedBox(height: 15, child: Text('$numero', style: BrainetText.regular12.copyWith(color: c.texte))),
              const SizedBox(height: 4),
              Container(width: 1, height: 44, color: c.bordure),
            ]),
          ),
          const SizedBox(width: 12),
          if (partie.miniature != null) ...[
            SizedBox(
              height: 68,
              child: Center(child: ClipRRect(borderRadius: BorderRadius.circular(4), child: Image(image: partie.miniature!, width: 48, height: 60, fit: BoxFit.cover))),
            ),
            const SizedBox(width: 12),
          ],
          Expanded(
            child: SizedBox(
              height: 68,
              child: Align(
                alignment: Alignment.centerLeft,
                child: Text('${partie.entete ?? 'Partie $numero · ${partie.type}'}\n${partie.titre}\n${partie.nature}${partie.duree == null ? '' : ' · ${partie.duree}'}',
                    maxLines: 3, style: BrainetText.regular13h189.copyWith(color: c.texte)),
              ),
            ),
          ),
          const SizedBox(width: 12),
          SizedBox.square(dimension: 44, child: Center(child: BrainetIcon(icone, taille: 20, couleur: c.texte))),
        ]),
      );
    }
    return Container(
      height: hauteur,
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
      foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
      child: Row(children: [
        SizedBox(
          width: 20,
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            menu
                ? SizedBox(height: 15, child: Text('$numero', style: BrainetText.regular12.copyWith(color: c.texte)))
                : SizedBox(height: 16, child: Text('$numero', style: BrainetText.medium13.copyWith(color: c.texte))),
            const SizedBox(height: 4),
            Container(width: 1, height: 44, color: c.bordure),
          ]),
        ),
        const SizedBox(width: 12),
        if (partie.miniature != null) ...[
          ClipRRect(borderRadius: BorderRadius.circular(4), child: Image(image: partie.miniature!, width: 48, height: 60, fit: BoxFit.cover)),
          const SizedBox(width: 12),
        ],
        Expanded(
          child: Text('${partie.entete ?? 'Partie $numero · ${partie.type}'}\n${partie.titre}\n${partie.nature}${partie.duree == null ? '' : ' · ${partie.duree}'}',
              maxLines: hauteur == null ? null : 3, overflow: hauteur == null ? null : TextOverflow.ellipsis, style: BrainetText.regular13h189.copyWith(color: c.texte)),
        ),
        if (menu) const SizedBox(width: 12),
        if (menu) Semantics(
          button: true,
          label: icone == BrainetIcons.options ? 'Options de la partie $numero' : 'Réorganiser la partie $numero',
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onMenu,
            child: SizedBox.square(dimension: 44, child: Center(child: BrainetIcon(icone, taille: 20, couleur: c.texte))),
          ),
        ),
      ]),
    );
  }
}

enum EtatAjout { enregistree, sauvegarde, echec }

/// 78 — Partie ajoutée au Combiné.
class PartieAjouteeScreen extends StatelessWidget {
  const PartieAjouteeScreen({super.key, required this.numero, required this.partie, this.etat = EtatAjout.enregistree, this.onAutre, this.onOrganiser, this.onPlusTard, this.onReessayer});
  final int numero;
  final PartieVue partie;
  final EtatAjout etat;
  final VoidCallback? onAutre, onOrganiser, onPlusTard, onReessayer;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final corps = <Widget>[
      Align(alignment: Alignment.centerLeft, child: BrainetIcon(BrainetIcons.cercleCoche, taille: 40, couleur: c.texte)),
      Text('Partie ajoutée à votre Combiné', style: BrainetText.titre26.copyWith(color: c.texte)),
      Text('Chaque partie rejoint la même publication.', style: BrainetText.texte15h218.copyWith(color: c.texteSecondaire)),
      CartePartie(numero, partie),
      switch (etat) {
        EtatAjout.enregistree => Container(
            height: 43,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
            child: Row(children: [
              BrainetIcon(BrainetIcons.coche, taille: 16, couleur: c.texte),
              const SizedBox(width: 8),
              Expanded(child: Text('Partie enregistrée · Brouillon enregistré', style: BrainetText.regular13h189.copyWith(color: c.texte))),
            ]),
          ),
        EtatAjout.sauvegarde => const AvisPartie('Sauvegarde en cours… Votre brouillon sera mis à jour dès que la connexion sera rétablie.', erreur: true, icone: BrainetIcons.info),
        EtatAjout.echec => const AvisPartie('Impossible d’ajouter la partie pour le moment. Vérifiez votre connexion et réessayez.', erreur: true),
      },
    ];
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCombine('Combiné', onFermer: onPlusTard),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
          ]),
        ),
        PiedCombine([
          if (etat == EtatAjout.echec)
            BoutonCombine('Réessayer', principal: true, onTap: onReessayer)
          else
            BoutonCombine('Ajouter une autre partie', principal: true, onTap: onAutre),
          BoutonCombine('Organiser le Combiné', onTap: onOrganiser),
          BoutonCombine('Terminer plus tard', onTap: onPlusTard),
        ]),
      ]),
    );
  }
}
