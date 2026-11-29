// 07A — section 72 : préparation et publication (préparation, téléversement,
// envoi en arrière-plan, succès, erreurs, carrousel partiel, hors connexion),
// pour Publication, Reel, Moment et Combiné.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'creation_screen.dart';
import 'galerie.dart' show NoticeCreation;

enum TypeEnvoi { publication, reel, moment, combine }

enum EtapeEnvoi { preparation, televersement, arrierePlan, succes, connexion, nonPrisEnCharge, tropVolumineux, sessionExpiree, partiel, horsConnexion }

class EnvoiScreen extends StatelessWidget {
  const EnvoiScreen({
    super.key,
    required this.type,
    required this.etape,
    this.auteur = '',
    this.media,
    this.partiels = const [],
    this.legende = '',
    this.progression = 0.42,
    this.onReessayer,
    this.onBrouillon,
    this.onModifier,
    this.onAnnuler,
    this.onVoir,
    this.onAccueil,
  });
  final TypeEnvoi type;
  final EtapeEnvoi etape;
  final String auteur, legende;
  final ImageProvider? media;
  /// Carrousel partiel : miniatures (96 × 72) des médias concernés, numérotés à partir de 2.
  final List<ImageProvider> partiels;
  final double progression;
  final VoidCallback? onReessayer, onBrouillon, onModifier, onAnnuler, onVoir, onAccueil;

  String get _nom => switch (type) {
        TypeEnvoi.publication => 'Publication',
        TypeEnvoi.reel => 'Reel',
        TypeEnvoi.moment => 'Moment',
        TypeEnvoi.combine => 'Combiné',
      };

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final info = BrainetText.regular13h189.copyWith(color: c.texteSecondaire);
    final petit = BrainetText.regular12.copyWith(height: 1.45, color: c.texteSecondaire);
    final minuscule = _nom.toLowerCase();
    final succes = etape == EtapeEnvoi.succes;
    final erreur = switch (etape) {
      EtapeEnvoi.connexion => ('Connexion interrompue', 'Votre texte, vos médias et vos réglages sont conservés.'),
      EtapeEnvoi.nonPrisEnCharge => ('Média non pris en charge', 'Votre texte, vos médias et vos réglages sont conservés.'),
      EtapeEnvoi.tropVolumineux => ('Fichier trop volumineux', 'Votre texte, vos médias et vos réglages sont conservés.'),
      EtapeEnvoi.sessionExpiree => ('Session expirée', 'Reconnectez-vous pour réessayer. Vos données sont conservées.'),
      _ => null,
    };
    final titre = switch (etape) {
      EtapeEnvoi.preparation => 'Préparation de votre $minuscule…',
      EtapeEnvoi.televersement || EtapeEnvoi.arrierePlan => 'Envoi de votre $minuscule…',
      EtapeEnvoi.succes => switch (type) {
          TypeEnvoi.publication => 'Publication partagée',
          TypeEnvoi.reel => 'Reel publié',
          TypeEnvoi.moment => 'Moment partagé',
          TypeEnvoi.combine => 'Combiné publié',
        },
      EtapeEnvoi.partiel => 'Certains médias n’ont pas pu être préparés.',
      EtapeEnvoi.horsConnexion => 'Vous êtes hors connexion.',
      _ => 'Votre contenu n’a pas pu être publié.',
    };
    Widget ordre(String n) => Container(
          width: 32,
          height: 32,
          alignment: Alignment.center,
          decoration: const BoxDecoration(color: BrainetColors.mediaNoir, shape: BoxShape.circle),
          child: Text(n, style: BrainetText.semi13.copyWith(color: BrainetColors.mediaBlanc)),
        );
    final corps = <Widget>[
      Text('$_nom · $auteur', style: info),
      SizedBox(
        height: succes ? 240 : 200,
        child: Stack(fit: StackFit.expand, children: [
          if (media != null) Image(image: media!, fit: BoxFit.cover) else ColoredBox(color: c.surface),
          if (type == TypeEnvoi.reel)
            Center(
              child: Container(
                width: 48,
                height: 48,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: BrainetColors.mediaNoir.withValues(alpha: 0.7), shape: BoxShape.circle),
                child: const BrainetIcon(BrainetIcons.lecture, taille: 20, couleur: BrainetColors.mediaBlanc),
              ),
            ),
          if (type == TypeEnvoi.publication || type == TypeEnvoi.combine) Positioned(top: 8, right: 8, child: ordre('1/3')),
        ]),
      ),
      Semantics(header: true, liveRegion: true, child: Text(titre, style: BrainetText.titre24.copyWith(fontSize: 22, height: 1.45, color: c.texte))),
      ...switch (etape) {
        EtapeEnvoi.preparation => [
            Text('Optimisation et vérification des médias', style: info),
            BarreProgression(progression),
            Text('Vos médias originaux et votre texte restent conservés.', style: info),
            ActionCreation('Retour à l’édition', onTap: onModifier),
          ],
        EtapeEnvoi.televersement || EtapeEnvoi.arrierePlan => [
            Text('Téléversement des médias · ${(progression * 100).round()} %', style: info),
            BarreProgression(progression),
            if (etape == EtapeEnvoi.arrierePlan) NoticeCreation('Publication en cours d’envoi', '$_nom · Vous pourrez continuer à utiliser Brainet.'),
            Text('Gardez votre création ouverte pendant l’envoi.', style: info),
            ActionCreation('Annuler l’envoi', onTap: onAnnuler),
          ],
        EtapeEnvoi.succes => [
            Text('Votre contenu est maintenant visible selon les paramètres choisis.', style: info),
            ActionCreation('Voir le contenu', principale: true, onTap: onVoir),
            ActionCreation('Retour à l’accueil', onTap: onAccueil),
          ],
        EtapeEnvoi.partiel => [
            Row(children: [
              for (final (i, m) in partiels.indexed) ...[
                if (i > 0) const SizedBox(width: 8),
                SizedBox(
                  width: 96,
                  height: 72,
                  child: Stack(fit: StackFit.expand, children: [
                    Image(image: m, fit: BoxFit.cover),
                    Positioned(top: 8, right: 8, child: ordre('${i + 2}')),
                  ]),
                ),
              ],
            ]),
            Text('Médias ${[for (var i = 0; i < partiels.length; i++) i + 2].join(' et ')} · Le premier média et la légende sont conservés.', style: info),
            ActionCreation('Réessayer', principale: true, onTap: onReessayer),
            ActionCreation('Retirer médias concernés', onTap: onModifier),
            ActionCreation('Retourner à l’édition', onTap: onModifier),
          ],
        EtapeEnvoi.horsConnexion => [
            Text('Votre création est conservée. Aucun contenu n’a été partagé.', style: info),
            ActionCreation('Enregistrer comme brouillon', principale: true, onTap: onBrouillon),
            ActionCreation('Réessayer lorsque connexion revient', onTap: onReessayer),
            if (legende.isNotEmpty) Text(legende, style: petit),
          ],
        _ => [
            NoticeCreation(erreur!.$1, erreur.$2),
            ActionCreation('Réessayer', principale: true, onTap: onReessayer),
            ActionCreation('Enregistrer comme brouillon', onTap: onBrouillon),
            ActionCreation('Modifier le contenu', onTap: onModifier),
            if (legende.isNotEmpty) Text(legende, style: petit),
          ],
      },
    ];
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation(_nom, onFermer: onAccueil),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
            for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 16), x],
          ]),
        ),
      ]),
    );
  }
}
