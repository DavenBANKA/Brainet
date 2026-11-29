// Page Figma « 05 — Messages, groupes & communautés » : hub (section 37) et
// liste des conversations (section 38).
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';

/// Rouge des actions destructrices de la page 05 (sombre #FF6B6B, clair #B42318).
Color rougeMessages(BuildContext context) =>
    Theme.of(context).brightness == Brightness.dark ? BrainetColors.rougeSombre : BrainetColors.dangerPlein;

// ——————————————————————————— Briques communes ———————————————————————————

/// Pastille de compteur non lu (fond inversé, chiffre 11/600).
class PastilleNonLus extends StatelessWidget {
  const PastilleNonLus(this.nombre, {super.key, this.taille = 20});
  final int nombre;
  final double taille;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      constraints: BoxConstraints(minWidth: taille),
      height: taille,
      padding: const EdgeInsets.symmetric(horizontal: 6),
      decoration: BoxDecoration(color: c.actionFond, borderRadius: BorderRadius.circular(taille / 2)),
      alignment: Alignment.center,
      child: Text('$nombre', style: BrainetText.semi11Auto.copyWith(color: c.actionTexte)),
    );
  }
}

/// Champ de recherche 358 × 52 (surface, bord, rayon 12, texte 15).
class ChampMessages extends StatelessWidget {
  const ChampMessages({super.key, required this.texte, this.saisi = false, this.actif = false, this.onTap, this.lignes = 1, this.erreur = false, this.accessoire, this.controleur, this.onChanged, this.onSubmitted});
  final String texte;

  /// Saisie réelle : [texte] devient l'indication du champ.
  final TextEditingController? controleur;
  final ValueChanged<String>? onChanged, onSubmitted;
  final bool saisi, actif, erreur;

  /// Icône 20 à droite dans une zone de 44 (liste déroulante).
  final BrainetIconData? accessoire;
  final int lignes;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      textField: true,
      label: texte,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: controleur == null || lignes == 1 ? 52 : null,
          constraints: controleur == null || lignes == 1 ? null : const BoxConstraints(minHeight: 52),
          padding: EdgeInsets.only(left: 16, right: accessoire != null ? 4 : 16, top: controleur == null || lignes == 1 ? 0 : 14, bottom: controleur == null || lignes == 1 ? 0 : 14),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: erreur ? BrainetColors.dangerPlein : (actif ? c.texte : c.bordure), width: actif ? 2 : 1),
          ),
          alignment: Alignment.centerLeft,
          child: Row(children: [
            Expanded(
              child: controleur == null
                  ? Text(texte, maxLines: lignes, overflow: TextOverflow.ellipsis, style: BrainetText.regular15.copyWith(color: saisi ? c.texte : c.texteSecondaire))
                  : Material(
                      type: MaterialType.transparency,
                      child: TextField(
                        controller: controleur,
                        onChanged: onChanged,
                        onSubmitted: onSubmitted,
                        minLines: lignes > 1 ? 3 : 1,
                        maxLines: lignes,
                        textCapitalization: TextCapitalization.sentences,
                        style: BrainetText.regular15.copyWith(color: c.texte),
                        cursorColor: c.texte,
                        decoration: InputDecoration.collapsed(hintText: texte, hintStyle: BrainetText.regular15.copyWith(color: c.texteSecondaire)),
                      ),
                    ),
            ),
            if (accessoire != null) SizedBox(width: 44, height: 44, child: Center(child: BrainetIcon(accessoire!, taille: 20, couleur: c.texteSecondaire))),
          ]),
        ),
      ),
    );
  }
}

/// Titre de section 42 (15/600) avec information à droite (13, secondaire).
class TitreSectionMessages extends StatelessWidget {
  const TitreSectionMessages(this.titre, {super.key, this.info});
  final String titre;
  final String? info;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      height: 42,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      alignment: Alignment.topLeft,
      child: Row(children: [
        Expanded(child: Semantics(header: true, child: Text(titre, style: BrainetText.semi15.copyWith(color: c.texte)))),
        if (info != null) Padding(padding: const EdgeInsets.only(top: 1), child: Text(info!, style: BrainetText.regular13.copyWith(color: c.texteSecondaire))),
      ]),
    );
  }
}

/// État centré : symbole 56, titre 18/24, description 13, action 52 (fond, bord).
class EtatMessages extends StatelessWidget {
  const EtatMessages({super.key, required this.icone, required this.titre, required this.texte, this.action, this.onAction});
  final BrainetIconData icone;
  final String titre, texte;
  final String? action;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 32, 24, 32),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Center(
          child: Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle),
            alignment: Alignment.center,
            child: BrainetIcon(icone, taille: 24, couleur: c.texte),
          ),
        ),
        const SizedBox(height: 16),
        Semantics(header: true, child: Text(titre, textAlign: TextAlign.center, style: BrainetText.titre18Panneau.copyWith(height: 24 / 18, color: c.texte))),
        const SizedBox(height: 16),
        Text(texte, textAlign: TextAlign.center, style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
        if (action != null) ...[
          const SizedBox(height: 16),
          Semantics(
            button: true,
            child: GestureDetector(
              onTap: onAction,
              child: Container(
                height: 52,
                decoration: BoxDecoration(color: c.fond, borderRadius: BorderRadius.circular(12)),
                foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
                alignment: Alignment.center,
                child: Text(action!, style: BrainetText.semi15.copyWith(color: c.texte)),
              ),
            ),
          ),
        ],
      ]),
    );
  }
}

/// Bouton carré 44 avec icône 22.
class BoutonIcone extends StatelessWidget {
  const BoutonIcone(this.icone, {super.key, required this.libelle, this.onTap});
  final BrainetIconData icone;
  final String libelle;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) =>
      Touche(libelle: libelle, onTap: onTap, child: BrainetIcon(icone, taille: 22, couleur: BrainetColors.of(context).texte));
}

/// Symbole d'état vide : carré 64 arrondi 20 (surface), icône 28.
class SymboleVide extends StatelessWidget {
  const SymboleVide(this.icone, {super.key});
  final BrainetIconData icone;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      width: 64,
      height: 64,
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(20)),
      alignment: Alignment.center,
      child: BrainetIcon(icone, taille: 28, couleur: c.texte),
    );
  }
}

/// État vide « compact » : symbole 64, titre 20, description 14/21.
class VideCompact extends StatelessWidget {
  const VideCompact({super.key, required this.icone, required this.titre, required this.texte, this.action});
  final BrainetIconData icone;
  final String titre, texte;

  /// Bouton sous la description (souvent un BoutonInverse).
  final Widget? action;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 64, 12, 64),
      child: Column(children: [
        SymboleVide(icone),
        const SizedBox(height: 16),
        Semantics(header: true, child: Text(titre, textAlign: TextAlign.center, style: BrainetText.titre20Vide.copyWith(color: c.texte))),
        const SizedBox(height: 16),
        Text(texte, textAlign: TextAlign.center, style: BrainetText.texte14Vide.copyWith(color: c.texteSecondaire)),
        if (action != null) ...[const SizedBox(height: 16), SizedBox(width: double.infinity, child: action!)],
      ]),
    );
  }
}

// ——————————————————————————— Hub (section 37) ———————————————————————————

enum EtatHub { activite, vide, chargement, erreur }

class EspaceHub {
  const EspaceHub({required this.icone, required this.titre, required this.description, this.derniere, this.nonLus = 0});
  final BrainetIconData icone;
  final String titre, description;
  final String? derniere;
  final int nonLus;
}

class ActiviteHub {
  const ActiviteHub({required this.icone, required this.type, required this.titre, required this.message, required this.heure});
  final BrainetIconData icone;
  final String type, titre, message, heure;
}

class HubMessages extends StatelessWidget {
  const HubMessages({super.key, this.etat = EtatHub.activite, this.espaces = const [], this.activites = const [], this.onNouveau, this.onEspace, this.onReessayer, this.onRecherche, this.onActivite});
  final VoidCallback? onRecherche;
  final ValueChanged<int>? onActivite;
  final EtatHub etat;
  final List<EspaceHub> espaces;
  final List<ActiviteHub> activites;
  final VoidCallback? onNouveau, onReessayer;
  final ValueChanged<int>? onEspace;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final haut = MediaQuery.paddingOf(context).top;
    return ColoredBox(
      color: c.fond,
      child: ListView(padding: EdgeInsets.only(top: haut), physics: const ClampingScrollPhysics(), children: [
        SizedBox(
          height: 56,
          child: Padding(
            padding: const EdgeInsets.only(left: 16, right: 16),
            child: Row(children: [
              Expanded(child: Semantics(header: true, child: Text('Messages', style: BrainetText.titre24.copyWith(color: c.texte)))),
              BoutonIcone(BrainetIcons.crayon, libelle: 'Nouveau message', onTap: onNouveau),
            ]),
          ),
        ),
        Padding(padding: const EdgeInsets.fromLTRB(16, 8, 16, 12), child: ChampMessages(texte: 'Rechercher dans les messages', onTap: onRecherche)),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
          child: Column(children: [
            for (var i = 0; i < espaces.length; i++) ...[
              if (i > 0) const SizedBox(height: 8),
              _EntreeHub(espaces[i], avecDerniere: etat == EtatHub.activite, onTap: () => onEspace?.call(i)),
            ],
          ]),
        ),
        ...switch (etat) {
          EtatHub.activite => [
              const TitreSectionMessages('Activité récente', info: 'Aujourd’hui'),
              for (final (i, a) in activites.indexed) GestureDetector(behavior: HitTestBehavior.opaque, onTap: onActivite == null ? null : () => onActivite!(i), child: _LigneActivite(a)),
            ],
          EtatHub.vide => [
              EtatMessages(
                icone: BrainetIcons.bulle,
                titre: 'Tout commence par un message',
                texte: 'Retrouvez ici vos échanges et l’activité de vos espaces de discussion.',
                action: 'Nouvelle conversation',
                onAction: onNouveau,
              ),
            ],
          EtatHub.chargement => [
              const TitreSectionMessages('Activité récente'),
              const _ChargementActivite(),
            ],
          EtatHub.erreur => [
              EtatMessages(
                icone: BrainetIcons.wifiCoupe,
                titre: 'L’activité n’a pas pu être chargée',
                texte: 'Vérifiez votre connexion, puis réessayez.',
                action: 'Réessayer',
                onAction: onReessayer,
              ),
            ],
        },
      ]),
    );
  }
}

class _EntreeHub extends StatelessWidget {
  const _EntreeHub(this.e, {required this.avecDerniere, this.onTap});
  final EspaceHub e;
  final bool avecDerniere;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      label: e.titre,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
          child: Row(children: [
            SizedBox(width: 28, height: 32, child: Center(child: BrainetIcon(e.icone, taille: 22, epaisseur: 1.7, couleur: c.texte))),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                SizedBox(
                  height: e.nonLus > 0 ? 20 : 18,
                  child: Row(children: [
                    Expanded(child: Text(e.titre, maxLines: 1, style: BrainetText.semi15.copyWith(color: c.texte))),
                    if (e.nonLus > 0) ...[const SizedBox(width: 8), PastilleNonLus(e.nonLus)],
                  ]),
                ),
                const SizedBox(height: 4),
                Text(e.description, style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
                if (avecDerniere && e.derniere != null) ...[
                  const SizedBox(height: 4),
                  Text(e.derniere!, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.regular11h16.copyWith(color: c.texte)),
                ],
              ]),
            ),
            const SizedBox(width: 12),
            BrainetIcon(BrainetIcons.chevronDroite, taille: 20, couleur: c.texteSecondaire),
          ]),
        ),
      ),
    );
  }
}

class _LigneActivite extends StatelessWidget {
  const _LigneActivite(this.a);
  final ActiviteHub a;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return SizedBox(
      height: 80,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Row(children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle),
            alignment: Alignment.center,
            child: BrainetIcon(a.icone, taille: 20, couleur: c.texte),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(a.type, style: BrainetText.regular11.copyWith(color: c.texteSecondaire)),
              const SizedBox(height: 4),
              Text(a.titre, maxLines: 1, style: BrainetText.semi15.copyWith(color: c.texte)),
              const SizedBox(height: 4),
              Text(a.message, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
            ]),
          ),
          const SizedBox(width: 12),
          Text(a.heure, style: BrainetText.regular11.copyWith(color: c.texteSecondaire)),
        ]),
      ),
    );
  }
}

class _ChargementActivite extends StatelessWidget {
  const _ChargementActivite();
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget barre(double l, Color coul) => Container(width: l, height: 12, decoration: BoxDecoration(color: coul, borderRadius: BorderRadius.circular(4)));
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (var i = 0; i < 3; i++) ...[
          SizedBox(
            height: 40,
            child: Row(children: [
              Container(width: 40, height: 40, decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle)),
              const SizedBox(width: 12),
              Expanded(
                child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                  barre(132, c.surfaceTertiaire),
                  const SizedBox(height: 8),
                  barre(double.infinity, c.surface),
                ]),
              ),
            ]),
          ),
          const SizedBox(height: 24),
        ],
        Text('Chargement de votre activité…', textAlign: TextAlign.center, style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
      ]),
    );
  }
}

// ——————————————————————————— Conversations (section 38) ———————————————————————————

enum EtatConversations { liste, vide, erreur, aucunResultat, chargement }

/// Deux maquettes coexistent dans le Figma : l'en-tête « hub » (56, titre 22,
/// lignes 60) et l'en-tête « compact » (64, titre 16, lignes 80 encadrées).
enum StyleConversations { hub, compact }

class ConversationVue {
  const ConversationVue({
    required this.id,
    required this.nom,
    required this.apercu,
    required this.heure,
    this.pseudo,
    this.initiales = '',
    this.avatar,
    this.nonLus = 0,
    this.statut,
    this.sourdine = false,
    this.lu = false,
  });
  final String id, nom, apercu, heure;
  final String? pseudo, statut;
  final String initiales;
  final ImageProvider? avatar;
  final int nonLus;
  final bool sourdine, lu;
}

class ConversationsScreen extends StatelessWidget {
  const ConversationsScreen({
    super.key,
    this.style = StyleConversations.hub,
    this.etat = EtatConversations.liste,
    this.conversations = const [],
    this.recherche,
    this.rechercheActive = false,
    this.clavier,
    this.actionsPour,
    this.onRetour,
    this.onNouveau,
    this.onOuvrir,
    this.onReessayer,
    this.onAction,
    this.controleur,
    this.onChanged,
  });
  final TextEditingController? controleur;
  final ValueChanged<String>? onChanged;
  final StyleConversations style;
  final EtatConversations etat;
  final List<ConversationVue> conversations;
  final String? recherche;
  final bool rechercheActive;

  /// Image du clavier système (captures) affichée au-dessus de la barre.
  final Widget? clavier;

  /// Conversation dont le panneau d'actions rapides est ouvert.
  final ConversationVue? actionsPour;
  final VoidCallback? onRetour, onNouveau, onReessayer;
  final ValueChanged<ConversationVue>? onOuvrir;
  final void Function(ConversationVue, String)? onAction;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final haut = MediaQuery.paddingOf(context).top;
    final compact = style == StyleConversations.compact;
    final nonLus = conversations.fold<int>(0, (s, e) => s + (e.nonLus > 0 ? 1 : 0));
    final champ = ChampMessages(texte: recherche ?? 'Rechercher une conversation', saisi: rechercheActive, actif: rechercheActive, controleur: controleur, onChanged: onChanged);

    final enTete = compact
        ? SizedBox(
            height: 64,
            child: Row(children: [
              Padding(padding: const EdgeInsets.fromLTRB(16, 4, 0, 0), child: BoutonIcone(BrainetIcons.retour, libelle: 'Retour', onTap: onRetour)),
              const SizedBox(width: 4),
              Expanded(child: Semantics(header: true, child: Text('Conversations', style: BrainetText.titre16.copyWith(color: c.texte)))),
              const SizedBox(width: 4),
              Padding(padding: const EdgeInsets.only(top: 0, right: 8), child: BoutonIcone(BrainetIcons.crayon, libelle: 'Nouveau message', onTap: onNouveau)),
            ]),
          )
        : SizedBox(
            height: 56,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(children: [
                BoutonIcone(BrainetIcons.retour, libelle: 'Retour aux messages', onTap: onRetour),
                const SizedBox(width: 8),
                Expanded(child: Semantics(header: true, child: Text('Conversations', style: BrainetText.titre22.copyWith(color: c.texte)))),
                const SizedBox(width: 8),
                BoutonIcone(BrainetIcons.crayon, libelle: 'Nouveau message', onTap: onNouveau),
              ]),
            ),
          );

    final List<Widget> contenu;
    if (compact) {
      contenu = [
        Padding(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), child: champ),
        ...switch (etat) {
          EtatConversations.chargement => [const ChargementPersonnes()],
          EtatConversations.aucunResultat => [
              const Padding(
                padding: EdgeInsets.symmetric(horizontal: 16),
                child: VideCompact(icone: BrainetIcons.recherche, titre: 'Aucun résultat', texte: 'Essayez un autre nom ou pseudo.'),
              ),
            ],
          _ => [
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Column(children: [for (final v in conversations) _LigneCompacte(v, onTap: () => onOuvrir?.call(v))]),
              ),
            ],
        },
      ];
    } else {
      contenu = [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
          child: rechercheActive
              ? Row(children: [
                  Expanded(child: champ),
                  const SizedBox(width: 12),
                  Semantics(button: true, child: Text('Annuler', style: BrainetText.regular13.copyWith(color: c.texte))),
                  const SizedBox(width: 12),
                ])
              : champ,
        ),
        ...switch (etat) {
          EtatConversations.vide => [
              const SizedBox(height: 163),
              EtatMessages(
                icone: BrainetIcons.bulle,
                titre: 'Aucune conversation',
                texte: 'Commencez une nouvelle conversation.',
                action: 'Nouvelle conversation',
                onAction: onNouveau,
              ),
            ],
          EtatConversations.erreur => [
              const SizedBox(height: 143),
              EtatMessages(
                icone: BrainetIcons.wifiCoupe,
                titre: 'Impossible de charger les conversations',
                texte: 'Vérifiez votre connexion, puis réessayez. Vos conversations restent enregistrées.',
                action: 'Réessayer',
                onAction: onReessayer,
              ),
            ],
          _ => [
              rechercheActive
                  ? TitreSectionMessages('Résultats', info: '${conversations.length} conversations')
                  : TitreSectionMessages('Vos conversations', info: nonLus > 0 ? '$nonLus non lus' : null),
              for (final v in conversations) _LigneHub(v, onTap: () => onOuvrir?.call(v)),
              if (rechercheActive)
                Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text('Recherchez un nom ou un pseudo.', textAlign: TextAlign.center, style: BrainetText.regular13.copyWith(height: 20 / 13, color: c.texteSecondaire)),
                ),
            ],
        },
      ];
    }

    return ColoredBox(
      color: c.fond,
      child: Stack(children: [
        Column(children: [
          SizedBox(height: haut),
          enTete,
          Expanded(child: ListView(padding: EdgeInsets.zero, physics: const ClampingScrollPhysics(), children: contenu)),
        ]),
        if (clavier != null) Positioned(left: 0, right: 0, bottom: 0, child: clavier!),
        if (actionsPour != null) ...[
          Positioned(top: haut + 64, left: 0, right: 0, bottom: 0, child: const ColoredBox(color: BrainetColors.voile)),
          Positioned(left: 0, right: 0, bottom: 0, child: _PanneauActions(actionsPour!, onAction: onAction)),
        ],
      ]),
    );
  }
}

/// Ligne « hub » (60) : avatar 40, nom 14/20, pseudo · dernier message, heure 11.
class _LigneHub extends StatelessWidget {
  const _LigneHub(this.v, {this.onTap});
  final ConversationVue v;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final fort = v.nonLus > 0;
    return Semantics(
      button: true,
      label: v.nom,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: 60,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
          child: Row(children: [
            AvatarBrainet(taille: 40, image: v.avatar, initiales: v.initiales),
            const SizedBox(width: 12),
            Expanded(
              child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(v.nom, maxLines: 1, style: BrainetText.nom14Serre.copyWith(height: 20 / 14, fontWeight: fort ? FontWeight.w600 : FontWeight.w500, color: c.texte)),
                const SizedBox(height: 2),
                Text.rich(
                  TextSpan(children: [
                    if (v.pseudo != null) TextSpan(text: '${v.pseudo} · ', style: BrainetText.regular13.copyWith(fontSize: 12, color: c.texteSecondaire)),
                    TextSpan(text: v.apercu, style: BrainetText.regular13.copyWith(color: fort ? c.texte : c.texteSecondaire)),
                  ]),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ]),
            ),
            const SizedBox(width: 8),
            Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
              Text(v.heure, style: BrainetText.regular11.copyWith(color: fort ? c.texte : c.texteSecondaire)),
              const SizedBox(height: 8),
              SizedBox(
                height: 20,
                child: fort
                    ? PastilleNonLus(v.nonLus)
                    : v.sourdine
                        ? BrainetIcon(BrainetIcons.clocheBarree, taille: 16, couleur: c.texteSecondaire)
                        : v.lu
                            ? BrainetIcon(BrainetIcons.doubleCoche, taille: 16, couleur: c.texteSecondaire)
                            : null,
              ),
            ]),
          ]),
        ),
      ),
    );
  }
}

/// Ligne « compacte » (80) : avatar 44, nom, aperçu 12, statut 10, heure 10.
class _LigneCompacte extends StatelessWidget {
  const _LigneCompacte(this.v, {this.onTap});
  final ConversationVue v;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      label: v.nom,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          height: 80,
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
          child: Row(children: [
            AvatarBrainet(taille: 44, image: v.avatar, initiales: v.initiales),
            const SizedBox(width: 12),
            Expanded(
              child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(v.nom, maxLines: 1, style: BrainetText.nomConversation.copyWith(color: c.texte)),
                const SizedBox(height: 4),
                Text(v.apercu, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.apercu12.copyWith(color: c.texteSecondaire)),
                if (v.statut != null) ...[
                  const SizedBox(height: 4),
                  Text(v.statut!, style: BrainetText.statut10.copyWith(color: c.texteSecondaire)),
                ],
              ]),
            ),
            const SizedBox(width: 12),
            SizedBox(
              width: 40,
              child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
                Text(v.heure, style: BrainetText.regular10.copyWith(color: c.texteSecondaire)),
                if (v.nonLus > 0) ...[
                  const SizedBox(height: 8),
                  PastilleNonLus(v.nonLus, taille: 22),
                ] else if (v.sourdine) ...[
                  const SizedBox(height: 8),
                  BrainetIcon(BrainetIcons.clocheBarree, taille: 16, couleur: c.texteSecondaire),
                ],
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

class ChargementPersonnes extends StatelessWidget {
  const ChargementPersonnes({super.key, this.marge = 16});
  final double marge;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget barre(double l, double h, Color coul) => Container(width: l, height: h, decoration: BoxDecoration(color: coul, borderRadius: BorderRadius.circular(4)));
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: marge),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Chargement…', style: BrainetText.regular13h189.copyWith(color: c.texteSecondaire)),
        for (var i = 0; i < 5; i++) ...[
          const SizedBox(height: 16),
          SizedBox(
            height: 72,
            child: Row(children: [
              Container(width: 40, height: 40, decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle)),
              const SizedBox(width: 12),
              Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                barre(140, 12, c.bordure),
                const SizedBox(height: 8),
                barre(240, 10, c.surface),
              ]),
            ]),
          ),
        ],
      ]),
    );
  }
}

class _PanneauActions extends StatelessWidget {
  const _PanneauActions(this.v, {this.onAction});
  final ConversationVue v;
  final void Function(ConversationVue, String)? onAction;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final rouge = rougeMessages(context);
    Widget ligne(String libelle, BrainetIconData icone, {bool danger = false}) => Semantics(
          button: true,
          child: GestureDetector(
            onTap: () => onAction?.call(v, libelle),
            child: Container(
              height: 56,
              margin: const EdgeInsets.only(top: 8),
              decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
              child: Row(children: [
                Expanded(child: Text(libelle, style: BrainetText.action14.copyWith(color: danger ? rouge : c.texte))),
                const SizedBox(width: 12),
                BrainetIcon(icone, taille: 20, couleur: danger ? rouge : c.texte),
              ]),
            ),
          ),
        );
    return Container(
      height: 266,
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
      decoration: BoxDecoration(color: c.surfaceTertiaire, borderRadius: const BorderRadius.vertical(top: Radius.circular(20))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Semantics(header: true, child: Text(v.nom, style: BrainetText.titre18Panneau.copyWith(color: c.texte))),
        ligne('Marquer comme lu', BrainetIcons.doubleCoche),
        ligne('Mettre en sourdine', BrainetIcons.clocheBarree),
        ligne('Supprimer', BrainetIcons.poubelle, danger: true),
      ]),
    );
  }
}
