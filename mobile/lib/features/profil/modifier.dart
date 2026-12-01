// 08A — section 93 « Modifier le profil » : formulaire, photo, pseudo, liens, aperçu, enregistrement.
import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import 'personnes.dart' show FeuilleProfil, ActionFeuille;
import 'profil_screen.dart';

enum VueModif { formulaire, succes, permissionCamera, permissionGalerie, permissionRefusee, recadrage, photo, pseudo, apercu, liens, ajoutLien, reordonner }

enum EnvoiModif { aucun, enCours, echec, televersement }

enum FeuilleModif { aucune, menuPhoto, supprimerPhoto, frequencePseudo, abandon }

enum EtatPseudo { disponible, indisponible, verification, invalide }

final _formatPseudo = RegExp(r'^[a-zA-Z0-9._]+$');

class ModifierProfil extends StatefulWidget {
  const ModifierProfil({
    super.key,
    required this.profil,
    this.vue = VueModif.formulaire,
    this.envoi = EnvoiModif.aucun,
    this.feuille = FeuilleModif.aucune,
    this.modifie = false,
    this.pseudo,
    this.etatPseudo,
    this.lienNom = '',
    this.lienAdresse = '',
    this.lienInvalide = false,
  });
  final ProfilVue profil;
  final VueModif vue;
  final EnvoiModif envoi;
  final FeuilleModif feuille;
  /// Captures : formulaire déjà modifié (« Enregistrer » actif).
  final bool modifie;
  final String? pseudo;
  final EtatPseudo? etatPseudo;
  final String lienNom, lienAdresse;
  final bool lienInvalide;

  @override
  State<ModifierProfil> createState() => _ModifierProfilState();
}

class _ModifierProfilState extends State<ModifierProfil> {
  late final nom = TextEditingController(text: widget.profil.nom);
  late final pseudo = TextEditingController(text: widget.pseudo ?? widget.profil.pseudo);
  late final bio = TextEditingController(text: widget.profil.bio);
  late final infos = widget.profil.infos.split(' · ');
  late final pronoms = TextEditingController(text: infos.isNotEmpty ? infos.first : '');
  late final lieu = TextEditingController(text: infos.length > 1 ? infos[1] : '');
  late final lienNom = TextEditingController(text: widget.lienNom);
  late final lienAdresse = TextEditingController(text: widget.lienAdresse);
  late List<(String, String)> liens = [...widget.profil.liens];
  late VueModif vue = widget.vue;
  late EnvoiModif envoi = widget.envoi;
  late FeuilleModif feuille = widget.feuille;
  late bool modifie = widget.modifie;
  late EtatPseudo? etatPseudo = widget.etatPseudo;
  late bool lienInvalide = widget.lienInvalide;
  late bool avecPhoto = widget.profil.avatar != null;
  double zoom = 0.5;
  int rotation = 0;
  Timer? _attentePseudo;

  @override
  void initState() {
    super.initState();
    for (final c in [nom, bio, pronoms, lieu]) {
      c.addListener(_marquer);
    }
    pseudo.addListener(() {
      _marquer();
      _verifierPseudo();
    });
  }

  @override
  void dispose() {
    _attentePseudo?.cancel();
    for (final c in [nom, pseudo, bio, pronoms, lieu, lienNom, lienAdresse]) {
      c.dispose();
    }
    super.dispose();
  }

  void _marquer() {
    if (!modifie) setState(() => modifie = true);
  }

  Session get _s => SessionScope.of(context);

  void _verifierPseudo() {
    _attentePseudo?.cancel();
    final v = pseudo.text.trim();
    if (v == widget.profil.pseudo) return setState(() => etatPseudo = null);
    if (!_formatPseudo.hasMatch(v)) return setState(() => etatPseudo = EtatPseudo.invalide);
    setState(() => etatPseudo = EtatPseudo.verification);
    _attentePseudo = Timer(const Duration(milliseconds: 400), () async {
      try {
        final r = await _s.api.get('/api/social/search/users', {'q': v, 'limit': 5});
        final pris = r is List && r.any((u) => u is Map && '${u['username']}'.toLowerCase() == v.toLowerCase() && '${u['id']}' != _s.id);
        if (mounted && pseudo.text.trim() == v) setState(() => etatPseudo = pris ? EtatPseudo.indisponible : EtatPseudo.disponible);
      } catch (_) {
        if (mounted) setState(() => etatPseudo = null);
      }
    });
  }

  Future<void> _enregistrer() async {
    if (!modifie || envoi == EnvoiModif.enCours) return;
    if (etatPseudo == EtatPseudo.indisponible || etatPseudo == EtatPseudo.invalide) return setState(() => vue = VueModif.pseudo);
    setState(() => envoi = EnvoiModif.enCours);
    final parts = nom.text.trim().split(RegExp(r'\s+'));
    try {
      await _s.api.post('/api/social/profile/update', {
        ..._s.identity,
        'first_name': parts.first,
        'last_name': parts.skip(1).join(' '),
        'name': nom.text.trim(),
        'username': pseudo.text.trim(),
        'bio': bio.text.trim(),
        'pronouns': pronoms.text.trim(),
        'location': lieu.text.trim(),
        'links': [for (final (l, u) in liens) {'label': l, 'url': u}],
        if (!avecPhoto) 'avatar_url': null,
      });
      if (mounted) setState(() {
        envoi = EnvoiModif.aucun;
        modifie = false;
        vue = VueModif.succes;
      });
    } catch (_) {
      if (mounted) setState(() => envoi = EnvoiModif.echec);
    }
  }

  void _annuler() {
    if (vue != VueModif.formulaire) return setState(() => vue = VueModif.formulaire);
    if (modifie) return setState(() => feuille = FeuilleModif.abandon);
    Navigator.maybePop(context);
  }

  void _ajouterLien() {
    final adresse = lienAdresse.text.trim();
    if (!RegExp(r'^https://\S+\.\S+').hasMatch(adresse)) return setState(() => lienInvalide = true);
    setState(() {
      liens = [...liens, (lienNom.text.trim().isEmpty ? adresse : '${lienNom.text.trim()} · ${adresse.replaceFirst('https://', '')}', adresse)];
      lienNom.clear();
      lienAdresse.clear();
      lienInvalide = false;
      modifie = true;
      vue = VueModif.liens;
    });
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final mq = MediaQuery.of(context);
    return ColoredBox(
      color: c.fond,
      child: Stack(children: [
        Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          SizedBox(height: mq.padding.top),
          SizedBox(
            height: 56,
            child: Row(children: [
              const SizedBox(width: 8),
              _Lien('Annuler', _annuler, Text('Annuler', style: YannText.regular13.copyWith(color: c.texte))),
              const SizedBox(width: 4),
              Expanded(child: Semantics(header: true, child: Text('Modifier le profil', style: YannText.titre17.copyWith(height: 20.6 / 17, color: c.texte)))),
              const SizedBox(width: 4),
              Opacity(
                opacity: envoi == EnvoiModif.enCours ? 0.6 : (modifie ? 1 : 0.4),
                child: _Lien(
                  'Enregistrer',
                  modifie ? _enregistrer : null,
                  Text(envoi == EnvoiModif.enCours ? 'En cours…' : 'Enregistrer', style: YannText.semi12Auto.copyWith(color: c.texte)),
                ),
              ),
              const SizedBox(width: 8),
            ]),
          ),
          Expanded(child: ListView(padding: EdgeInsets.zero, children: _contenu(c))),
        ]),
        if (feuille != FeuilleModif.aucune) ...[
          Positioned.fill(
            top: mq.padding.top + 56,
            child: GestureDetector(
              onTap: () => setState(() => feuille = FeuilleModif.aucune),
              child: ColoredBox(color: YannColors.mediaNoir.withValues(alpha: 0.55)),
            ),
          ),
          Positioned(left: 0, right: 0, bottom: 0, child: _feuille()),
        ],
      ]),
    );
  }

  Widget _feuille() {
    void fermer() => setState(() => feuille = FeuilleModif.aucune);
    return switch (feuille) {
      FeuilleModif.menuPhoto => FeuilleProfil(titre: 'Modifier la photo', actions: [
          ActionFeuille('Prendre une photo', () => setState(() {
                feuille = FeuilleModif.aucune;
                vue = VueModif.permissionCamera;
              })),
          ActionFeuille('Choisir dans la galerie', () => setState(() {
                feuille = FeuilleModif.aucune;
                vue = VueModif.permissionGalerie;
              })),
          ActionFeuille('Voir la photo', () => setState(() {
                feuille = FeuilleModif.aucune;
                vue = VueModif.photo;
              })),
          ActionFeuille('Supprimer la photo', () => setState(() => feuille = FeuilleModif.supprimerPhoto), destructif: true),
        ]),
      FeuilleModif.supprimerPhoto => FeuilleProfil(
          titre: 'Supprimer votre photo ?',
          texte: 'Votre avatar sera remplacé par vos initiales.',
          actions: [
            ActionFeuille('Annuler', fermer),
            ActionFeuille('Supprimer la photo', () => setState(() {
                  avecPhoto = false;
                  modifie = true;
                  feuille = FeuilleModif.aucune;
                }), destructif: true),
          ],
        ),
      FeuilleModif.frequencePseudo => FeuilleProfil(
          titre: 'Modifier votre pseudo',
          texte: 'Une limite de fréquence peut s’appliquer. Les conditions seront confirmées avant l’enregistrement.',
          actions: [ActionFeuille('Compris', fermer)],
        ),
      FeuilleModif.abandon => FeuilleProfil(titre: 'Abandonner les modifications ?', actions: [
          ActionFeuille('Continuer à modifier', fermer),
          ActionFeuille('Abandonner', () => Navigator.maybePop(context), destructif: true),
        ]),
      FeuilleModif.aucune => const SizedBox.shrink(),
    };
  }

  List<Widget> _contenu(YannColors c) {
    final p = widget.profil;
    Widget bloc(List<Widget> enfants, {double haut = 16, double gap = 12, double cote = 16}) => Padding(
          padding: EdgeInsets.fromLTRB(cote, haut, cote, 16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            for (var i = 0; i < enfants.length; i++) ...[if (i > 0) SizedBox(height: gap), enfants[i]],
          ]),
        );
    switch (vue) {
      case VueModif.succes:
        return [EtatProfilVide(titre: 'Profil mis à jour', texte: 'Vos modifications ont été enregistrées.', action: 'Voir mon profil', onAction: () => Navigator.maybePop(context))];
      case VueModif.permissionCamera:
      case VueModif.permissionGalerie:
      case VueModif.permissionRefusee:
        final refuse = vue == VueModif.permissionRefusee;
        return [
          EtatProfilVide(
            titre: switch (vue) {
              VueModif.permissionCamera => 'Autoriser l’appareil photo ?',
              VueModif.permissionGalerie => 'Autoriser l’accès à vos photos ?',
              _ => 'Accès aux photos refusé',
            },
            texte: refuse ? 'Vous pouvez autoriser cet accès dans les réglages de votre appareil.' : 'Cet accès est utilisé uniquement pour modifier votre photo de profil.',
            action: refuse ? 'Ouvrir les réglages' : 'Autoriser',
            onAction: () => setState(() => vue = refuse ? VueModif.formulaire : VueModif.recadrage),
          ),
          BoutonProfil('Pas maintenant', onTap: () => setState(() => vue = VueModif.formulaire)),
        ];
      case VueModif.recadrage:
      case VueModif.photo:
        final recadrage = vue == VueModif.recadrage;
        return [
          bloc(haut: 24, gap: 24, cote: 24, [
            Center(
              child: Transform.rotate(
                angle: rotation * 3.14159265 / 2,
                child: Container(
                  width: 260,
                  height: 260,
                  decoration: BoxDecoration(shape: BoxShape.circle, color: c.surfaceSecondaire, image: avecPhoto && p.avatar != null ? DecorationImage(image: p.avatar!, fit: BoxFit.cover) : null),
                ),
              ),
            ),
            Text(p.initiales, textAlign: TextAlign.center, style: YannText.initiales64.copyWith(color: c.texte)),
            if (recadrage) ...[
              Text('Déplacez la photo pour la repositionner.', style: YannText.texte14.copyWith(color: c.texteSecondaire)),
              SizedBox(
                height: 22,
                child: Row(children: [
                  Text('Zoom   ', style: YannText.zoom16.copyWith(color: c.texte)),
                  SizedBox(
                    width: 110,
                    child: Semantics(
                      slider: true,
                      label: 'Zoom',
                      value: '${(zoom * 100).round()} %',
                      child: GestureDetector(
                        onHorizontalDragUpdate: (d) => setState(() => zoom = borne(zoom + d.delta.dx / 110, 0, 1)),
                        child: Text(
                          '${'━' * (zoom * 10).round().clamp(0, 10)}●${'━' * (10 - (zoom * 10).round().clamp(0, 10))}',
                          style: YannText.zoom16.copyWith(color: c.texte),
                        ),
                      ),
                    ),
                  ),
                ]),
              ),
              BoutonProfil('Rotation 90°', onTap: () => setState(() => rotation = (rotation + 1) % 4)),
              BoutonProfil('Valider', onTap: () => setState(() {
                    vue = VueModif.formulaire;
                    envoi = EnvoiModif.televersement;
                    modifie = true;
                  })),
            ] else
              BoutonProfil('Fermer', onTap: () => setState(() => vue = VueModif.formulaire)),
          ]),
        ];
      case VueModif.pseudo:
        final (message, erreur) = switch (etatPseudo) {
          EtatPseudo.disponible => ('Ce pseudo est disponible.', false),
          EtatPseudo.indisponible => ('Ce pseudo est déjà utilisé.', true),
          EtatPseudo.invalide => ('Utilisez uniquement des lettres, des chiffres, des points ou des traits de soulignement.', true),
          _ => ('Vérification de disponibilité…', false),
        };
        return [
          bloc(haut: 24, gap: 16, [
            _ChampSimple('@pseudo · ${pseudo.text.length}/30', pseudo),
            Semantics(liveRegion: true, child: Text(message, style: YannText.texte14.copyWith(color: erreur ? YannColors.destructif : c.texteSecondaire))),
          ]),
        ];
      case VueModif.apercu:
        return [
          EnTeteProfil(
            p: ProfilVue(
              id: p.id,
              pseudo: pseudo.text,
              nom: nom.text,
              initiales: p.initiales,
              avatar: avecPhoto ? p.avatar : null,
              publications: p.publications,
              abonnes: p.abonnes,
              abonnements: p.abonnements,
              bio: bio.text,
              infos: [pronoms.text, lieu.text].where((e) => e.trim().isNotEmpty).join(' · '),
              liens: liens.isEmpty ? const [] : [(liens.first.$2.replaceFirst(RegExp(r'^https?://'), ''), liens.first.$2)],
            ),
            actions: [BoutonProfil('Modifier le profil', compact: true, onTap: () => setState(() => vue = VueModif.formulaire)), const BoutonProfil('Partager le profil', compact: true)],
          ),
          Text('Aperçu des informations publiques', style: YannText.meta12.copyWith(color: c.texteSecondaire)),
        ];
      case VueModif.liens:
      case VueModif.reordonner:
        final ordre = vue == VueModif.reordonner;
        return [
          bloc(haut: 24, gap: 16, [
            Semantics(header: true, child: Text(ordre ? 'Réordonner les liens' : 'Site et liens', style: YannText.titre20Serre.copyWith(color: c.texte))),
            for (var i = 0; i < liens.length; i++)
              SizedBox(
                height: 42,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${ordre ? '≡  ' : ''}${liens[i].$1}', maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.texte14.copyWith(color: c.texte)),
                  const SizedBox(height: 4),
                  Row(children: [
                    _Lien('Modifier ${liens[i].$1}', () {
                      lienNom.text = liens[i].$1.split(' · ').first;
                      lienAdresse.text = liens[i].$2;
                      setState(() {
                        liens = [...liens]..removeAt(i);
                        vue = VueModif.ajoutLien;
                      });
                    }, Text('Modifier', style: YannText.meta12.copyWith(color: c.texteSecondaire))),
                    Text('     ·     ', style: YannText.meta12.copyWith(color: c.texteSecondaire)),
                    _Lien('Retirer ${liens[i].$1}', () => setState(() {
                          liens = [...liens]..removeAt(i);
                          modifie = true;
                        }), Text('Retirer', style: YannText.meta12.copyWith(color: c.texteSecondaire))),
                  ]),
                ]),
              ),
            BoutonProfil('Ajouter un lien', padding: 12, onTap: () => setState(() => vue = VueModif.ajoutLien)),
          ]),
        ];
      case VueModif.ajoutLien:
        return [
          bloc(haut: 24, gap: 16, [
            Semantics(header: true, child: Text('Site et liens', style: YannText.titre20Serre.copyWith(color: c.texte))),
            _ChampSimple('Nom du lien', lienNom),
            _ChampSimple('Adresse', lienAdresse, clavier: TextInputType.url),
            if (lienInvalide) Semantics(liveRegion: true, child: Text('Saisissez une URL valide commençant par https://.', style: YannText.texte14.copyWith(color: YannColors.destructif))),
            BoutonProfil('Ajouter le lien', onTap: _ajouterLien),
          ]),
        ];
      case VueModif.formulaire:
        break;
    }
    return [
      Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Semantics(
            button: true,
            label: 'Modifier la photo',
            excludeSemantics: true,
            child: GestureDetector(
              onTap: () => setState(() => feuille = FeuilleModif.menuPhoto),
              child: SizedBox(
                height: 104,
                child: Column(children: [
                  AvatarYann(taille: 80, image: avecPhoto ? p.avatar : null, initiales: p.initiales, styleInitiales: YannText.initiales24),
                  const SizedBox(height: 8),
                  Text('Modifier la photo', style: YannText.semi13.copyWith(color: c.texte)),
                ]),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Text('Ces informations sont visibles sur votre profil.', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
          const SizedBox(height: 12),
          _Champ('Nom affiché · ${nom.text.length}/50', nom),
          const SizedBox(height: 12),
          _Champ('@pseudo · ${pseudo.text.length}/30', pseudo, onTap: () => setState(() => vue = VueModif.pseudo)),
          const SizedBox(height: 12),
          _Champ('Biographie · ${bio.text.length}/150', bio, lignes: 2),
          const SizedBox(height: 12),
          Row(children: [
            Expanded(child: _Champ('Pronoms · optionnel', pronoms)),
            const SizedBox(width: 12),
            Expanded(child: _Champ('Localisation publique', lieu)),
          ]),
          const SizedBox(height: 12),
          _Action(YannIcons.lien, 'Site et liens', liens.length == 1 ? '1 lien' : '${liens.length} liens', () => setState(() => vue = VueModif.liens)),
          const SizedBox(height: 12),
          _Action(YannIcons.oeil, 'Aperçu du profil', null, () => setState(() => vue = VueModif.apercu)),
          if (envoi == EnvoiModif.enCours) ...[
            const SizedBox(height: 12),
            Semantics(liveRegion: true, child: Text('Enregistrement de vos modifications…', style: YannText.meta12.copyWith(color: c.texteSecondaire))),
          ],
          if (envoi == EnvoiModif.televersement) ...[
            const SizedBox(height: 12),
            Semantics(liveRegion: true, child: Text('Téléversement de la photo…', style: YannText.texte14.copyWith(color: c.texteSecondaire))),
          ],
          if (envoi == EnvoiModif.echec) ...[
            const SizedBox(height: 12),
            Semantics(liveRegion: true, child: Text('Enregistrement impossible. Vos modifications sont conservées.', style: YannText.meta12.copyWith(color: YannColors.destructif))),
            const SizedBox(height: 12),
            BoutonProfil('Réessayer', onTap: _enregistrer),
          ],
        ]),
      ),
    ];
  }
}

class _Lien extends StatelessWidget {
  const _Lien(this.libelle, this.onTap, this.child);
  final String libelle;
  final VoidCallback? onTap;
  final Widget child;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        enabled: onTap != null,
        label: libelle,
        excludeSemantics: true,
        child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: onTap, child: child),
      );
}

/// Champ du formulaire : libellé 13 Medium, zone 52 (rayon 12, bord).
class _Champ extends StatelessWidget {
  const _Champ(this.libelle, this.controleur, {this.lignes = 1, this.onTap});
  final String libelle;
  final TextEditingController controleur;
  final int lignes;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(libelle, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.medium13.copyWith(color: c.texte)),
      const SizedBox(height: 8),
      Container(
        height: 52,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        alignment: Alignment.centerLeft,
        decoration: BoxDecoration(color: c.surfaceSecondaire, border: Border.all(color: c.bordure), borderRadius: BorderRadius.circular(12)),
        child: TextField(
          controller: controleur,
          readOnly: onTap != null,
          onTap: onTap,
          maxLines: lignes,
          minLines: 1,
          style: YannText.regular15.copyWith(color: c.texte),
          cursorColor: c.texte,
          decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none, disabledBorder: InputBorder.none, hintText: null).copyWith(isDense: true, filled: false),
        ),
      ),
    ]);
  }
}

/// Champ de l'écran pseudo / liens : libellé 12 secondaire, valeur 48 sans bord.
class _ChampSimple extends StatelessWidget {
  const _ChampSimple(this.libelle, this.controleur, {this.clavier});
  final String libelle;
  final TextEditingController controleur;
  final TextInputType? clavier;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(libelle, style: YannText.meta12.copyWith(color: c.texteSecondaire)),
      const SizedBox(height: 8),
      Container(
        height: 48,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        alignment: Alignment.centerLeft,
        color: c.surfaceSecondaire,
        child: TextField(
          controller: controleur,
          keyboardType: clavier,
          maxLines: 1,
          style: YannText.texte14.copyWith(color: c.texte),
          cursorColor: c.texte,
          decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none, disabledBorder: InputBorder.none, hintText: null).copyWith(isDense: true, filled: false),
        ),
      ),
    ]);
  }
}

class _Action extends StatelessWidget {
  const _Action(this.icone, this.libelle, this.etat, this.onTap);
  final YannIconData icone;
  final String libelle;
  final String? etat;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      button: true,
      label: etat == null ? libelle : '$libelle, $etat',
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox(
          height: 44,
          child: Row(children: [
            SizedBox.square(dimension: 24, child: Center(child: YannIcon(icone, taille: 22, couleur: c.texte))),
            const SizedBox(width: 12),
            Expanded(child: Text(libelle, style: YannText.menu15.copyWith(color: c.texte))),
            if (etat != null) ...[const SizedBox(width: 12), Text(etat!, style: YannText.regular13.copyWith(color: c.texteSecondaire))],
          ]),
        ),
      ),
    );
  }
}
