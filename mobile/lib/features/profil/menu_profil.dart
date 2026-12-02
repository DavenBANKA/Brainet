// 08A — section 94 « Menu du profil » : actions sur un profil, blocage, sourdine, partage, signalement.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';

import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';

enum EtapeMenu {
  compact,
  moi,
  prive,
  confirmationBlocage,
  bloque,
  confirmationDeblocage,
  lienCopie,
  partage,
  sourdinePublications,
  sourdineMoments,
  enCours,
  confirme,
  echec,
  motifs,
  precisions,
  envoiSignalement,
  signalementRecu,
  echecSignalement,
  confirmationNePlusSuivre,
  nePlusSuivreConfirme,
}

enum StyleBouton { secondaire, principal, danger }

class LigneMenu {
  const LigneMenu(this.icone, this.libelle, this.onTap, {this.danger = false});
  final YannIconData icone;
  final String libelle;
  final VoidCallback onTap;
  final bool danger;
}

class BoutonMenu {
  const BoutonMenu(this.libelle, this.onTap, {this.style = StyleBouton.secondaire});
  final String libelle;
  final VoidCallback onTap;
  final StyleBouton style;
}

/// « Menu du profil » : poignée, titre 18, texte 14, lignes bordées de 48, champ, boutons de 48.
class FeuilleMenu extends StatelessWidget {
  const FeuilleMenu({super.key, required this.titre, this.texte, this.lignes = const [], this.champ, this.note, this.boutons = const []});
  final String titre;
  final String? texte, note;
  final List<LigneMenu> lignes;
  final Widget? champ;
  final List<BoutonMenu> boutons;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final mq = MediaQuery.of(context);
    final clavier = mq.viewInsets.bottom > 0;
    final enfants = <Widget>[
      SizedBox(
        height: 12,
        child: Align(
          alignment: Alignment.topCenter,
          child: Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.texteSecondaire, borderRadius: BorderRadius.circular(2))),
          ),
        ),
      ),
      Semantics(header: true, child: Text(titre, style: YannText.titre18.copyWith(color: c.texte))),
      if (texte != null) Text(texte!, style: YannText.texte14.copyWith(color: c.texteSecondaire)),
      if (lignes.isNotEmpty)
        Column(children: [
          for (final l in lignes)
            Semantics(
              button: true,
              label: l.libelle,
              excludeSemantics: true,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: l.onTap,
                child: Container(
                  height: 48,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure)),
                  child: Row(children: [
                    const SizedBox(width: 1),
                    YannIcon(l.icone, taille: 22, couleur: l.danger ? c.danger : c.texte),
                    const SizedBox(width: 12),
                    Expanded(child: Text(l.libelle, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.texte14.copyWith(color: l.danger ? c.danger : c.texte))),
                  ]),
                ),
              ),
            ),
        ]),
      if (champ != null) champ!,
      if (note != null) Text(note!, style: YannText.meta12.copyWith(color: c.texteSecondaire)),
      for (final b in boutons)
        Semantics(
          button: true,
          label: b.libelle,
          excludeSemantics: true,
          child: GestureDetector(
            onTap: b.onTap,
            child: Container(
              height: 48,
              alignment: Alignment.center,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                color: switch (b.style) {
                  StyleBouton.principal => c.actionFond,
                  StyleBouton.danger => YannColors.dangerPlein,
                  StyleBouton.secondaire => c.surfaceTertiaire,
                },
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                b.libelle,
                style: YannText.bouton14.copyWith(
                  color: switch (b.style) {
                    StyleBouton.principal => c.actionTexte,
                    StyleBouton.danger => YannColors.mediaBlanc,
                    StyleBouton.secondaire => c.texte,
                  },
                ),
              ),
            ),
          ),
        ),
    ];
    return Material(
      type: MaterialType.transparency,
      child: Container(
        padding: EdgeInsets.fromLTRB(16, 16, 16, clavier ? 16 : mq.padding.bottom),
        decoration: BoxDecoration(color: c.surface, borderRadius: const BorderRadius.vertical(top: Radius.circular(20))),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          for (var i = 0; i < enfants.length; i++) ...[if (i > 0) const SizedBox(height: 12), enfants[i]],
        ]),
      ),
    );
  }
}

/// Parcours du menu d'un profil, affiché au-dessus du profil (voile 60 % sous la barre système).
class MenuProfil extends StatefulWidget {
  const MenuProfil({
    super.key,
    required this.pseudo,
    this.etape = EtapeMenu.compact,
    this.motif = 'Usurpation d’identité',
    this.precisions = '',
    this.lien = '',
    this.onBloquer,
    this.onDebloquer,
    this.onNePlusSuivre,
    this.onSignaler,
    this.onSourdine,
    this.onParametres,
    this.onBrouillons,
    this.onPartagerConversation,
    this.suivi = true,
    this.demande = false,
    this.onSuivre,
  });
  final String pseudo;
  /// Relation actuelle : « Ne plus suivre » seulement si l'on suit ce compte ;
  /// sinon « Suivre » (ou « Annuler la demande » pour un compte privé).
  final bool suivi, demande;
  final Future<void> Function()? onSuivre;
  final EtapeMenu etape;
  final String motif, precisions, lien;
  final Future<void> Function()? onBloquer, onDebloquer, onNePlusSuivre;
  final Future<void> Function(String motif, String precisions)? onSignaler;
  final Future<void> Function(String quoi, bool actif)? onSourdine;
  final VoidCallback? onParametres, onBrouillons, onPartagerConversation;

  static Future<void> ouvrir(BuildContext context, MenuProfil menu) => Navigator.of(context).push(PageRouteBuilder(
        opaque: false,
        barrierColor: Colors.transparent,
        pageBuilder: (_, __, ___) => menu,
        transitionsBuilder: (_, a, __, child) => FadeTransition(opacity: a, child: child),
      ));

  @override
  State<MenuProfil> createState() => _MenuProfilState();
}

class _MenuProfilState extends State<MenuProfil> {
  late EtapeMenu etape = widget.etape;
  late String motif = widget.motif;
  late final precisions = TextEditingController(text: widget.precisions);
  Future<void> Function()? _derniere;

  @override
  void dispose() {
    precisions.dispose();
    super.dispose();
  }

  void _aller(EtapeMenu e) => setState(() => etape = e);
  void _fermer() => Navigator.maybePop(context);

  Future<void> _executer(Future<void> Function()? action, {EtapeMenu succes = EtapeMenu.confirme}) async {
    _derniere = () => _executer(action, succes: succes);
    _aller(EtapeMenu.enCours);
    try {
      await action?.call();
      if (mounted) _aller(succes);
    } catch (_) {
      if (mounted) _aller(EtapeMenu.echec);
    }
  }

  Future<void> _signaler() async {
    _aller(EtapeMenu.envoiSignalement);
    try {
      await widget.onSignaler?.call(motif, precisions.text.trim());
      if (mounted) _aller(EtapeMenu.signalementRecu);
    } catch (_) {
      if (mounted) _aller(EtapeMenu.echecSignalement);
    }
  }

  Future<void> _copier() async {
    await Clipboard.setData(ClipboardData(text: widget.lien));
    _aller(EtapeMenu.lienCopie);
  }

  @override
  Widget build(BuildContext context) {
    final mq = MediaQuery.of(context);
    final clavier = mq.viewInsets.bottom > 0;
    final feuille = _feuille();
    return Stack(children: [
      Positioned.fill(
        top: mq.padding.top,
        child: GestureDetector(onTap: _fermer, child: ColoredBox(color: YannColors.mediaNoir.withValues(alpha: 0.6))),
      ),
      if (etape == EtapeMenu.compact)
        Positioned(left: 0, right: 0, top: mq.padding.top + 276, bottom: 0, child: _compact())
      else if (clavier)
        Positioned(left: 0, right: 0, top: mq.padding.top + 56, child: feuille)
      else
        Positioned(left: 0, right: 0, bottom: 0, child: feuille),
    ]);
  }

  /// 94.1 : panneau « Menu de relation » (comme le panneau d'informations du fil).
  Widget _compact() {
    final c = YannColors.of(context);
    Widget ligne(YannIconData i, String l, VoidCallback onTap, {bool danger = false}) => Semantics(
          button: true,
          label: l,
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onTap,
            child: SizedBox(
              height: 44,
              child: Row(children: [
                YannIcon(i, taille: 22, couleur: danger ? c.danger : c.texte),
                const SizedBox(width: 12),
                Expanded(child: Text(l, style: YannText.texte14.copyWith(height: 19.6 / 14, color: danger ? c.danger : c.texte))),
              ]),
            ),
          ),
        );
    return Material(
      type: MaterialType.transparency,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        decoration: BoxDecoration(color: c.surface),
        foregroundDecoration: BoxDecoration(border: Border.all(color: c.bordure)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          SizedBox(
            height: 24,
            child: Align(
              alignment: Alignment.topCenter,
              child: Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Container(width: 36, height: 4, decoration: BoxDecoration(color: c.texteSecondaire, borderRadius: BorderRadius.circular(2))),
              ),
            ),
          ),
          const SizedBox(height: 12),
          SizedBox(
            height: 44,
            child: Row(children: [
              Expanded(child: Semantics(header: true, child: Text('@${widget.pseudo}', style: YannText.titre17.copyWith(color: c.texte)))),
              Touche(libelle: 'Fermer', onTap: _fermer, child: YannIcon(YannIcons.fermer, taille: 24, couleur: c.texte)),
            ]),
          ),
          const SizedBox(height: 12),
          ligne(YannIcons.favori, 'Partager le profil', () => _aller(EtapeMenu.partage)),
          ligne(YannIcons.lien, 'Copier le lien', _copier),
          ligne(YannIcons.partagerSysteme, 'Sourdine publications', () => _executer(() async => widget.onSourdine?.call('posts', true), succes: EtapeMenu.sourdinePublications)),
          ligne(YannIcons.republier, 'Sourdine Moments', () => _executer(() async => widget.onSourdine?.call('moments', true), succes: EtapeMenu.sourdineMoments)),
          if (widget.suivi)
            ligne(YannIcons.oeilBarre, 'Ne plus suivre', () => _aller(EtapeMenu.confirmationNePlusSuivre))
          else if (widget.onSuivre != null)
            ligne(YannIcons.personneValidee, widget.demande ? 'Annuler la demande' : 'Suivre', () => _executer(widget.onSuivre)),
          ligne(YannIcons.aide, 'Bloquer', () => _aller(EtapeMenu.confirmationBlocage)),
          ligne(YannIcons.drapeau, 'Signaler', () => _aller(EtapeMenu.motifs), danger: true),
        ]),
      ),
    );
  }

  Widget _feuille() {
    final p = '@${widget.pseudo}';
    final annuler = BoutonMenu('Annuler', _fermer);
    switch (etape) {
      case EtapeMenu.compact:
        return const SizedBox.shrink();
      case EtapeMenu.moi:
        return FeuilleMenu(titre: p, lignes: [
          LigneMenu(YannIcons.partagerSysteme, 'Partager mon profil', () => _aller(EtapeMenu.partage)),
          LigneMenu(YannIcons.lien, 'Copier le lien', _copier),
          LigneMenu(YannIcons.lien, 'Brouillons', () {
            _fermer();
            widget.onBrouillons?.call();
          }),
          LigneMenu(YannIcons.reglages, 'Paramètres', () {
            _fermer();
            widget.onParametres?.call();
          }),
        ]);
      case EtapeMenu.prive:
        return FeuilleMenu(titre: p, lignes: [
          LigneMenu(YannIcons.partagerSysteme, 'Partager ce profil', () => _aller(EtapeMenu.partage)),
          LigneMenu(YannIcons.lien, 'Copier le lien du profil', _copier),
          LigneMenu(YannIcons.oeilBarre, 'Bloquer', () => _aller(EtapeMenu.confirmationBlocage), danger: true),
          LigneMenu(YannIcons.drapeau, 'Signaler', () => _aller(EtapeMenu.motifs), danger: true),
        ]);
      case EtapeMenu.confirmationBlocage:
        return FeuilleMenu(
          titre: 'Bloquer $p ?',
          texte: 'Cette personne ne pourra plus vous contacter directement ni interagir normalement avec votre profil.',
          boutons: [annuler, BoutonMenu('Bloquer', () => _executer(widget.onBloquer, succes: EtapeMenu.bloque), style: StyleBouton.danger)],
        );
      case EtapeMenu.bloque:
        return FeuilleMenu(titre: p, texte: 'Vous avez bloqué ce compte.', lignes: [
          LigneMenu(YannIcons.oeilBarre, 'Débloquer', () => _aller(EtapeMenu.confirmationDeblocage)),
          LigneMenu(YannIcons.partagerSysteme, 'Partager ce profil', () => _aller(EtapeMenu.partage)),
          LigneMenu(YannIcons.lien, 'Copier le lien', _copier),
        ]);
      case EtapeMenu.confirmationDeblocage:
        return FeuilleMenu(
          titre: 'Débloquer $p ?',
          texte: 'Cette personne pourra de nouveau interagir avec vous selon vos paramètres de confidentialité.',
          boutons: [annuler, BoutonMenu('Débloquer', () => _executer(widget.onDebloquer))],
        );
      case EtapeMenu.lienCopie:
        return FeuilleMenu(titre: 'Lien copié', texte: 'Le lien du profil a été copié.', boutons: [BoutonMenu('Fermer', _fermer, style: StyleBouton.principal)]);
      case EtapeMenu.partage:
        return FeuilleMenu(
          titre: 'Partager ce profil',
          texte: 'Choisissez une destination de partage.',
          lignes: [
            LigneMenu(YannIcons.lien, 'Conversation Yann', () {
              _fermer();
              widget.onPartagerConversation?.call();
            }),
            LigneMenu(YannIcons.lien, 'Autres applications', () => unawaited(SharePlus.instance.share(ShareParams(text: widget.lien)))),
            LigneMenu(YannIcons.lien, 'Copier le lien', _copier),
          ],
          boutons: [annuler],
        );
      case EtapeMenu.sourdinePublications:
        return FeuilleMenu(titre: p, texte: 'Les publications de ce membre sont en sourdine.', lignes: [
          LigneMenu(YannIcons.lien, 'Réactiver les publications', () => _executer(() async => widget.onSourdine?.call('posts', false))),
          LigneMenu(YannIcons.republier, 'Mettre les Moments en sourdine', () => _executer(() async => widget.onSourdine?.call('moments', true), succes: EtapeMenu.sourdineMoments)),
          if (widget.suivi) LigneMenu(YannIcons.oeilBarre, 'Ne plus suivre', () => _aller(EtapeMenu.confirmationNePlusSuivre)),
        ]);
      case EtapeMenu.sourdineMoments:
        return FeuilleMenu(titre: p, texte: 'Les Moments de ce membre sont en sourdine.', lignes: [
          LigneMenu(YannIcons.republier, 'Réactiver les Moments', () => _executer(() async => widget.onSourdine?.call('moments', false))),
          LigneMenu(YannIcons.lien, 'Mettre les publications en sourdine', () => _executer(() async => widget.onSourdine?.call('posts', true), succes: EtapeMenu.sourdinePublications)),
          if (widget.suivi) LigneMenu(YannIcons.oeilBarre, 'Ne plus suivre', () => _aller(EtapeMenu.confirmationNePlusSuivre)),
        ]);
      case EtapeMenu.enCours:
        return const FeuilleMenu(titre: 'Action en cours', texte: 'Veuillez patienter. L’action n’est pas encore confirmée.');
      case EtapeMenu.confirme:
        return FeuilleMenu(titre: 'Action effectuée', texte: 'Vos préférences ont été mises à jour.', boutons: [BoutonMenu('Fermer', _fermer, style: StyleBouton.principal)]);
      case EtapeMenu.echec:
        return FeuilleMenu(
          titre: 'L’action n’a pas abouti',
          texte: 'Vos préférences précédentes ont été conservées.',
          boutons: [BoutonMenu('Réessayer', () => _derniere?.call(), style: StyleBouton.principal), annuler],
        );
      case EtapeMenu.motifs:
        return FeuilleMenu(
          titre: 'Pourquoi signalez-vous ce compte ?',
          lignes: [
            for (final m in const ['Faux compte', 'Usurpation d’identité', 'Spam ou arnaque', 'Harcèlement', 'Contenu inapproprié', 'Autre'])
              LigneMenu(YannIcons.lien, m, () {
                motif = m;
                _aller(EtapeMenu.precisions);
              }),
          ],
          boutons: [annuler],
        );
      case EtapeMenu.precisions:
      case EtapeMenu.echecSignalement:
        final echec = etape == EtapeMenu.echecSignalement;
        final clavier = MediaQuery.viewInsetsOf(context).bottom > 0;
        return FeuilleMenu(
          titre: echec ? 'Le signalement n’a pas été envoyé' : 'Préciser le signalement',
          texte: echec ? 'Vos précisions ont été conservées.' : 'Motif : $motif',
          champ: _ChampPrecisions(precisions),
          note: 'Ne partagez pas de mot de passe ni de données privées.',
          boutons: [
            BoutonMenu(echec ? 'Réessayer' : 'Envoyer le signalement', _signaler, style: StyleBouton.principal),
            if (!clavier) echec ? BoutonMenu('Continuer à modifier', () => _aller(EtapeMenu.precisions)) : annuler,
          ],
        );
      case EtapeMenu.envoiSignalement:
        return const FeuilleMenu(titre: 'Envoi du signalement', texte: 'Veuillez patienter. Votre signalement n’est pas encore confirmé.');
      case EtapeMenu.signalementRecu:
        return FeuilleMenu(titre: 'Votre signalement a été reçu', texte: 'Merci. Yann examinera les informations transmises.', boutons: [BoutonMenu('Terminer', _fermer, style: StyleBouton.principal)]);
      case EtapeMenu.confirmationNePlusSuivre:
        return FeuilleMenu(
          titre: 'Ne plus suivre $p ?',
          texte: 'Si vous suivez de nouveau ce compte privé, une nouvelle demande pourra être nécessaire.',
          boutons: [annuler, BoutonMenu('Ne plus suivre', () => _executer(widget.onNePlusSuivre, succes: EtapeMenu.nePlusSuivreConfirme))],
        );
      case EtapeMenu.nePlusSuivreConfirme:
        return FeuilleMenu(titre: 'Vous ne suivez plus ce compte', texte: 'Votre relation de suivi a été mise à jour.', boutons: [BoutonMenu('Voir le profil', _fermer, style: StyleBouton.principal)]);
    }
  }
}

class _ChampPrecisions extends StatelessWidget {
  const _ChampPrecisions(this.controleur);
  final TextEditingController controleur;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      height: 44,
      padding: const EdgeInsets.symmetric(horizontal: 12),
      alignment: Alignment.centerLeft,
      decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: BorderRadius.circular(8)),
      child: Semantics(
        label: 'Précisions facultatives',
        textField: true,
        child: TextField(
          controller: controleur,
          maxLines: 1,
          style: YannText.texte14.copyWith(color: c.texte),
          cursorColor: c.texte,
          decoration: InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none, disabledBorder: InputBorder.none, hintText: 'Précisions facultatives', hintStyle: YannText.texte14.copyWith(color: c.texte)).copyWith(isDense: true, filled: false),
        ),
      ),
    );
  }
}
