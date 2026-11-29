// 07A — section 68 : « Aide à la rédaction » (actions, aucune légende,
// génération, proposition, ton, confirmations, erreurs, texte trop long, clavier).
import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'creation_screen.dart';
import 'galerie.dart' show NoticeCreation;

enum EtatAssistance { actions, vide, generation, proposition, ton, remplacer, inserer, erreur, indisponible, tropLong }

class AssistanceScreen extends StatefulWidget {
  const AssistanceScreen({
    super.key,
    this.texte = '',
    this.proposition = '',
    this.etat = EtatAssistance.actions,
    this.clavier,
    this.maximum = 2200,
  });
  final String texte, proposition;
  final EtatAssistance etat;
  final Widget? clavier;
  final int maximum;
  @override
  State<AssistanceScreen> createState() => _AssistanceScreenState();
}

class _AssistanceScreenState extends State<AssistanceScreen> {
  static const _hashtags = 'hashtags';
  late final texte = TextEditingController(text: widget.texte);
  late String proposition = widget.proposition;
  late EtatAssistance etat = widget.etat;
  String action = 'Texte plus clair';
  String ton = 'Naturel';
  final focus = FocusNode();

  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    texte.dispose();
    focus.dispose();
    super.dispose();
  }

  /// Dernière consigne envoyée (pour « Réessayer »).
  String _dernier = 'ameliorer';

  Future<void> _proposer(String libelle, String consigne) async {
    if (texte.text.trim().isEmpty) {
      setState(() => etat = EtatAssistance.vide);
      return;
    }
    if (texte.text.length > widget.maximum) {
      setState(() => etat = EtatAssistance.tropLong);
      return;
    }
    setState(() {
      action = libelle;
      _dernier = consigne;
      etat = EtatAssistance.generation;
    });
    final s = SessionScope.of(context);
    try {
      // Routes du serveur (backend/src/modules/ai/aiOllamaRoutes.js) :
      // rewrite { text, mode } → { text } (503 si l'IA est indisponible) ; hashtags { content } → { hashtags: [] }.
      final hashtags = consigne == _hashtags;
      final r = hashtags
          ? await s.api.post('/api/ai/ollama/hashtags', {'content': texte.text, 'count': 5})
          : await s.api.post('/api/ai/ollama/rewrite', {'text': texte.text, 'mode': consigne});
      if (!mounted || etat != EtatAssistance.generation) return;
      final m = r is Map ? r : const {};
      final t = hashtags
          ? [for (final h in (m['hashtags'] is List ? m['hashtags'] as List : const [])) '#${'$h'.replaceFirst('#', '')}'].join(' ')
          : '${m['text'] ?? m['improved'] ?? ''}'.trim();
      setState(() {
        proposition = t;
        // Le serveur renvoie le texte d'origine quand le modèle ne répond pas.
        etat = t.isEmpty ? EtatAssistance.erreur : (!hashtags && t == texte.text.trim() ? EtatAssistance.indisponible : EtatAssistance.proposition);
      });
    } catch (e) {
      if (mounted) setState(() => etat = '$e'.contains('503') ? EtatAssistance.indisponible : EtatAssistance.erreur);
    }
  }

  void _fermer([String? resultat]) => Navigator.maybePop(context, resultat);

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final info = YannText.regular13h189.copyWith(color: c.texteSecondaire);
    final petit = YannText.regular12.copyWith(height: 1.45, color: c.texteSecondaire);
    final titre = YannText.semi13.copyWith(height: 1.45, color: c.texte);
    final actif = widget.clavier != null || focus.hasFocus;
    Widget champ(String libelle, Widget contenu, {bool actif = false}) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(libelle, style: YannText.medium13.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 8),
          Container(
            height: actif ? 136 : 124,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
            foregroundDecoration: BoxDecoration(border: Border.all(color: actif ? c.texte : c.bordure), borderRadius: BorderRadius.circular(8)),
            child: contenu,
          ),
        ]);
    final style = YannText.regular15.copyWith(color: c.texte);
    final original = champ(
      'Votre texte original',
      TextField(
        controller: texte,
        focusNode: focus,
        maxLines: null,
        showCursor: widget.clavier == null,
        cursorColor: c.texte,
        style: style,
        decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none),
      ),
      actif: actif,
    );
    final sans = ActionCreation('Continuer sans assistance', onTap: _fermer);
    List<Widget> apercu() => [
          Text('Proposition · $action', style: titre),
          champ('Aperçu de la proposition', Text(proposition, style: style)),
          Text('Phrase finale raccourcie · Votre texte original reste conservé.', style: petit),
          const NoticeCreation('Vérifiez la proposition avant de l’utiliser.'),
        ];
    // Le serveur n'offre qu'une amélioration par ton (casual, professional, academic, inspiring).
    const actions = [
      ('Corriger l’orthographe', 'Orthographe corrigée', 'corriger'),
      ('Rendre le texte plus clair', 'Texte plus clair', 'ameliorer'),
      ('Raccourcir', 'Texte raccourci', 'raccourcir'),
      ('Développer', 'Texte développé', 'developper'),
    ];
    final corps = <Widget>[
      Text('À partir de vos mots, sans changer votre histoire.', style: info),
      original,
      if (actif)
        Text('L’assistance n’utilisera que le texte que vous saisissez.', style: info)
      else
        ...switch (etat) {
          EtatAssistance.actions => [
              for (final (l, a, consigne) in actions) LigneOption(icone: YannIcons.etincelles, libelle: l, onTap: () => _proposer(a, consigne)),
              LigneOption(icone: YannIcons.etincelles, libelle: 'Changer le ton', onTap: () => setState(() => etat = EtatAssistance.ton)),
              LigneOption(icone: YannIcons.etincelles, libelle: 'Proposer des hashtags', onTap: () => _proposer('Hashtags', _hashtags)),
              Text('Vérifiez la proposition avant de l’utiliser.', style: petit),
            ],
          EtatAssistance.vide => [
              const NoticeCreation('Écrivez quelques mots pour commencer', 'L’assistance travaille seulement à partir de votre texte.'),
              ActionCreation('Retour à ma légende', onTap: _fermer),
            ],
          EtatAssistance.generation => [
              const NoticeCreation('Génération en cours…', 'Votre texte original reste inchangé.'),
              ActionCreation('Annuler', onTap: () => setState(() => etat = EtatAssistance.actions)),
            ],
          EtatAssistance.proposition => [
              ...apercu(),
              ActionCreation('Remplacer mon texte', principale: true, onTap: () => setState(() => etat = EtatAssistance.remplacer)),
              ActionCreation('Insérer à la suite', onTap: () => setState(() => etat = EtatAssistance.inserer)),
              ActionCreation('Réessayer', onTap: () => _proposer(action, _dernier)),
            ],
          EtatAssistance.remplacer || EtatAssistance.inserer => [
              ...apercu(),
              Text(etat == EtatAssistance.remplacer ? 'Remplacer votre texte ?' : 'Insérer à la suite de votre texte ?', style: titre),
              ActionCreation(
                etat == EtatAssistance.remplacer ? 'Confirmer le remplacement' : 'Confirmer l’insertion',
                principale: true,
                onTap: () => _fermer(etat == EtatAssistance.remplacer ? proposition : '${texte.text.trim()}\n\n$proposition'),
              ),
              ActionCreation('Garder mon texte', onTap: () => setState(() => etat = EtatAssistance.proposition)),
            ],
          EtatAssistance.ton => [
              Text('Changer le ton', style: titre),
              for (final t in const ['Naturel', 'Professionnel', 'Chaleureux', 'Inspirant', 'Humoristique'])
                LigneOption(
                  icone: YannIcons.texte,
                  libelle: t,
                  fin: YannIcon(t == ton ? YannIcons.coche : YannIcons.cercle, taille: 20, couleur: c.texte),
                  onTap: () => setState(() => ton = t),
                ),
              ActionCreation('Proposer avec ce ton', principale: true, onTap: () => _proposer('Ton ${ton.toLowerCase()}', switch (ton) { 'Professionnel' => 'pro', 'Inspirant' => 'accrocheur', 'Chaleureux' || 'Humoristique' => 'fun', _ => 'ameliorer' })),
            ],
          EtatAssistance.erreur || EtatAssistance.indisponible => [
              NoticeCreation(etat == EtatAssistance.erreur ? 'La proposition n’a pas pu être générée' : 'Le service est indisponible', 'Votre texte est conservé. Vous pouvez continuer sans assistance.'),
              ActionCreation('Réessayer', principale: true, onTap: () => _proposer(action, _dernier)),
              sans,
            ],
          EtatAssistance.tropLong => [
              const NoticeCreation('Votre texte est trop long', 'Raccourcissez votre texte pour demander une proposition.'),
              ActionCreation('Modifier mon texte', principale: true, onTap: () => focus.requestFocus()),
              sans,
            ],
        },
    ];
    return SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation('Aide à la rédaction', action: 'Fermer', actionActive: true, onAction: _fermer, onFermer: _fermer),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
            for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 12), x],
          ]),
        ),
        ?widget.clavier,
      ]),
    );
  }
}
