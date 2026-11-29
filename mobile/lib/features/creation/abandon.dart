// 07A — section 73 : abandon et sauvegarde de création (dialogue d'abandon sur
// Mémo, publication, carrousel, Reel, Moment, Combiné ; brouillon enregistré,
// échec de sauvegarde, envoi commencé, sauvegarde locale, reprise).
import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'creation_screen.dart';
import 'galerie.dart' show NoticeCreation;

enum TypeAbandon { memo, publication, carrousel, reel, moment, combine }

enum EtatAbandon { dialogue, brouillon, echecBrouillon, envoi, sauvegardeLocale, reprise }

class AbandonScreen extends StatelessWidget {
  const AbandonScreen({
    super.key,
    required this.type,
    this.etat = EtatAbandon.dialogue,
    this.media,
    this.texte = '',
    this.avatar,
    this.nom,
    this.pseudo,
    this.onContinuer,
    this.onBrouillon,
    this.onAbandonner,
  });
  final TypeAbandon type;
  final EtatAbandon etat;
  final ImageProvider? media;
  final String texte;
  final ImageProvider? avatar;
  final String? nom, pseudo;
  final VoidCallback? onContinuer, onBrouillon, onAbandonner;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final s = SessionScope.of(context);
    final nom = this.nom ?? s.name;
    final pseudo = this.pseudo ?? s.username;
    final meta = BrainetText.meta12.copyWith(color: c.texteSecondaire);
    final style = BrainetText.regular15.copyWith(color: c.texte);
    final memo = type == TypeAbandon.memo;
    final grand = type == TypeAbandon.reel || type == TypeAbandon.moment;
    final dialogue = etat == EtatAbandon.dialogue || etat == EtatAbandon.brouillon || etat == EtatAbandon.echecBrouillon || etat == EtatAbandon.envoi;
    Widget champ(String libelle, double hauteur) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(libelle, style: BrainetText.medium13.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 8),
          Container(
            height: hauteur,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
            foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
            child: Text(texte, style: style),
          ),
        ]);
    const mentions = LigneOption(icone: BrainetIcons.arobase, libelle: 'Mentions et hashtags', precision: '@leo.vagabond · #photographie');
    final corps = <Widget>[
      Container(
        height: 64,
        padding: const EdgeInsets.only(left: 16),
        child: Row(children: [
          AvatarBrainet(taille: 40, image: avatar, initiales: initialesDe(nom), styleInitiales: BrainetText.medium13),
          const SizedBox(width: 12),
          Expanded(
            child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.nom14.copyWith(color: c.texte)),
              const SizedBox(height: 4),
              SizedBox(height: 18, child: Row(children: [Text('@$pseudo', style: meta), const SizedBox(width: 6), Text('·', style: meta)])),
            ]),
          ),
        ]),
      ),
      if (memo)
        champ('Partagez une idée…', 236)
      else ...[
        SizedBox(
          height: grand ? 420 : 220,
          child: Stack(fit: StackFit.expand, children: [
            if (media != null) Image(image: media!, fit: BoxFit.cover) else ColoredBox(color: c.surface),
            if (type == TypeAbandon.reel)
              Center(
                child: Container(
                  width: 48,
                  height: 48,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: BrainetColors.mediaNoir.withValues(alpha: 0.7), shape: BoxShape.circle),
                  child: const BrainetIcon(BrainetIcons.lecture, taille: 20, couleur: BrainetColors.mediaBlanc),
                ),
              ),
            if (type == TypeAbandon.carrousel)
              Positioned(
                top: 8,
                right: 8,
                child: Container(
                  width: 32,
                  height: 32,
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(color: BrainetColors.mediaNoir, shape: BoxShape.circle),
                  child: Text('1/3', style: BrainetText.semi13.copyWith(color: BrainetColors.mediaBlanc)),
                ),
              ),
          ]),
        ),
        if (type == TypeAbandon.combine) ...[
          const LigneOption(icone: BrainetIcons.image, libelle: 'Post · Les ruelles de Porto'),
          const LigneOption(icone: BrainetIcons.fichier, libelle: 'Mémo · Prendre le temps'),
        ],
        if (!grand) champ('Légende', 112),
      ],
      if (etat == EtatAbandon.envoi) ...[
        Text('Envoi de votre publication · 42 %', style: BrainetText.semi13.copyWith(height: 1.45, color: c.texte)),
        const BarreProgression(150 / 358),
      ],
      if (etat == EtatAbandon.sauvegardeLocale) ...[
        const NoticeCreation('Brouillon enregistré', 'Dernière sauvegarde il y a quelques secondes'),
        Text('Brouillon local · Sur cet appareil', style: BrainetText.regular12.copyWith(height: 1.45, color: c.texteSecondaire)),
      ],
      if (etat == EtatAbandon.reprise) ...[
        const NoticeCreation('Votre création a été restaurée', 'La légende, les 3 médias et les réglages ont été conservés.'),
        ActionCreation('Continuer à modifier', principale: true, onTap: onContinuer),
      ],
      mentions,
    ];
    final titre = switch (type) {
      TypeAbandon.memo => 'Nouveau Mémo',
      TypeAbandon.reel => 'Nouveau Reel',
      TypeAbandon.moment => 'Nouveau Moment',
      TypeAbandon.combine => 'Créateur de Combiné',
      _ => 'Nouvelle publication',
    };
    return Stack(children: [
      SafeArea(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          EnTeteCreation(titre, action: 'Publier', actionActive: true),
          Expanded(
            child: ListView(physics: const NeverScrollableScrollPhysics(), padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
              for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), x],
            ]),
          ),
        ]),
      ),
      if (dialogue)
        Positioned.fill(
          child: ColoredBox(
            color: BrainetColors.mediaNoir.withValues(alpha: 0.6),
            child: SafeArea(
              child: Align(
                alignment: Alignment.bottomCenter,
                child: DialogueAbandon(etat: etat, onContinuer: onContinuer, onBrouillon: onBrouillon, onAbandonner: onAbandonner),
              ),
            ),
          ),
        ),
    ]);
  }
}

/// Dialogue d'abandon (73) : titre 20, information, encadré facultatif,
/// « Continuer à modifier », « Enregistrer comme brouillon », « Abandonner ».
class DialogueAbandon extends StatelessWidget {
  const DialogueAbandon({super.key, this.etat = EtatAbandon.dialogue, this.onContinuer, this.onBrouillon, this.onAbandonner});
  final EtatAbandon etat;
  final VoidCallback? onContinuer, onBrouillon, onAbandonner;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final envoi = etat == EtatAbandon.envoi;
    final d = <Widget>[
      Semantics(header: true, child: Text(envoi ? 'Arrêter la publication ?' : 'Abandonner cette création ?', style: BrainetText.titre20.copyWith(color: c.texte))),
      Text(envoi ? 'L’envoi en cours sera annulé.' : 'Vos modifications non enregistrées seront perdues.', style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
      if (etat == EtatAbandon.brouillon) const NoticeCreation('Brouillon enregistré', 'Dernière sauvegarde il y a quelques secondes'),
      if (etat == EtatAbandon.echecBrouillon) const NoticeCreation('Échec de sauvegarde du brouillon', 'Votre texte et vos médias sont conservés dans l’éditeur.'),
      ActionCreation(envoi ? 'Continuer l’envoi' : 'Continuer à modifier', principale: true, onTap: onContinuer),
      ActionCreation(envoi ? 'Arrêter et enregistrer comme brouillon' : 'Enregistrer comme brouillon', onTap: onBrouillon),
      Semantics(
        button: true,
        label: envoi ? 'Arrêter et supprimer' : 'Abandonner',
        excludeSemantics: true,
        child: GestureDetector(
          onTap: onAbandonner,
          child: Container(
            height: 48,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: c.surface, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
            child: Text(envoi ? 'Arrêter et supprimer' : 'Abandonner', style: BrainetText.semi15.copyWith(color: BrainetColors.abandon)),
          ),
        ),
      ),
    ];
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 0, 16, 14),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
      foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(8)),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final (i, x) in d.indexed) ...[if (i > 0) const SizedBox(height: 12), x],
      ]),
    );
  }
}
