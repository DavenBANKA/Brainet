// 07A — section 63 : « Nouvelle publication », étape 3 · Légende et options
// (légende, clavier, mentions, préparation, limite, brouillon, paramètres
// avancés, confirmation des droits avant publication).
import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import '../../ui/widgets.dart' show showError;
import 'creation_screen.dart';
import '../profil/personnes.dart' show PersonneVue;
import 'galerie.dart' show NoticeCreation;
import 'assistance.dart';
import 'collaborateurs.dart';
import 'hashtags.dart';
import 'lieux.dart';
import 'mentions.dart';
import 'publier.dart';

enum EtatLegende { normal, preparation, limite, brouillon }

enum ConfirmationLegende { aucune, verifiee, personnesAVerifier }

class LegendeScreen extends StatefulWidget {
  const LegendeScreen({
    super.key,
    this.media,
    this.ordre = '1/3',
    this.legende = '',
    this.mention,
    this.etat = EtatLegende.normal,
    this.commentairesDesactives = false,
    this.avances = false,
    this.texteAlternatif = '',
    this.confirmation = ConfirmationLegende.aucune,
    this.clavier,
    this.avatar,
    this.nom,
    this.pseudo,
    this.maximum = 2200,
    this.caracteres,
    this.onPublier,
  });
  /// Compteur affiché (captures) ; sinon longueur de la légende.
  final int? caracteres;
  final ImageProvider? media;
  final String ordre, legende, texteAlternatif;
  /// Personne mentionnée (précision de la ligne « Mentionner une personne »).
  final String? mention;
  final EtatLegende etat;
  final bool commentairesDesactives, avances;
  final ConfirmationLegende confirmation;
  /// Clavier statique (captures) : champ actif, rangée d'aide, clavier en bas.
  final Widget? clavier;
  final ImageProvider? avatar;
  final String? nom, pseudo;
  final int maximum;
  final Future<void> Function(String legende, String? lieu, List<PersonneVue> collaborateurs)? onPublier;
  @override
  State<LegendeScreen> createState() => _LegendeScreenState();
}

class _LegendeScreenState extends State<LegendeScreen> {
  late final TextEditingController legende = TextEditingController(text: widget.legende);
  late final TextEditingController alternatif = TextEditingController(text: widget.texteAlternatif);
  final focus = FocusNode();
  late bool avances = widget.avances;
  late bool commentaires = !widget.commentairesDesactives;
  bool masquerJaime = false, sensible = false;
  late ConfirmationLegende confirmation = widget.confirmation;
  late bool droits = widget.confirmation != ConfirmationLegende.aucune;
  late bool personnes = widget.confirmation == ConfirmationLegende.verifiee;

  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    legende.dispose();
    alternatif.dispose();
    focus.dispose();
    super.dispose();
  }

  Future<void> _envoyer() async {
    setState(() => confirmation = ConfirmationLegende.aucune);
    try {
      await widget.onPublier?.call(legende.text, lieu?.nom, collaborateurs);
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  String? mention;

  Future<void> _mentionner() async {
    final choisis = await Navigator.of(context).push<List<PersonneVue>>(MaterialPageRoute(builder: (_) => const Scaffold(body: MentionsScreen())));
    if (!mounted || choisis == null || choisis.isEmpty) return;
    final ajout = choisis.map((p) => '@${p.pseudo}').join(' ');
    setState(() {
      legende.text = legende.text.trim().isEmpty ? ajout : '${legende.text.trim()} $ajout';
      mention = ajout;
    });
  }

  Future<void> _hashtags() async {
    final choisis = await Navigator.of(context).push<List<String>>(MaterialPageRoute(builder: (_) => const Scaffold(body: HashtagsScreen(selection: [], coches: []))));
    if (!mounted || choisis == null || choisis.isEmpty) return;
    final ajout = choisis.map((h) => '#$h').join(' ');
    setState(() => legende.text = legende.text.trim().isEmpty ? ajout : '${legende.text.trim()} $ajout');
  }

  LieuVue? lieu;

  Future<void> _lieu() async {
    final l = await Navigator.of(context).push<LieuVue>(MaterialPageRoute(builder: (_) => const Scaffold(body: LieuxScreen())));
    if (mounted) setState(() => lieu = l);
  }

  List<PersonneVue> collaborateurs = const [];

  Future<void> _collaborateurs() async {
    final l = await Navigator.of(context).push<List<PersonneVue>>(MaterialPageRoute(builder: (_) => Scaffold(body: CollaborateursScreen(selection: [for (final p in collaborateurs) p.id], recents: collaborateurs))));
    if (mounted && l != null) setState(() => collaborateurs = l);
  }

  Future<void> _assistance() async {
    final t = await Navigator.of(context).push<String>(MaterialPageRoute(builder: (_) => Scaffold(body: AssistanceScreen(texte: legende.text))));
    if (mounted && t != null && t.trim().isNotEmpty) setState(() => legende.text = t);
  }

  bool get _clavier => widget.clavier != null || focus.hasFocus;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final s = SessionScope.of(context);
    final nom = widget.nom ?? s.name;
    final pseudo = widget.pseudo ?? s.username;
    final meta = BrainetText.meta12.copyWith(color: c.texteSecondaire);
    final limite = widget.etat == EtatLegende.limite || legende.text.length > widget.maximum;
    final publier = widget.etat != EtatLegende.preparation && !limite;
    final options = <Widget>[
      LigneOption(icone: BrainetIcons.arobase, libelle: 'Mentionner une personne', precision: mention ?? widget.mention, onTap: _mentionner),
      LigneOption(icone: BrainetIcons.diese, libelle: 'Ajouter des hashtags', onTap: _hashtags),
      LigneOption(icone: BrainetIcons.repere, libelle: 'Ajouter une localisation', precision: lieu?.nom, onTap: _lieu),
      LigneOption(icone: BrainetIcons.personnes, libelle: 'Inviter des collaborateurs', precision: collaborateurs.isEmpty ? null : collaborateurs.map((p) => '@${p.pseudo}').join(' '), onTap: _collaborateurs),
      LigneOption(icone: BrainetIcons.etincelles, libelle: 'Assistance IA', onTap: _assistance),
      LigneOption(
        icone: BrainetIcons.reglagesHorizontaux,
        libelle: commentaires ? 'Paramètres avancés' : 'Commentaires désactivés',
        onTap: () => setState(() => avances = true),
      ),
    ];
    Widget interrupteur(bool v) => BrainetIcon(v ? BrainetIcons.interrupteurActif : BrainetIcons.interrupteur, taille: 20, couleur: c.texte);
    final reglages = <Widget>[
      LigneOption(icone: BrainetIcons.bulle, libelle: 'Autoriser les commentaires', fin: interrupteur(commentaires), onTap: () => setState(() => commentaires = !commentaires)),
      LigneOption(icone: BrainetIcons.coeur, libelle: 'Masquer le nombre de J’aime', fin: interrupteur(masquerJaime), onTap: () => setState(() => masquerJaime = !masquerJaime)),
      _Champ(libelle: 'Texte alternatif', controller: alternatif, hauteur: 108),
      LigneOption(icone: BrainetIcons.oeilBarre, libelle: 'Avertissement de contenu sensible', fin: interrupteur(sensible), onTap: () => setState(() => sensible = !sensible)),
    ];
    final corps = <Widget>[
      // Identité : cadre de 64, contenu de 42 centré (déborde de 1 px, Figma).
      Container(
        height: 64,
        padding: const EdgeInsets.only(left: 16),
        child: Row(children: [
          AvatarBrainet(taille: 40, image: widget.avatar, initiales: initialesDe(nom), styleInitiales: BrainetText.medium13),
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
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(
          width: 80,
          height: 96,
          child: Stack(fit: StackFit.expand, children: [
            if (widget.media != null) Image(image: widget.media!, fit: BoxFit.cover) else ColoredBox(color: c.surface),
            Positioned(
              top: 8,
              right: 8,
              child: Container(
                width: 32,
                height: 32,
                alignment: Alignment.center,
                decoration: const BoxDecoration(color: BrainetColors.mediaNoir, shape: BoxShape.circle),
                child: Text(widget.ordre, style: BrainetText.semi13.copyWith(color: BrainetColors.mediaBlanc)),
              ),
            ),
          ]),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            _Champ(
              libelle: 'Légende',
              controller: legende,
              focus: focus,
              actif: _clavier,
              indication: 'Écrivez une légende…',
              hauteur: _clavier ? 116 : 112,
              curseur: widget.clavier == null,
              onChanged: (_) => setState(() {}),
            ),
            const SizedBox(height: 4),
            Text(
              limite ? 'Limite atteinte · Raccourcissez votre texte' : '${widget.caracteres ?? legende.text.length} caractères',
              style: BrainetText.regular11h16.copyWith(color: c.texteSecondaire),
            ),
          ]),
        ),
      ]),
      if (_clavier)
        Text('@ Mentionner · # Hashtag · Vos modifications sont conservées', style: BrainetText.regular12.copyWith(height: 1.45, color: c.texteSecondaire))
      else ...[
        if (widget.etat == EtatLegende.preparation) const NoticeCreation('Préparation de votre publication…', 'Le texte et les médias restent conservés.'),
        if (widget.etat == EtatLegende.brouillon) const NoticeCreation('Brouillon enregistré', 'Dernière sauvegarde il y a quelques secondes'),
        ...(avances ? reglages : options),
      ],
    ];
    final page = Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      EnTeteCreation('Nouvelle publication', retour: true, action: 'Publier', actionActive: publier, onAction: () => setState(() => confirmation = ConfirmationLegende.personnesAVerifier)),
      Container(
        height: 24,
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
        child: Text('3 · Légende et options', style: BrainetText.regular11h16.copyWith(color: c.texteSecondaire)),
      ),
      Expanded(
        child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
          for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 8), x],
        ]),
      ),
      ?widget.clavier,
    ]);
    return GardeAbandon(
      modifie: legende.text.trim().isNotEmpty || lieu != null || collaborateurs.isNotEmpty,
      brouillon: () => {'format': 'post', 'content': legende.text, 'location': lieu?.nom ?? '', 'collaborators': [for (final p in collaborateurs) {'id': p.id, 'username': p.pseudo}]},
      child: Stack(children: [
      SafeArea(bottom: widget.clavier == null, child: page),
      if (confirmation != ConfirmationLegende.aucune) Positioned.fill(child: _confirmation(context)),
    ]),
    );
  }

  Widget _confirmation(BuildContext context) {
    final c = BrainetColors.of(context);
    Widget coche(bool v) => BrainetIcon(v ? BrainetIcons.coche : BrainetIcons.cercle, taille: 20, couleur: c.texte);
    final w = <Widget>[
      Semantics(header: true, child: Text('Prêt à partager ?', style: BrainetText.titre20.copyWith(color: c.texte))),
      Text('Vérifiez vos droits sur les médias et l’accord des personnes mentionnées.', style: BrainetText.regular13h189.copyWith(color: c.texte)),
      LigneOption(icone: BrainetIcons.coche, libelle: 'J’ai le droit de partager ces médias', fin: coche(droits), onTap: () => setState(() => droits = !droits)),
      LigneOption(icone: BrainetIcons.personnes, libelle: 'J’ai vérifié les personnes mentionnées', fin: coche(personnes), onTap: () => setState(() => personnes = !personnes)),
      ActionCreation('Confirmer et publier', principale: true, onTap: droits && personnes ? _envoyer : null),
      ActionCreation('Retour à l’édition', onTap: () => setState(() => confirmation = ConfirmationLegende.aucune)),
    ];
    return ColoredBox(
      color: BrainetColors.mediaNoir.withValues(alpha: 0.6),
      child: SafeArea(
        child: Align(
          alignment: Alignment.bottomCenter,
          child: Container(
            margin: const EdgeInsets.symmetric(horizontal: 16),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              for (final (i, x) in w.indexed) ...[if (i > 0) const SizedBox(height: 12), x],
            ]),
          ),
        ),
      ),
    );
  }
}

/// Champ de saisie : libellé 13 Medium gris, zone surface, bord (blanc si actif), rayon 8, texte 15.
class _Champ extends StatelessWidget {
  const _Champ({required this.libelle, required this.controller, this.focus, this.actif = false, this.indication, this.hauteur = 112, this.curseur = true, this.onChanged});
  final String libelle;
  final TextEditingController controller;
  final FocusNode? focus;
  final bool actif, curseur;
  final String? indication;
  final double hauteur;
  final ValueChanged<String>? onChanged;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final style = BrainetText.regular15.copyWith(color: c.texte);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(libelle, style: BrainetText.medium13.copyWith(color: c.texteSecondaire)),
      const SizedBox(height: 8),
      Container(
        constraints: BoxConstraints(minHeight: hauteur),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
        foregroundDecoration: BoxDecoration(border: Border.all(color: actif ? c.texte : c.bordure), borderRadius: BorderRadius.circular(8)),
        child: TextField(
          controller: controller,
          focusNode: focus,
          onChanged: onChanged,
          maxLines: null,
          showCursor: curseur,
          cursorColor: c.texte,
          style: style,
          decoration: InputDecoration(
            isCollapsed: true,
            contentPadding: EdgeInsets.zero,
            filled: false,
            border: InputBorder.none,
            enabledBorder: InputBorder.none,
            focusedBorder: InputBorder.none,
            hintText: indication,
            // Indication en couleur de texte (Figma).
            hintStyle: style,
          ),
        ),
      ),
    ]);
  }
}
