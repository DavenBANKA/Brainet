// Section 40 — Conversation privée.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'composeur.dart';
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
    this.source,
    this.id,
    this.statut = 0,
    this.progression,
    this.anime = false,
    this.video,
  });

  /// Identifiant API (appui long : partager, supprimer).
  final String? id;

  /// Accusé façon WhatsApp (messages envoyés) : 0 aucun, -1 envoi en cours, -2 échec,
  /// 1 envoyé (✓), 2 distribué (✓✓ gris), 3 vu (✓✓ bleu).
  final int statut;

  /// Transfert en cours d'une pièce jointe (0 → 1).
  final double? progression;

  /// Nouveau message : apparition animée.
  final bool anime;

  /// Adresse d'une vidéo (bulle vidéo).
  final String? video;

  /// Adresse du fichier audio d'un vocal (lecture réelle) ; null dans les captures.
  final String? source;

  /// Séparateur ou événement centré (11, secondaire).
  const MessageVue.date(String texte) : this._(TypeMessage.date, texte: texte);
  const MessageVue.texte(String texte, {required String heure, bool moi = false, bool? droite, String? contexte, String? auteur, String? id, int statut = 0, bool anime = false})
      : this._(TypeMessage.texte, texte: texte, heure: heure, moi: moi, droite: droite ?? moi, contexte: contexte, auteur: auteur, id: id, statut: statut, anime: anime);
  const MessageVue.photo(ImageProvider image, {required String texte, required String heure, bool moi = false, bool? droite, double hauteur = 148, String? id, int statut = 0, double? progression, bool anime = false, String? video})
      : this._(TypeMessage.photo, image: image, texte: texte, heure: heure, moi: moi, droite: droite ?? moi, hauteurImage: hauteur, id: id, statut: statut, progression: progression, anime: anime, video: video);
  const MessageVue.vocal({required String heure, bool moi = true, String? auteur, String vitesse = '1×', String ecoute = 'Non écouté', String? source, String? id, int statut = 0, double? progression, bool anime = false})
      : this._(TypeMessage.vocal, heure: heure, moi: moi, droite: moi, auteur: auteur, vitesse: vitesse, ecoute: ecoute, source: source, id: id, statut: statut, progression: progression, anime: anime);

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

  /// Ligne au-dessus du texte (« En réponse à … »).
  final String? contexte;
}

/// Série de messages d'un membre de groupe.
class SerieMessages extends StatelessWidget {
  const SerieMessages(this.m, {super.key});
  final MessageVue m;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      AvatarYann(taille: 28, image: m.image, initiales: m.initiales, styleInitiales: YannText.medium13.copyWith(fontSize: 10)),
      const SizedBox(width: 8),
      Expanded(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          for (var i = 0; i < m.serie.length; i++) ...[if (i > 0) const SizedBox(height: 4), BulleMessage(m.serie[i])],
          if (m.reactions != null) ...[
            const SizedBox(height: 4),
            Text(m.reactions!, style: YannText.apercu12.copyWith(color: c.texte)),
          ],
        ]),
      ),
    ]);
  }
}

/// Bulle de message (rayon 16, marge 12) : à moi = surface tertiaire, à droite encadrée.
class BulleMessage extends StatelessWidget {
  const BulleMessage(this.m, {super.key, this.onAppuiLong, this.onOuvrir});
  final MessageVue m;
  final VoidCallback? onAppuiLong;
  /// Appui sur une photo ou une vidéo (plein écran).
  final VoidCallback? onOuvrir;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    // Heure + accusé (coches façon WhatsApp) en bas à droite de la bulle.
    final heure = Row(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.end, children: [
      Text(m.heure, style: YannText.regular10.copyWith(color: c.texteSecondaire)),
      if (m.statut != 0) ...[const SizedBox(width: 3), CochesMessage(m.statut)],
    ]);
    final piedHeure = Align(alignment: Alignment.centerRight, child: heure);
    final auteur = m.auteur == null
        ? null
        : Text(m.auteur!, style: YannText.regular11h16.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)], color: c.texte));
    final transfert = m.progression;
    final Widget contenu;
    if (m.type == TypeMessage.vocal) {
      contenu = SizedBox(
        width: 262,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (auteur != null) ...[auteur, const SizedBox(height: 8)],
          if (transfert != null)
            Row(children: [
              SizedBox.square(dimension: 34, child: CircularProgressIndicator(value: transfert > 0 && transfert < 1 ? transfert : null, strokeWidth: 2.5, color: c.texte)),
              const SizedBox(width: 10),
              Expanded(child: Text('Envoi du vocal… ${transfert > 0 ? '${(transfert * 100).round()} %' : ''}', style: YannText.apercu12.copyWith(color: c.texte))),
            ])
          else
            m.source == null ? LecteurVocal(largeur: 262, vitesse: m.vitesse, ecoute: m.ecoute) : LecteurVocalEnDirect(m.source!, largeur: 262, moi: m.moi),
          const SizedBox(height: 6),
          piedHeure,
        ]),
      );
    } else if (m.type == TypeMessage.photo) {
      contenu = SizedBox(
        width: 262,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          GestureDetector(
            onTap: transfert == null ? onOuvrir : null,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: SizedBox(
                width: 262,
                height: m.hauteurImage,
                child: Stack(fit: StackFit.expand, children: [
                  Image(image: m.image!, fit: BoxFit.cover, gaplessPlayback: true, errorBuilder: (_, _, _) => ColoredBox(color: c.surfaceSecondaire)),
                  if (m.video != null && transfert == null)
                    const Center(child: CircleAvatar(radius: 24, backgroundColor: Color(0x8C000000), child: Icon(Icons.play_arrow_rounded, color: Colors.white, size: 32))),
                  // Transfert : voile sombre et anneau de progression, comme WhatsApp.
                  if (transfert != null) ...[
                    const ColoredBox(color: Color(0x66000000)),
                    Center(
                      child: Container(
                        width: 52,
                        height: 52,
                        padding: const EdgeInsets.all(6),
                        decoration: const BoxDecoration(color: Color(0x8C000000), shape: BoxShape.circle),
                        child: CircularProgressIndicator(value: transfert > 0 && transfert < 1 ? transfert : null, strokeWidth: 3, color: Colors.white),
                      ),
                    ),
                  ],
                ]),
              ),
            ),
          ),
          if (m.texte.isNotEmpty) ...[const SizedBox(height: 8), Text(m.texte, style: YannText.apercu12.copyWith(color: c.texte))],
          const SizedBox(height: 6),
          piedHeure,
        ]),
      );
    } else {
      contenu = IntrinsicWidth(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (auteur != null) ...[auteur, const SizedBox(height: 8)],
          if (m.contexte != null) ...[
            Text(m.contexte!, style: YannText.regular11h16.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 8),
          ],
          Text(m.texte, style: YannText.regular13.copyWith(fontSize: 14, height: 1.45, color: c.texte)),
          const SizedBox(height: 4),
          piedHeure,
        ]),
      );
    }
    final bulle = LayoutBuilder(
      builder: (_, cs) => Align(
        alignment: m.droite ? Alignment.centerRight : Alignment.centerLeft,
        child: GestureDetector(
          onLongPress: onAppuiLong,
          child: Container(
            constraints: BoxConstraints(maxWidth: m.type != TypeMessage.texte ? 286 : (cs.maxWidth >= 358 ? 268.8 : cs.maxWidth * 0.7566)),
            padding: EdgeInsets.fromLTRB(m.type == TypeMessage.photo ? 4 : 12, m.type == TypeMessage.photo ? 4 : 9, m.type == TypeMessage.photo ? 4 : 10, 7),
            decoration: BoxDecoration(color: m.moi ? c.surfaceTertiaire : c.surface, borderRadius: BorderRadius.circular(16)),
            foregroundDecoration: m.droite ? BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: c.bordure)) : null,
            child: contenu,
          ),
        ),
      ),
    );
    return m.anime ? _Apparition(droite: m.droite, child: bulle) : bulle;
  }
}

/// Coches façon WhatsApp : horloge (envoi), ✓ envoyé, ✓✓ distribué, ✓✓ bleu vu, ! échec.
class CochesMessage extends StatelessWidget {
  const CochesMessage(this.statut, {super.key});
  final int statut;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final (IconData icone, Color couleur, String libelle) = switch (statut) {
      -1 => (Icons.schedule_rounded, c.texteSecondaire, 'Envoi en cours'),
      -2 => (Icons.error_outline_rounded, c.erreur, 'Échec de l’envoi'),
      1 => (Icons.done_rounded, c.texteSecondaire, 'Envoyé'),
      2 => (Icons.done_all_rounded, c.texteSecondaire, 'Distribué'),
      _ => (Icons.done_all_rounded, const Color(0xFF53BDEB), 'Vu'),
    };
    return Semantics(label: libelle, child: Icon(icone, size: statut == -1 ? 13 : 16, color: couleur));
  }
}

/// Apparition d'un nouveau message : glisse depuis le bas, léger zoom et fondu (WhatsApp).
class _Apparition extends StatefulWidget {
  const _Apparition({required this.child, required this.droite});
  final Widget child;
  final bool droite;
  @override
  State<_Apparition> createState() => _ApparitionState();
}

class _ApparitionState extends State<_Apparition> with SingleTickerProviderStateMixin {
  late final AnimationController _a = AnimationController(vsync: this, duration: const Duration(milliseconds: 260))..forward();
  late final Animation<double> _c = CurvedAnimation(parent: _a, curve: Curves.easeOutCubic);
  @override
  void dispose() {
    _a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(
        opacity: _c,
        child: SlideTransition(
          position: Tween(begin: const Offset(0, .35), end: Offset.zero).animate(_c),
          child: ScaleTransition(alignment: widget.droite ? Alignment.bottomRight : Alignment.bottomLeft, scale: Tween<double>(begin: .92, end: 1).animate(_c), child: widget.child),
        ),
      );
}

enum Composeur { normal, saisie, reponse, bloque, consigne, aucun }

enum EtatConversation { echanges, vide, inaccessible }

enum SurcoucheConversation { aucune, menu, annulerEnvoi, piecesJointes, annulerFichier }

class ConversationScreen extends StatelessWidget {
  const ConversationScreen({
    super.key,
    required this.nom,
    this.sousTitre,
    this.sousTitreActif = false,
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
    this.appels,
    this.onAppuiLongMessage,
    this.onOuvrirMedia,
  });

  /// Appui long sur une bulle : menu (copier, partager, supprimer).
  final ValueChanged<MessageVue>? onAppuiLongMessage;
  /// Appui sur une photo / vidéo.
  final ValueChanged<MessageVue>? onOuvrirMedia;

  /// Boutons d'appel dans l'en-tête ; par défaut seulement en tête-à-tête (Figma).
  final bool? appels;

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
  /// Sous-titre « est en train d'écrire… » : en vert, comme WhatsApp.
  final bool sousTitreActif;

  /// Groupe : une seule commande (options), espacement de 16 entre les éléments.
  final bool groupe;

  /// Texte de l'encadré du composeur [Composeur.consigne].
  final String consigne;

  /// (icône, titre, texte) de l'état vide ; par défaut « Dites bonjour à … ».
  final (YannIconData, String, String)? vide;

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
    final c = YannColors.of(context);
    final haut = MediaQuery.paddingOf(context).top;
    final bas = MediaQuery.paddingOf(context).bottom;

    final enTete = SizedBox(
      height: 64,
      child: Row(children: [
        Padding(padding: const EdgeInsets.fromLTRB(16, 4, 0, 0), child: BoutonIcone(YannIcons.retour, libelle: 'Retour', onTap: onRetour)),
        const SizedBox(width: 4),
        Expanded(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () => onAction?.call('profil'),
            child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
              Semantics(header: true, child: Text(nom, maxLines: 1, style: YannText.titre16.copyWith(color: c.texte))),
              if (sousTitre != null) ...[
                const SizedBox(height: 2),
                Text(sousTitre!, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.regular11.copyWith(color: sousTitreActif ? const Color(0xFF25D366) : c.texteSecondaire, fontStyle: sousTitreActif ? FontStyle.italic : FontStyle.normal)),
              ],
            ]),
          ),
        ),
        const SizedBox(width: 4),
        if (appels ?? !groupe) ...[
          BoutonIcone(YannIcons.telephone, libelle: 'Appel audio', onTap: () => onAction?.call('appel')),
          const SizedBox(width: 4),
          BoutonIcone(YannIcons.video, libelle: 'Appel vidéo', onTap: () => onAction?.call('video')),
          const SizedBox(width: 4),
        ],
        BoutonIcone(YannIcons.options, libelle: 'Options de la conversation', onTap: () => onAction?.call('menu')),
        const SizedBox(width: 8),
      ]),
    );

    final List<Widget> contenu = switch (etat) {
      EtatConversation.vide => [
          VideCompact(
            icone: vide?.$1 ?? YannIcons.bulle,
            titre: vide?.$2 ?? 'Dites bonjour à $prenom',
            texte: vide?.$3 ?? 'Votre premier message donnera le ton à votre échange.',
          ),
        ],
      EtatConversation.inaccessible => [
          VideCompact(
            icone: YannIcons.cadenas,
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
            Text('Chargement des anciens messages…', style: YannText.regular13h189.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 16),
          ],
          for (var i = 0; i < messages.length; i++) ...[
            if (i > 0) SizedBox(height: groupe ? 16 : 12),
            switch (messages[i].type) {
              TypeMessage.date => Text(messages[i].texte, textAlign: TextAlign.center, style: YannText.regular11.copyWith(color: c.texteSecondaire)),
              TypeMessage.serie => SerieMessages(messages[i]),
              _ => BulleMessage(messages[i], onAppuiLong: onAppuiLongMessage == null ? null : () => onAppuiLongMessage!(messages[i]), onOuvrir: onOuvrirMedia == null ? null : () => onOuvrirMedia!(messages[i])),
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
      // Conversation réelle : barre façon WhatsApp avec clavier d'émojis.
      _ when controleur != null => ColoredBox(
          color: c.fond,
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            if (composeur == Composeur.reponse && reponseA != null)
              Container(
                margin: const EdgeInsets.fromLTRB(8, 6, 8, 0),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12), border: Border(left: BorderSide(color: c.texte, width: 3))),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('Répondre à ${reponseA!.$1}', style: YannText.apercu12.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)], color: c.texte)),
                  Text(reponseA!.$2, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.apercu12.copyWith(color: c.texteSecondaire)),
                ]),
              ),
            ComposeurMessage(controleur: controleur!, enregistrement: enregistrement, bas: clavier == null ? bas : 0, onAction: (a) => onAction?.call(a)),
          ]),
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
                    Text('Répondre à ${reponseA!.$1}', style: YannText.apercu12.copyWith(fontWeight: FontWeight.w600, fontVariations: const [FontVariation('wght', 600)], color: c.texte)),
                    Text(reponseA!.$2, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.apercu12.copyWith(color: c.texteSecondaire)),
                  ]),
                ),
                const SizedBox(height: 8),
              ],
              SizedBox(
                height: 52,
                child: Row(children: [
                  BoutonIcone(YannIcons.plus, libelle: 'Ajouter une pièce jointe', onTap: () => onAction?.call('piece')),
                  const SizedBox(width: 4),
                  Expanded(
                    child: controleur == null
                        ? ChampMessages(texte: composeur == Composeur.saisie ? saisie : 'Écrire un message…')
                        : ChampMessages(texte: enregistrement ? 'Enregistrement en cours…' : 'Écrire un message…', controleur: controleur, onSubmitted: (_) => onAction?.call('envoyer')),
                  ),
                  const SizedBox(width: 4),
                  BoutonIcone(YannIcons.sourire, libelle: 'Emoji', onTap: () => onAction?.call('emoji')),
                  const SizedBox(width: 4),
                  if (controleur != null)
                    ValueListenableBuilder<TextEditingValue>(
                      valueListenable: controleur!,
                      builder: (context, v, _) => v.text.trim().isNotEmpty
                          ? BoutonIcone(YannIcons.envoyer, libelle: 'Envoyer', onTap: () => onAction?.call('envoyer'))
                          : BoutonIcone(enregistrement ? YannIcons.envoyer : YannIcons.micro, libelle: enregistrement ? 'Arrêter et envoyer le vocal' : 'Enregistrer un vocal', onTap: () => onAction?.call('vocal')),
                    )
                  else
                    composeur == Composeur.saisie
                        ? BoutonIcone(YannIcons.envoyer, libelle: 'Envoyer', onTap: () => onAction?.call('envoyer'))
                        : BoutonIcone(YannIcons.micro, libelle: 'Enregistrer un vocal', onTap: () => onAction?.call('vocal')),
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
          Positioned(top: haut + 64, left: 0, right: 0, bottom: 0, child: const ColoredBox(color: YannColors.voile)),
          Positioned(left: 0, right: 0, bottom: 0, child: dialogue!),
        ],
        if (surcouche != SurcoucheConversation.aucune) ...[
          Positioned(top: haut + 64, left: 0, right: 0, bottom: 0, child: const ColoredBox(color: YannColors.voile)),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: switch (surcouche) {
              SurcoucheConversation.menu => PanneauLignes(lignes: [
                  LigneAction('Répondre', YannIcons.repondre, onTap: () => onAction?.call('repondre')),
                  LigneAction('Copier', YannIcons.copier, onTap: () => onAction?.call('copier')),
                  LigneAction('Transférer', YannIcons.transferer, onTap: () => onAction?.call('transferer')),
                  LigneAction('Supprimer pour soi', YannIcons.poubelle, danger: true, onTap: () => onAction?.call('supprimer')),
                ]),
              SurcoucheConversation.piecesJointes => PanneauLignes(titre: 'Ajouter à la conversation', marge: 24, lignes: [
                  LigneAction('Photo', YannIcons.image, onTap: () => onAction?.call('photo')),
                  LigneAction('Vidéo', YannIcons.video, onTap: () => onAction?.call('video')),
                  LigneAction('Document', YannIcons.fichier, onTap: () => onAction?.call('document')),
                  LigneAction('Message vocal', YannIcons.micro, onTap: () => onAction?.call('vocal')),
                  LigneAction('Localisation', YannIcons.repere, onTap: () => onAction?.call('localisation')),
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
    final c = YannColors.of(context);
    return Semantics(
      button: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: 48,
          decoration: BoxDecoration(color: c.fond, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
          alignment: Alignment.center,
          child: Text(libelle, style: YannText.semi15.copyWith(color: c.texte)),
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
  final YannIconData icone;
  final bool danger;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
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
                  ? Text(libelle, style: YannText.action14.copyWith(color: coul))
                  : Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(libelle, style: YannText.action14.copyWith(color: coul)),
                      const SizedBox(height: 4),
                      Text(info!, style: YannText.apercu12.copyWith(color: c.texteSecondaire)),
                    ]),
            ),
            const SizedBox(width: 12),
            YannIcon(icone, taille: 20, couleur: coul),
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
    final c = YannColors.of(context);
    return Container(
      padding: EdgeInsets.all(marge),
      decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: const BorderRadius.vertical(top: Radius.circular(20))),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (titre != null) Semantics(header: true, child: Text(titre!, style: YannText.titre18Panneau.copyWith(color: c.texte))),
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
    final c = YannColors.of(context);
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: const BorderRadius.vertical(top: Radius.circular(20))),
      foregroundDecoration: BoxDecoration(borderRadius: const BorderRadius.vertical(top: Radius.circular(20)), border: Border.all(color: c.bordure)),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Semantics(header: true, child: Text(titre, style: YannText.titre20Vide.copyWith(height: 29 / 20, color: c.texte))),
        const SizedBox(height: 16),
        Text(texte, style: YannText.regular13.copyWith(fontSize: 14, height: 1.45, color: c.texteSecondaire)),
        if (texteSuite != null) ...[
          const SizedBox(height: 16),
          Text(texteSuite!, style: YannText.regular13.copyWith(fontSize: 14, height: 1.45, color: c.texteSecondaire)),
        ],
        const SizedBox(height: 16),
        danger
            ? Semantics(
                button: true,
                child: GestureDetector(
                  onTap: onPrincipal,
                  child: Container(
                    height: 48,
                    decoration: BoxDecoration(color: YannColors.dangerPlein, borderRadius: BorderRadius.circular(12)),
                    alignment: Alignment.center,
                    child: Text(principal, style: YannText.semi15.copyWith(color: YannColors.mediaBlanc)),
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
