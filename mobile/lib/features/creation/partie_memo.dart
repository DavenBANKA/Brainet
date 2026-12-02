// 07B — section 77 : partie Mémo d'un Combiné.
import 'package:flutter/material.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'assistance.dart';
import 'combine.dart';
import 'creation_screen.dart' show ajouterMentionsHashtags, tagsDe;
import 'partie_post.dart';

enum AvisMemo { aucun, limite, enregistre, echec }

/// Barre de mise en forme : 44 de haut, outils répartis (Gras … Séparateur).
class OutilsMemo extends StatelessWidget {
  const OutilsMemo({super.key, this.separateurLong = false, this.onOutil});
  /// Vue 01 : « Séparateur » en toutes lettres, sinon « — ».
  final bool separateurLong;
  final ValueChanged<String>? onOutil;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final outils = ['Gras', 'Italique', 'Citation', 'Liste', separateurLong ? 'Séparateur' : '—'];
    return Container(
      height: 44,
      color: c.surface,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        for (final o in outils)
          Semantics(
            button: true,
            label: o == '—' ? 'Séparateur' : o,
            excludeSemantics: true,
            child: GestureDetector(onTap: () => onOutil?.call(o), child: Text(o, style: YannText.semi12Auto.copyWith(color: c.texte))),
          ),
      ]),
    );
  }
}

/// Aperçu d'une partie Mémo : numéro, titre 20/24, texte 15/21,8.
class ApercuMemo extends StatelessWidget {
  const ApercuMemo({super.key, required this.numero, required this.titre, required this.texte});
  final int numero;
  final String titre, texte;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Container(
      color: c.fond,
      padding: const EdgeInsets.all(16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Partie $numero · Mémo', style: YannText.apercu12.copyWith(color: c.texteSecondaire)),
        const SizedBox(height: 12),
        SizedBox(height: 24, child: Text(titre, maxLines: 1, style: YannText.titre20h24.copyWith(color: c.texte))),
        const SizedBox(height: 12),
        Text(texte, style: YannText.texte15h218.copyWith(color: c.texte)),
      ]),
    );
  }
}

/// 77 — Édition de la partie Mémo.
class PartieMemoScreen extends StatefulWidget {
  const PartieMemoScreen({
    super.key,
    this.premiere = false,
    this.modification = false,
    this.numero = 2,
    this.titre = '',
    this.texte = '',
    this.hauteurTexte = 132,
    this.citation,
    this.avis = AvisMemo.aucun,
    this.clavier,
    this.onAjouter,
  });
  /// Vue 01 : champs centrés (marge 16), options compactes espacées.
  final bool premiere;
  /// Modification d'une partie existante (section 80) : en-tête « Modifier la partie », sans aperçu.
  final bool modification;
  final int numero;
  final String titre, texte;
  /// Hauteur de la zone de saisie du texte.
  final double hauteurTexte;
  /// Passage cité affiché sous le compteur.
  final String? citation;
  final AvisMemo avis;
  final Widget? clavier;
  final void Function(String titre, String texte)? onAjouter;
  @override
  State<PartieMemoScreen> createState() => _PartieMemoScreenState();
}

class _PartieMemoScreenState extends State<PartieMemoScreen> {
  late final titre = TextEditingController(text: widget.titre);
  late final texte = TextEditingController(text: widget.texte);

  @override
  void dispose() {
    titre.dispose();
    texte.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final p = widget.premiere;
    final compteur = YannText.apercu12.copyWith(color: c.texteSecondaire);
    final secondaire = YannText.regular13h189.copyWith(color: c.texteSecondaire);
    final sociales = [
      OptionPartie('Mentions et hashtags', precision: tagsDe(texte.text) ?? 'Ajouter au texte', compacte: p, onTap: () async {
        await ajouterMentionsHashtags(context, texte);
        if (mounted) setState(() {});
      }),
      OptionPartie('Assistance IA', precision: 'Confirmation avant insertion', icone: YannIcons.etincelles, compacte: p, onTap: () async {
        final t = await Navigator.of(context).push<String>(MaterialPageRoute(builder: (_) => Scaffold(body: AssistanceScreen(texte: texte.text))));
        if (mounted && t != null && t.trim().isNotEmpty) setState(() => texte.text = t);
      }),
    ];
    final corps = <Widget>[
      Text(
        widget.modification ? 'Partie ${widget.numero} · Mémo · Modifications non enregistrées' : (p ? 'Mémo · Brouillon automatique' : 'Mémo · Brouillon sur cet appareil'),
        style: p ? compteur : secondaire,
      ),
      ...switch (widget.avis) {
        AvisMemo.limite => [const AvisPartie('Limite de caractères atteinte. Raccourcissez le texte pour ajouter cette partie.', erreur: true)],
        AvisMemo.enregistre => [const AvisPartie('Brouillon enregistré sur cet appareil.', icone: YannIcons.coche)],
        AvisMemo.echec => [const AvisPartie('Le brouillon n’a pas pu être enregistré. Votre texte reste dans l’éditeur.', erreur: true)],
        AvisMemo.aucun => <Widget>[],
      },
      ChampPartie(
        libelle: 'Titre de la partie · Facultatif',
        controleur: titre,
        indication: 'Ajouter un titre…',
        hauteur: 52,
        marge: p ? 16 : 12,
        centre: p,
        onChanged: (_) => setState(() {}),
      ),
      if (!p && titre.text.isEmpty) SizedBox(height: 17, child: Text('0 caractères · titre facultatif', style: compteur)),
      OutilsMemo(separateurLong: p),
      ChampPartie(
        libelle: 'Texte du Mémo',
        controleur: texte,
        indication: 'Écrivez votre Mémo…',
        hauteur: p ? 92 : (widget.clavier != null ? 92 : widget.hauteurTexte),
        marge: p ? 16 : 12,
        centre: p,
        focus: widget.clavier != null,
        onChanged: (_) => setState(() {}),
      ),
      SizedBox(height: 17, child: Text('${texte.text.characters.length} caractères', style: compteur)),
      if (widget.citation != null)
        SizedBox(
          height: 66,
          child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Container(width: 2, color: c.texteSecondaire),
            const SizedBox(width: 12),
            Expanded(child: Text(widget.citation!, style: YannText.citation15.copyWith(fontStyle: FontStyle.italic, color: c.texte))),
          ]),
        ),
      if (p) ...sociales else Column(children: sociales),
      if (!widget.modification) ...[
        Text('Aperçu du Mémo', style: secondaire),
        ApercuMemo(numero: widget.numero, titre: titre.text, texte: texte.text),
      ],
    ];
    final bloque = widget.avis == AvisMemo.limite;
    void ajouter() => widget.onAjouter?.call(titre.text, texte.text);
    return SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (widget.modification)
          EnTeteCombine('Modifier la partie', gauche: 'Annuler', action: 'Enregistrer', onAction: ajouter)
        else
          EnTeteCombine('Partie Mémo', retour: true, decalage: 27, action: 'Ajouter', onAction: bloque ? null : ajouter),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 16), children: [
            for (final (i, w) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), w],
          ]),
        ),
        PiedCombine([
          if (widget.avis == AvisMemo.echec)
            const BoutonCombine('Réessayer', principal: true)
          else
            BoutonCombine(widget.modification ? 'Enregistrer' : 'Ajouter la partie', principal: true, actif: !bloque, onTap: ajouter),
        ]),
        ?widget.clavier,
      ]),
    );
  }
}
