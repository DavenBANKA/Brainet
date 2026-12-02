// Barre de saisie façon WhatsApp : pastille arrondie (émoji · texte · pièce
// jointe · appareil photo) et bouton rond à droite (micro, ou envoyer dès qu'il
// y a du texte). Le bouton émoji ouvre un clavier d'émojis complet (catégories,
// récents, recherche, tons de peau) à la place du clavier du téléphone.
import 'package:emoji_picker_flutter/emoji_picker_flutter.dart';
import 'package:flutter/material.dart';

import '../../ui/tokens.dart';

class ComposeurMessage extends StatefulWidget {
  const ComposeurMessage({super.key, required this.controleur, required this.onAction, this.enregistrement = false, this.bas = 0, this.simple = false, this.sombre = false, this.indication, this.focus, this.occupe = false, this.onActif});
  final TextEditingController controleur;
  /// Commentaires, réponses aux Moments : ni vocal ni pièce jointe, bouton d'envoi seul.
  final bool simple;
  /// Sur une photo ou une vidéo (Moments) : pastille translucide, texte blanc.
  final bool sombre;
  final String? indication;
  final FocusNode? focus;
  /// Envoi en cours : roue dans le bouton.
  final bool occupe;
  /// Saisie ou émojis ouverts (pour mettre un Moment en pause).
  final ValueChanged<bool>? onActif;
  /// 'envoyer', 'vocal', 'piece', 'camera'.
  final ValueChanged<String> onAction;
  final bool enregistrement;
  /// Zone de sécurité du bas (quand ni clavier ni émojis ne sont ouverts).
  final double bas;
  @override
  State<ComposeurMessage> createState() => _ComposeurMessageState();
}

class _ComposeurMessageState extends State<ComposeurMessage> {
  late final FocusNode _focus = widget.focus ?? FocusNode();
  bool _emojis = false;

  void _signaler() => widget.onActif?.call(_focus.hasFocus || _emojis);

  @override
  void initState() {
    super.initState();
    _focus.addListener(() {
      if (_focus.hasFocus && _emojis) setState(() => _emojis = false);
      _signaler();
    });
  }

  @override
  void dispose() {
    if (widget.focus == null) _focus.dispose();
    super.dispose();
  }

  void _basculerEmojis() {
    if (_emojis) {
      setState(() => _emojis = false);
      WidgetsBinding.instance.addPostFrameCallback((_) => _signaler());
      _focus.requestFocus();
    } else {
      _focus.unfocus();
      setState(() => _emojis = true);
      _signaler();
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final clavierOuvert = MediaQuery.viewInsetsOf(context).bottom > 0;
    final sombre = widget.sombre;
    final icone = sombre ? Colors.white.withValues(alpha: .85) : c.texteSecondaire;
    final texte = sombre ? Colors.white : c.texte;
    return PopScope(
      canPop: !_emojis,
      onPopInvokedWithResult: (fait, _) {
        if (!fait) setState(() => _emojis = false);
      },
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        Padding(
          padding: EdgeInsets.fromLTRB(6, 6, 6, 6 + (_emojis || clavierOuvert ? 0 : widget.bas)),
          child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Expanded(
              child: Container(
                constraints: const BoxConstraints(minHeight: 48),
                // Liseré très fin, presque invisible, autour de toute la pastille (comme WhatsApp).
                decoration: sombre
                    ? BoxDecoration(color: Colors.black.withValues(alpha: .32), borderRadius: BorderRadius.circular(26), border: Border.all(color: Colors.white.withValues(alpha: .45), width: .8))
                    : BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(26), border: Border.all(color: c.bordure.withValues(alpha: .45), width: .5)),
                child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                  _Icone(
                    libelle: _emojis ? 'Clavier' : 'Émojis',
                    icone: _emojis ? Icons.keyboard_outlined : Icons.emoji_emotions_outlined,
                    couleur: icone,
                    onTap: _basculerEmojis,
                  ),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 2),
                      child: TextField(
                        controller: widget.controleur,
                        focusNode: _focus,
                        minLines: 1,
                        maxLines: 6,
                        textCapitalization: TextCapitalization.sentences,
                        keyboardType: TextInputType.multiline,
                        style: YannText.regular15.copyWith(color: texte, fontSize: 16, height: 1.3),
                        cursorColor: texte,
                        decoration: InputDecoration(
                          isDense: true,
                          filled: false,
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          disabledBorder: InputBorder.none,
                          errorBorder: InputBorder.none,
                          focusedErrorBorder: InputBorder.none,
                          contentPadding: const EdgeInsets.symmetric(vertical: 12),
                          hintText: widget.enregistrement ? 'Enregistrement en cours…' : (widget.indication ?? 'Message'),
                          hintStyle: YannText.regular15.copyWith(color: icone, fontSize: 16),
                        ),
                      ),
                    ),
                  ),
                  if (widget.simple)
                    const SizedBox(width: 10)
                  else
                  ValueListenableBuilder<TextEditingValue>(
                    valueListenable: widget.controleur,
                    builder: (_, v, _) => Row(mainAxisSize: MainAxisSize.min, children: [
                      _Icone(libelle: 'Joindre un fichier', icone: Icons.attach_file_rounded, couleur: icone, onTap: () => widget.onAction('piece'), tourne: true),
                      if (v.text.trim().isEmpty) _Icone(libelle: 'Appareil photo', icone: Icons.photo_camera_outlined, couleur: icone, onTap: () => widget.onAction('camera')),
                      const SizedBox(width: 4),
                    ]),
                  ),
                ]),
              ),
            ),
            const SizedBox(width: 6),
            if (widget.simple)
              ValueListenableBuilder<TextEditingValue>(
                valueListenable: widget.controleur,
                builder: (_, v, _) => _BoutonEnvoi(actif: v.text.trim().isNotEmpty && !widget.occupe, occupe: widget.occupe, onTap: () => widget.onAction('envoyer')),
              )
            else
            ValueListenableBuilder<TextEditingValue>(
              valueListenable: widget.controleur,
              builder: (_, v, _) {
                final envoyer = v.text.trim().isNotEmpty || widget.enregistrement;
                return Semantics(
                  button: true,
                  label: v.text.trim().isNotEmpty ? 'Envoyer' : (widget.enregistrement ? 'Arrêter et envoyer le vocal' : 'Enregistrer un vocal'),
                  excludeSemantics: true,
                  child: GestureDetector(
                    onTap: () => widget.onAction(v.text.trim().isNotEmpty ? 'envoyer' : 'vocal'),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 160),
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(shape: BoxShape.circle, color: widget.enregistrement ? const Color(0xFFE5484D) : c.texte),
                      child: AnimatedSwitcher(
                        duration: const Duration(milliseconds: 160),
                        transitionBuilder: (e, a) => ScaleTransition(scale: a, child: e),
                        child: Icon(envoyer ? Icons.send_rounded : Icons.mic_rounded, key: ValueKey(envoyer), color: widget.enregistrement ? Colors.white : c.fond, size: envoyer ? 22 : 24),
                      ),
                    ),
                  ),
                );
              },
            ),
          ]),
        ),
        if (_emojis)
          SizedBox(
            height: 300 + widget.bas,
            child: Padding(
              padding: EdgeInsets.only(bottom: widget.bas),
              child: EmojiPicker(
                textEditingController: widget.controleur,
                config: Config(
                  height: 300,
                  checkPlatformCompatibility: true,
                  emojiViewConfig: EmojiViewConfig(
                    columns: 8,
                    emojiSizeMax: 30,
                    backgroundColor: c.fond,
                    noRecents: Text('Aucun émoji récent', style: YannText.regular15.copyWith(color: icone)),
                  ),
                  categoryViewConfig: CategoryViewConfig(
                    backgroundColor: c.fond,
                    indicatorColor: c.texte,
                    iconColor: icone,
                    iconColorSelected: c.texte,
                    dividerColor: c.bordure,
                  ),
                  skinToneConfig: SkinToneConfig(dialogBackgroundColor: c.surface, indicatorColor: icone),
                  bottomActionBarConfig: BottomActionBarConfig(backgroundColor: c.fond, buttonColor: c.surface, buttonIconColor: c.texte, showSearchViewButton: true),
                  searchViewConfig: SearchViewConfig(backgroundColor: c.fond, buttonIconColor: c.texte, hintText: 'Rechercher un émoji'),
                ),
              ),
            ),
          ),
      ]),
    );
  }
}

class _Icone extends StatelessWidget {
  const _Icone({required this.libelle, required this.icone, required this.couleur, required this.onTap, this.tourne = false});
  final String libelle;
  final IconData icone;
  final Color couleur;
  final VoidCallback onTap;
  final bool tourne;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: libelle,
        excludeSemantics: true,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: SizedBox(
            width: 44,
            height: 48,
            child: Center(child: Transform.rotate(angle: tourne ? -0.6 : 0, child: Icon(icone, color: couleur, size: 25))),
          ),
        ),
      );
}

/// Bouton d'envoi des commentaires et réponses : rond dégradé, flèche qui s'élève, roue pendant l'envoi.
class _BoutonEnvoi extends StatelessWidget {
  const _BoutonEnvoi({required this.actif, required this.occupe, required this.onTap});
  final bool actif, occupe;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        enabled: actif,
        label: occupe ? 'Envoi en cours' : 'Envoyer',
        excludeSemantics: true,
        child: GestureDetector(
          onTap: actif ? onTap : null,
          child: AnimatedScale(
            scale: actif || occupe ? 1 : .9,
            duration: const Duration(milliseconds: 180),
            curve: Curves.easeOutBack,
            child: AnimatedOpacity(
              opacity: actif || occupe ? 1 : .45,
              duration: const Duration(milliseconds: 180),
              child: Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF4F8EF7), Color(0xFF7B5CFA), Color(0xFFE1306C)]),
                  boxShadow: actif ? const [BoxShadow(color: Color(0x557B5CFA), blurRadius: 12, offset: Offset(0, 4))] : const [],
                ),
                child: Center(
                  child: occupe
                      ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2.2, color: Colors.white))
                      : const Icon(Icons.arrow_upward_rounded, color: Colors.white, size: 25),
                ),
              ),
            ),
          ),
        ),
      );
}
