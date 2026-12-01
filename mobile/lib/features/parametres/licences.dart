// Licences et mentions : éditeur, propriété intellectuelle, licence d'utilisation
// de l'application et composants open source. « Powered by Horyzons ».
import 'package:flutter/material.dart';

import '../../ui/social_kit.dart' show symboleYann;
import '../../ui/tokens.dart';
import 'parametres_screen.dart';

class LicencesScreen extends StatelessWidget {
  const LicencesScreen({super.key, required this.version});
  final String version;

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final annee = DateTime.now().year;
    Widget titre(String t) => Padding(
          padding: const EdgeInsets.only(top: 22, bottom: 8),
          child: Text(t, style: YannText.semi15.copyWith(color: c.texte)),
        );
    Widget texte(String t) => Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Text(t, style: YannText.regular13.copyWith(color: c.texteSecondaire, height: 1.5)),
        );
    return PageParametre(titre: 'Licences', corps: [
      Center(
        child: Column(children: [
          const SizedBox(height: 8),
          Image.asset(symboleYann, width: 64, height: 64, color: c.texte),
          const SizedBox(height: 12),
          Text('Yann', style: YannText.semi16.copyWith(color: c.texte, fontSize: 22)),
          const SizedBox(height: 4),
          Text('Version $version', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
            decoration: BoxDecoration(borderRadius: BorderRadius.circular(99), border: Border.all(color: c.bordure)),
            child: Text.rich(TextSpan(children: [
              TextSpan(text: 'Powered by ', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
              TextSpan(text: 'Horyzons', style: YannText.semi13.copyWith(color: c.texte, letterSpacing: .3)),
            ])),
          ),
          const SizedBox(height: 10),
          Text('© $annee Horyzons. Tous droits réservés.', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
        ]),
      ),
      titre('Éditeur'),
      texte('Yann est un réseau social conçu, développé et exploité par Horyzons, à Lomé (Togo). Horyzons est responsable de l’application mobile, du site web et des services associés.'),
      titre('Propriété intellectuelle'),
      texte('La marque Yann, son logo, son symbole, son identité visuelle, ses formats (dont le Combiné, les Mémos et les Moments) ainsi que l’ensemble des éléments de l’application sont la propriété exclusive de Horyzons. Toute reproduction, représentation ou adaptation, totale ou partielle, sans autorisation écrite préalable est interdite.'),
      titre('Licence d’utilisation de l’application'),
      texte('Horyzons vous accorde une licence personnelle, non exclusive, non transférable et révocable pour installer et utiliser l’application Yann sur vos appareils, à des fins privées et conformément aux Conditions d’utilisation.'),
      texte('Il est interdit de copier, modifier, décompiler, désassembler ou tenter d’extraire le code source de l’application, de la revendre, de la louer ou de la distribuer, ou de l’utiliser pour développer un service concurrent.'),
      titre('Vos contenus'),
      texte('Vous restez propriétaire des contenus que vous publiez. Vous accordez à Horyzons le droit de les héberger, de les afficher et de les diffuser dans Yann selon vos réglages d’audience, le temps nécessaire au fonctionnement du service.'),
      titre('Composants open source'),
      texte('Yann s’appuie sur des logiciels libres (Flutter, Dart et des bibliothèques de la communauté). Leurs licences et avis de droits d’auteur sont consultables ci-dessous.'),
      LigneParametre('Licences des composants open source', onTap: () => showLicensePage(context: context, applicationName: 'Yann', applicationVersion: '$version · Powered by Horyzons', applicationLegalese: '© $annee Horyzons')),
      titre('Contact'),
      texte('Pour toute question sur ces mentions ou pour une demande d’autorisation, écrivez-nous depuis Paramètres › Aide › Nous contacter.'),
      const SizedBox(height: 24),
    ]);
  }
}
