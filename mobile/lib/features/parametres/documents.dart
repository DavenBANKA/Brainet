// 08B — sections 120 à 122 : à propos, conditions d'utilisation, politique de confidentialité.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import '../auth/auth_ui.dart';
import 'parametres_screen.dart';

enum VueAPropos { principale, chargement, erreur }

/// 120 — À propos.
class AProposScreen extends StatelessWidget {
  const AProposScreen({super.key, this.vue = VueAPropos.principale, this.logo, this.version = '[VERSION_APPLICATION]', this.numero = '[NUMÉRO_VERSION]', this.site = '[SITE_OFFICIEL]', this.onLigne});
  final VueAPropos vue;
  final String version, numero, site;
  final ValueChanged<String>? onLigne;
  /// Symbole Brainet (par défaut : image embarquée).
  final ImageProvider? logo;

  @override
  Widget build(BuildContext context) {
    switch (vue) {
      case VueAPropos.principale:
        return PageParametre(titre: 'À propos', hautCorps: 8, corps: [
          // Fond noir dans les deux thèmes, comme le Figma.
          Container(
            height: 104,
            color: BrainetColors.mediaNoir,
            child: Center(
              child: ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: Image(image: logo ?? const AssetImage(brainetSymbole), width: 64, height: 64, fit: BoxFit.cover, semanticLabel: 'Brainet'),
              ),
            ),
          ),
          const SectionParametres('Brainet'),
          explicationParametre(
            context,
            'Un réseau social pour partager vos publications, vos Reels et vos Combinés, et échanger avec vos proches, vos groupes et vos communautés.',
            lignes: 3,
          ),
          LigneParametre('Version', precision: version),
          explicationParametre(context, numero),
          LigneParametre('Site officiel', icone: BrainetIcons.lienExterne, precision: site, onTap: () => onLigne?.call('Site officiel')),
          for (final e in ['Centre d’aide', 'Règles de la communauté', 'Conditions d’utilisation', 'Politique de confidentialité'])
            LigneParametre(e, onTap: () => onLigne?.call(e)),
          LigneParametre('Licences', precision: 'Selon les exigences applicables', onTap: () => onLigne?.call('Licences')),
        ]);
      case VueAPropos.chargement:
        return PageParametre(titre: 'À propos', corps: [titreParametre(context, 'Brainet'), ...squeletteParametres(context, 8, court: 240, rayon: 0)]);
      case VueAPropos.erreur:
        return PageParametre(titre: 'À propos', corps: [
          titreParametre(context, 'À propos de Brainet'),
          texteParametre(context, 'Les informations n’ont pas pu être chargées.'),
          const BoutonParametre('Réessayer'),
        ]);
    }
  }
}

enum VueDocument { principale, principaleSuite, lecture, lectureSuite, recherche, clavier, chargement, erreur }

/// Document juridique officiel (texte à insérer, rien n'est inventé).
class DocumentJuridique {
  const DocumentJuridique({required this.titre, required this.contenu, required this.sommaire, required this.sommaireLecture, required this.chapitre});
  final String titre, contenu, chapitre;
  /// Entrées du sommaire de la vue principale et de la lecture.
  final List<String> sommaire, sommaireLecture;
}

const conditionsUtilisation = DocumentJuridique(
  titre: 'Conditions d’utilisation',
  contenu: '[CONTENU JURIDIQUE OFFICIEL À INSÉRER]',
  sommaire: [],
  sommaireLecture: ['Présentation', 'Compte', 'Contenus', 'Utilisation du service', 'Conditions applicables'],
  chapitre: 'Compte',
);

const politiqueConfidentialite = DocumentJuridique(
  titre: 'Politique de confidentialité',
  contenu: '[POLITIQUE DE CONFIDENTIALITÉ OFFICIELLE À INSÉRER]',
  sommaire: ['Données collectées', 'Utilisation', 'Partage', 'Conservation', 'Sécurité', 'Droits utilisateurs', 'Cookies ou technologies similaires', 'Contact'],
  sommaireLecture: ['Collecte des données', 'Utilisation des données', 'Partage', 'Conservation', 'Sécurité', 'Vos droits', 'Cookies', 'Contact'],
  chapitre: 'Conservation',
);

/// 121 / 122 — Conditions d'utilisation, politique de confidentialité.
class DocumentScreen extends StatelessWidget {
  const DocumentScreen(this.document, {super.key, this.vue = VueDocument.principale, this.clavier});
  final DocumentJuridique document;
  final VueDocument vue;
  final Widget? clavier;

  @override
  Widget build(BuildContext context) {
    final d = document;
    final politique = d.sommaire.isNotEmpty;
    PageParametre page(List<Widget> corps, {Widget? clavier}) => PageParametre(titre: d.titre, corps: corps, clavier: clavier);
    Widget contenu({bool principal = false}) => texteParametre(context, d.contenu, secondaire: !principal);
    const champ = ChampParametre('Rechercher dans le document', oeil: false);
    final dates = <Widget>[
      const LigneParametre('Entrée en vigueur', precision: '[DATE_ENTRÉE_EN_VIGUEUR]'),
      const LigneParametre('Dernière mise à jour', precision: '[DATE_MISE_À_JOUR]'),
      const LigneParametre('Ouvrir dans le navigateur', icone: BrainetIcons.lienExterne),
      const LigneParametre('Partager', icone: BrainetIcons.partage),
    ];
    const position = LigneParametre('Position de lecture', precision: '[POSITION_LECTURE]');
    switch (vue) {
      case VueDocument.principale:
        if (politique) {
          return PageParametre(titre: d.titre, hautCorps: 8, page: '1 / 2', corps: [
            ...dates,
            const SectionParametres('Sommaire'),
            for (final s in d.sommaire.take(6)) LigneParametre(s),
          ]);
        }
        return PageParametre(titre: d.titre, hautCorps: 8, corps: [
          SectionParametres(d.titre),
          ...dates,
          const SectionParametres('Sommaire'),
          explicationParametre(context, '[SOMMAIRE JURIDIQUE OFFICIEL À INSÉRER]'),
          const SectionParametres('Document officiel'),
          explicationParametre(context, d.contenu),
          position,
        ]);
      case VueDocument.principaleSuite:
        return PageParametre(titre: d.titre, hautCorps: 8, page: '2 / 2', corps: [
          for (final s in d.sommaire.skip(6)) LigneParametre(s),
          const SectionParametres('Politique officielle'),
          explicationParametre(context, d.contenu, lignes: 2),
          position,
        ]);
      case VueDocument.lecture:
        return page([
          titreParametre(context, d.titre),
          const LigneParametre('Date d’effet', precision: '[DATE_EFFET_OFFICIELLE]', recherche: true),
          const LigneParametre('Mise à jour', precision: '[DATE_MISE_À_JOUR_OFFICIELLE]', recherche: true),
          titreParametre(context, 'Sommaire'),
          for (final s in d.sommaireLecture) LigneParametre(s, recherche: true),
          contenu(),
        ]);
      case VueDocument.lectureSuite:
        return page([
          titreParametre(context, d.chapitre),
          contenu(),
          texteParametre(context, 'Le texte officiel reste à insérer. Aucun contenu juridique n’est inventé.'),
        ]);
      case VueDocument.recherche:
        return page([
          ChampParametre('Rechercher dans le document', valeur: d.chapitre, oeil: false),
          titreParametre(context, 'Sommaire · résultat'),
          LigneParametre(d.chapitre, recherche: true),
          contenu(),
        ]);
      case VueDocument.clavier:
        return page([ChampParametre(champ.libelle, valeur: d.chapitre, oeil: false), LigneParametre(d.chapitre, recherche: true)], clavier: clavier);
      case VueDocument.chargement:
        return page(squeletteParametres(context, 14, court: 240, rayon: 0));
      case VueDocument.erreur:
        return page([titreParametre(context, 'Le document n’a pas pu être chargé'), const BoutonParametre('Réessayer')]);
    }
  }
}
