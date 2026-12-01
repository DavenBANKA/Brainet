// Section 40 — Conversation privée.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'messages_screen.dart';
import 'nouveau_message.dart';
import 'vocal.dart';

enum TypeMessage { date, texte, photo, vocal, serie }

class MessageVue {
  const MessageVue._(
    this.type, {
    this.texte = '',
    this.heure = '',
    this.moi = false,
    this.droite = false,
    this.image,
    this.contexte,
    this.auteur,
    this.vitesse = '1×',
    this.ecoute = '',
    this.hauteurImage = 148,
    this.serie = const [],
    this.initiales = '',
    this.reactions,
    this.url,
  });

  /// Séparateur ou événement centré (11, secondaire).
  const MessageVue.date(String texte) : this._(TypeMessage.date, texte: texte);
  const MessageVue.texte(String texte, {required String heure, bool moi = false, bool? droite, String? contexte, String? auteur})
      : this._(TypeMessage.texte, texte: texte, heure: heure, moi: moi, droite: droite ?? moi, contexte: contexte, auteur: auteur);
  const MessageVue.photo(ImageProvider image, {required String texte, required String heure, bool moi = false, double hauteur = 148})
      : this._(TypeMessage.photo, image: image, texte: texte, heure: heure, moi: moi, hauteurImage: hauteur);
  /// [url] : fichier audio réel (lecture branchée) ; sans url, lecteur figé (captures Figma).
  const MessageVue.vocal({required String heure, bool moi = true, String? auteur, String vitesse = '1×', String ecoute = 'Non écouté', String? url})
      : this._(TypeMessage.vocal, heure: heure, moi: moi, droite: moi, auteur: auteur, vitesse: vitesse, ecoute: ecoute, url: url);

  /// Série d'un membre (groupe) : avatar 28 + bulles, réactions facultatives.
  const MessageVue.serie(List<MessageVue> serie, {ImageProvider? avatar, String initiales = '', String? reactions})
      : this._(TypeMessage.serie, serie: serie, image: avatar, initiales: initiales, reactions: reactions);

  final TypeMessage type;
  final String texte, heure, vitesse, ecoute, initiales;
  final String? auteur, reactions;
  final bool moi, droite;
  final ImageProvider? image;
  final double hauteurImage;
  final List<MessageVue> serie;

  /// Vocal : adresse du fichier audio.
  final String? url;

  /// Ligne au-dessus du texte (« En réponse à … »).
  final String? contexte;
}

/// Série de messages d'un membre de groupe.
class SerieMessages extends StatelessWidget {
  const SerieMessages(this.m, {super.key});
  final MessageVue m;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      AvatarBrainet(taille: 28, image: m.image, initiales: m.initiales, styleInitiales: BrainetText.medium13.copyWith(fontSize: 10)),
      const SizedBox(width: 8),
      Expanded(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          for (var i = 0; i < m.serie.length; i++) ...[if (i > 0) const SizedBox(height: 4), BulleMessage(m.serie[i])],
          if (m.reactions != null) ...[
            const SizedBox(height: 4),
            Text(m.reactions!, style: BrainetText.apercu12.copyWith(color: c.texte)),
          ],
        ]),
      ),
    ]);
  }
}

/// Bulle de message (rayon 16, marge 12) : à moi = surface tertiaire, à droite encadrée.
class BulleMessage extends StatelessWidget {
  const BulleMessage(this.m, {super.key, this.onAppuiLong});
  final MessageVue m;
  final VoidCallback? onAppuiLong;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final heure = Text(m.heure, textAlign: TextAlign.right, style: BrainetText.regular10.copyWith(color: c.texteSecondaire));
    final auteur = m.auteur == null
        ? null
        : Text(m.auteur!, style: BrainetText.regular11h16.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)], color: c.texte));
    final Widget contenu;
    if (m.type == TypeMessage.vocal) {
      contenu = SizedBox(
        width: 262,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (auteur != null) ...[auteur, const SizedBox(height: 8)],
          if (m.url != null) VocalEnDirect(m.url!, largeur: 262, moi: m.moi) else LecteurVocal(largeur: 262, vitesse: m.vitesse, ecoute: m.ecoute),
          const SizedBox(height: 8),
          heure,
        ]),
      );
    } else if (m.type == TypeMessage.photo) {
      contenu = SizedBox(
        width: 262,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          ClipRRect(borderRadius: BorderRadius.circular(8), child: Image(image: m.image!, width: 262, height: m.hauteurImage, fit: BoxFit.cover)),
          const SizedBox(height: 8),
          Text(m.texte, style: BrainetText.apercu12.copyWith(color: c.texte)),
          const SizedBox(height: 8),
          heure,
        ]),
      );
    } else {
      contenu = IntrinsicWidth(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (auteur != null) ...[auteur, const SizedBox(height: 8)],
          if (m.contexte != null) ...[
            Text(m.contexte!, style: BrainetText.regular11h16.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 8),
          ],
          Text(m.texte, style: BrainetText.regular13.copyWith(fontSize: 14, height: 1.45, color: c.texte)),
          const SizedBox(height: 8),
          heure,
        ]),
      );
    }
    return LayoutBuilder(
      builder: (_, cs) => Align(
        alignment: m.droite ? Alignment.centerRight : Alignment.centerLeft,
        child: GestureDetector(
          onLongPress: onAppuiLong,
          child: Container(
            constraints: BoxConstraints(maxWidth: m.type != TypeMessage.texte ? 286 : (cs.maxWidth >= 358 ? 268.8 : cs.maxWidth * 0.7566)),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: m.moi ? c.surfaceTertiaire : c.surface, borderRadius: BorderRadius.circular(16)),
            foregroundDecoration: m.droite ? BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: c.bordure)) : null,
            child: contenu,
          ),
        ),
      ),
    );
  }
}

enum Composeur { normal, saisie, reponse, bloque, consigne, aucun }

enum EtatConversation { echanges, vide, inaccessible }

enum SurcoucheConversation { aucune, menu, annulerEnvoi, piecesJointes, annulerFichier }

class ConversationScreen extends StatelessWidget {
  const ConversationScreen({
    super.key,
    required this.nom,
    this.sousTitre,
    this.prenom = '',
    this.groupe = false,
    this.consigne = '',
    this.vide,
    this.inaccessible,
    this.messages = const [],
    this.etat = EtatConversation.echanges,
    this.composeur = Composeur.normal,
    this.saisie = '',
    this.reponseA,
    this.echec = false,
    this.chargementAnciens = false,
    this.clavier,
    this.surcouche = SurcoucheConversation.aucune,
    this.onRetour,
    this.onReessayer,
    this.onAction,
    this.pied,
    this.bandeau,
    this.dialogue,
    this.controleur,
    this.defilement,
    this.enregistrement = false,
  });

  /// Saisie réelle du composeur (bouton Envoyer dès qu'il y a du texte).
  final TextEditingController? controleur;
  final ScrollController? defilement;

  /// Vocal en cours d'enregistrement : le micro devient « Arrêter et envoyer ».
  final bool enregistrement;

  /// Remplace le composeur (panneaux vocaux, consignes).
  final Widget? pied;

  /// Encadré au-dessus de l'historique.
  final Widget? bandeau;

  /// Dialogue bas affiché sous voile.
  final Widget? dialogue;
  final String nom, prenom, saisie;
  final String? sousTitre;

  /// Groupe : une seule commande (options), espacement de 16 entre les éléments.
  final bool groupe;

  /// Texte de l'encadré du composeur [Composeur.consigne].
  final String consigne;

  /// (icône, titre, texte) de l'état vide ; par défaut « Dites bonjour à … ».
  final (BrainetIconData, String, String)? vide;

  /// (titre, texte, action) de l'état inaccessible.
  final (String, String, String)? inaccessible;
  final List<MessageVue> messages;
  final EtatConversation etat;
  final Composeur composeur;

  /// (auteur, extrait) du message auquel on répond.
  final (String, String)? reponseA;
  final bool echec, chargementAnciens;
  final Widget? clavier;
  final SurcoucheConversation surcouche;
  final VoidCallback? onRetour, onReessayer;
  final ValueChanged<String>? onAction;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final haut = MediaQuery.paddingOf(context).top;
    final bas = MediaQuery.paddingOf(context).bottom;

    final enTete = SizedBox(
      height: 64,
      child: Row(children: [
        Padding(padding: const EdgeInsets.fromLTRB(16, 4, 0, 0), child: BoutonIcone(BrainetIcons.retour, libelle: 'Retour', onTap: onRetour)),
        const SizedBox(width: 4),
        Expanded(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Semantics(header: true, child: Text(nom, maxLines: 1, style: BrainetText.titre16.copyWith(color: c.texte))),
            if (sousTitre != null) ...[
              const SizedBox(height: 2),
              Text(sousTitre!, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.regular11.copyWith(color: c.texteSecondaire)),
            ],
          ]),
        ),
        const SizedBox(width: 4),
        if (!groupe) ...[
          BoutonIcone(BrainetIcons.telephone, libelle: 'Appel audio', onTap: () => onAction?.call('appel')),
          const SizedBox(width: 4),
          BoutonIcone(BrainetIcons.video, libelle: 'Appel vidéo', onTap: () => onAction?.call('video')),
          const SizedBox(width: 4),
        ],
        BoutonIcone(BrainetIcons.options, libelle: 'Options de la conversation', onTap: () => onAction?.call('menu')),
        const SizedBox(width: 8),
      ]),
    );

    final List<Widget> contenu = switch (etat) {
      EtatConversation.vide => [
          VideCompact(
            icone: vide?.$1 ?? BrainetIcons.bulle,
            titre: vide?.$2 ?? 'Dites bonjour à $prenom',
            texte: vide?.$3 ?? 'Votre premier message donnera le ton à votre échange.',
          ),
        ],
      EtatConversation.inaccessible => [
          VideCompact(
            icone: BrainetIcons.cadenas,
            titre: inaccessible?.$1 ?? 'Conversation inaccessible',
            texte: inaccessible?.$2 ?? 'Vous n’avez plus accès à cette conversation.',
            action: BoutonInverse(inaccessible?.$3 ?? 'Retour aux conversations', onTap: onRetour),
          ),
        ],
      EtatConversation.echanges => [
          if (bandeau != null) ...[bandeau!, const SizedBox(height: 16)],
          if (echec) ...[
            const EncadreInfo('Votre message n’a pas pu être envoyé.', erreur: true),
            const SizedBox(height: 16),
            BoutonContour('Réessayer', onTap: onReessayer),
            const SizedBox(height: 16),
          ],
          if (chargementAnciens) ...[
            Text('Chargement des anciens messages…', style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 16),
          ],
          for (var i = 0; i < messages.length; i++) ...[
            if (i > 0) SizedBox(height: groupe ? 16 : 12),
            switch (messages[i].type) {
              TypeMessage.date => Text(messages[i].texte, textAlign: TextAlign.center, style: BrainetText.regular11.copyWith(color: c.texteSecondaire)),
              TypeMessage.serie => SerieMessages(messages[i]),
              _ => BulleMessage(messages[i]),
            },
          ],
        ],
    };

    final Widget? basDePage = pied != null ? BarreActions(child: pied!) : switch (composeur) {
      Composeur.aucun => null,
      Composeur.consigne => Container(
          decoration: BoxDecoration(color: c.fond, border: Border(top: BorderSide(color: c.bordure))),
          padding: EdgeInsets.fromLTRB(12, 12, 12, 12 + (clavier == null ? bas : 0)),
          child: Container(
            decoration: BoxDecoration(color: c.fond, border: Border(top: BorderSide(color: c.bordure))),
            padding: const EdgeInsets.all(8),
            child: EncadreInfo(consigne),
          ),
        ),
      Composeur.bloque => Container(
          decoration: BoxDecoration(color: c.fond, border: Border(top: BorderSide(color: c.bordure))),
          padding: EdgeInsets.fromLTRB(12, 12, 12, 12 + (clavier == null ? bas : 0)),
          child: const EncadreInfo('Vous ne pouvez plus envoyer de messages dans cette conversation.'),
        ),
      _ => Container(
          decoration: BoxDecoration(color: c.fond, border: Border(top: BorderSide(color: c.bordure))),
          padding: EdgeInsets.fromLTRB(12, 12, 12, 12 + (clavier == null ? bas : 0)),
          child: Container(
            decoration: BoxDecoration(color: c.fond, border: Border(top: BorderSide(color: c.bordure))),
            padding: const EdgeInsets.all(8),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              if (composeur == Composeur.reponse && reponseA != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('Répondre à ${reponseA!.$1}', style: BrainetText.apercu12.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)], color: c.texte)),
                    Text(reponseA!.$2, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.apercu12.copyWith(color: c.texteSecondaire)),
                  ]),
                ),
                const SizedBox(height: 8),
              ],
              SizedBox(
                height: 52,
                child: Row(children: [
                  BoutonIcone(BrainetIcons.plus, libelle: 'Ajouter une pièce jointe', onTap: () => onAction?.call('piece')),
                  const SizedBox(width: 4),
                  Expanded(
                    child: controleur == null
                        ? ChampMessages(texte: composeur == Composeur.saisie ? saisie : 'Écrire un message…')
                        : ChampMessages(texte: enregistrement ? 'Enregistrement en cours…' : 'Écrire un message…', controleur: controleur, onSubmitted: (_) => onAction?.call('envoyer')),
                  ),
                  const SizedBox(width: 4),
                  BoutonIcone(BrainetIcons.sourire, libelle: 'Emoji', onTap: () => onAction?.call('emoji')),
                  const SizedBox(width: 4),
                  if (controleur != null)
                    ValueListenableBuilder<TextEditingValue>(
                      valueListenable: controleur!,
                      builder: (context, v, _) => v.text.trim().isNotEmpty
                          ? BoutonIcone(BrainetIcons.envoyer, libelle: 'Envoyer', onTap: () => onAction?.call('envoyer'))
                          : BoutonIcone(enregistrement ? BrainetIcons.envoyer : BrainetIcons.micro, libelle: enregistrement ? 'Arrêter et envoyer le vocal' : 'Enregistrer un vocal', onTap: () => onAction?.call('vocal')),
                    )
                  else
                    composeur == Composeur.saisie
                        ? BoutonIcone(BrainetIcons.envoyer, libelle: 'Envoyer', onTap: () => onAction?.call('envoyer'))
                        : BoutonIcone(BrainetIcons.micro, libelle: 'Enregistrer un vocal', onTap: () => onAction?.call('vocal')),
                ]),
              ),
            ]),
          ),
        ),
    };

    return ColoredBox(
      color: c.fond,
      child: Stack(children: [
        Column(children: [
          SizedBox(height: haut),
          enTete,
          Expanded(child: ListView(controller: defilement, padding: const EdgeInsets.all(16), physics: const ClampingScrollPhysics(), children: contenu)),
          if (basDePage != null) basDePage,
          if (clavier != null) clavier!,
        ]),
        if (dialogue != null) ...[
          Positioned(top: haut + 64, left: 0, right: 0, bottom: 0, child: const ColoredBox(color: BrainetColors.voile)),
          Positioned(left: 0, right: 0, bottom: 0, child: dialogue!),
        ],
        if (surcouche != SurcoucheConversation.aucune) ...[
          Positioned(top: haut + 64, left: 0, right: 0, bottom: 0, child: const ColoredBox(color: BrainetColors.voile)),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: switch (surcouche) {
              SurcoucheConversation.menu => PanneauLignes(lignes: [
                  LigneAction('Répondre', BrainetIcons.repondre, onTap: () => onAction?.call('repondre')),
                  LigneAction('Copier', BrainetIcons.copier, onTap: () => onAction?.call('copier')),
                  LigneAction('Transférer', BrainetIcons.transferer, onTap: () => onAction?.call('transferer')),
                  LigneAction('Supprimer pour soi', BrainetIcons.poubelle, danger: true, onTap: () => onAction?.call('supprimer')),
                ]),
              SurcoucheConversation.piecesJointes => PanneauLignes(titre: 'Ajouter à la conversation', marge: 24, lignes: [
                  LigneAction('Photo', BrainetIcons.image, onTap: () => onAction?.call('photo')),
                  LigneAction('Vidéo', BrainetIcons.video, onTap: () => onAction?.call('video')),
                  LigneAction('Document', BrainetIcons.fichier, onTap: () => onAction?.call('document')),
                  LigneAction('Message vocal', BrainetIcons.micro, onTap: () => onAction?.call('vocal')),
                  LigneAction('Localisation', BrainetIcons.repere, onTap: () => onAction?.call('localisation')),
                ]),
              SurcoucheConversation.annulerFichier => DialogueBas(
                  titre: 'Annuler l’envoi du fichier ?',
                  texte: 'Le fichier ne sera pas envoyé. Votre message facultatif sera conservé.',
                  principal: 'Annuler l’envoi',
                  onPrincipal: () => onAction?.call('annulerEnvoi'),
                  onAnnuler: () => onAction?.call('fermer'),
                ),
              _ => DialogueBas(
                  titre: 'Annuler l’envoi de ce message ?',
                  texte: 'Ce message récent a été envoyé par vous. Vous pouvez encore en annuler l’envoi.',
                  principal: 'Annuler l’envoi',
                  danger: true,
                  onPrincipal: () => onAction?.call('annulerEnvoi'),
                  onAnnuler: () => onAction?.call('fermer'),
                ),
            },
          ),
        ],
      ]),
    );
  }
}

/// Bouton contour 48 (fond, bord).
class BoutonContour extends StatelessWidget {
  const BoutonContour(this.libelle, {super.key, this.onTap});
  final String libelle;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: 48,
          decoration: BoxDecoration(color: c.fond, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
          alignment: Alignment.center,
          child: Text(libelle, style: BrainetText.semi15.copyWith(color: c.texte)),
        ),
      ),
    );
  }
}

/// Ligne de panneau : 56, libellé 14/500, icône 20, filet bas.
class LigneAction extends StatelessWidget {
  const LigneAction(this.libelle, this.icone, {super.key, this.danger = false, this.onTap, this.info});
  final String libelle;
  final String? info;
  final BrainetIconData icone;
  final bool danger;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final coul = danger ? rougeMessages(context) : c.texte;
    return Semantics(
      button: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          // Hauteur du Figma (56 / 62), qui grandit si l'information passe sur deux lignes.
          constraints: BoxConstraints(minHeight: info == null ? 56 : 62),
          alignment: Alignment.centerLeft,
          padding: info == null ? null : const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
          child: Row(children: [
            Expanded(
              child: info == null
                  ? Text(libelle, style: BrainetText.action14.copyWith(color: coul))
                  : Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(libelle, style: BrainetText.action14.copyWith(color: coul)),
                      const SizedBox(height: 4),
                      Text(info!, style: BrainetText.apercu12.copyWith(color: c.texteSecondaire)),
                    ]),
            ),
            const SizedBox(width: 12),
            BrainetIcon(icone, taille: 20, couleur: coul),
          ]),
        ),
      ),
    );
  }
}

/// Panneau bas (surface tertiaire, rayon 20) : titre facultatif 18 + lignes d'action.
class PanneauLignes extends StatelessWidget {
  const PanneauLignes({super.key, this.titre, required this.lignes, this.marge = 20});
  final String? titre;
  final List<Widget> lignes;
  final double marge;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: EdgeInsets.all(marge),
      decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: const BorderRadius.vertical(top: Radius.circular(20))),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (titre != null) Semantics(header: true, child: Text(titre!, style: BrainetText.titre18Panneau.copyWith(color: c.texte))),
        for (final l in lignes) Padding(padding: EdgeInsets.only(top: titre == null ? 0 : 8), child: l),
      ]),
    );
  }
}

/// Dialogue bas : titre 20/29, texte 14, action principale (danger ou inversée) + « Annuler ».
class DialogueBas extends StatelessWidget {
  const DialogueBas({super.key, required this.titre, required this.texte, required this.principal, this.danger = false, this.onPrincipal, this.onAnnuler, this.texteSuite});
  final String titre, texte, principal;

  /// Second paragraphe (espacement 16).
  final String? texteSuite;
  final bool danger;
  final VoidCallback? onPrincipal, onAnnuler;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: const BorderRadius.vertical(top: Radius.circular(20))),
      foregroundDecoration: BoxDecoration(borderRadius: const BorderRadius.vertical(top: Radius.circular(20)), border: Border.all(color: c.bordure)),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Semantics(header: true, child: Text(titre, style: BrainetText.titre20Vide.copyWith(height: 29 / 20, color: c.texte))),
        const SizedBox(height: 16),
        Text(texte, style: BrainetText.regular13.copyWith(fontSize: 14, height: 1.45, color: c.texteSecondaire)),
        if (texteSuite != null) ...[
          const SizedBox(height: 16),
          Text(texteSuite!, style: BrainetText.regular13.copyWith(fontSize: 14, height: 1.45, color: c.texteSecondaire)),
        ],
        const SizedBox(height: 16),
        danger
            ? Semantics(
                button: true,
                child: GestureDetector(
                  onTap: onPrincipal,
                  child: Container(
                    height: 48,
                    decoration: BoxDecoration(color: BrainetColors.dangerPlein, borderRadius: BorderRadius.circular(12)),
                    alignment: Alignment.center,
                    child: Text(principal, style: BrainetText.semi15.copyWith(color: BrainetColors.mediaBlanc)),
                  ),
                ),
              )
            : BoutonInverse(principal, onTap: onPrincipal),
        const SizedBox(height: 8),
        BoutonContour('Annuler', onTap: onAnnuler),
      ]),
    );
  }
}
