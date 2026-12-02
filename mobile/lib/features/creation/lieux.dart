// 07A — section 66 : « Ajouter une localisation » (lieux récents, autorisation,
// permission refusée, localisation désactivée, recherche, aucun résultat,
// chargement, erreur, lieu choisi, position actuelle autorisée).
import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'creation_screen.dart';
import 'galerie.dart' show NoticeCreation;

class LieuVue {
  const LieuVue(this.nom, {this.ville = ''});
  final String nom, ville;
}

enum EtatLieux { recents, autorisation, refusee, desactivee, resultats, aucun, chargement, erreur, choisi, autorisee }

class LieuxScreen extends StatefulWidget {
  const LieuxScreen({
    super.key,
    this.lieux = const [LieuVue('Ribeira'), LieuVue('Jardins du Palais de Cristal'), LieuVue('Pont Dom-Luís')],
    this.requete = '',
    this.etat = EtatLieux.recents,
    this.clavier,
    this.onConfirmer,
    this.enDirect = false,
  });
  /// Vrais lieux : récents de l'appareil, recherche (OpenStreetMap / Photon) et lieux proches (GPS).
  final bool enDirect;
  final List<LieuVue> lieux;
  final String requete;
  final EtatLieux etat;
  final Widget? clavier;
  final ValueChanged<LieuVue?>? onConfirmer;
  @override
  State<LieuxScreen> createState() => _LieuxScreenState();
}

class _LieuxScreenState extends State<LieuxScreen> {
  late final requete = TextEditingController(text: widget.requete);
  final focus = FocusNode();
  late EtatLieux etat = widget.etat;
  LieuVue? choisi;
  /// Mode réel : lieux affichés (récents, résultats ou proches).
  List<LieuVue> _liste = const [];
  List<LieuVue> _recents = const [];
  Timer? _attente;
  static const _cleRecents = 'yann.lieux.recents';

  List<LieuVue> get _lieux => widget.enDirect ? _liste : widget.lieux;

  Future<void> _chargerRecents() async {
    try {
      final p = await SharedPreferences.getInstance();
      final l = [
        for (final e in p.getStringList(_cleRecents) ?? const <String>[])
          if (jsonDecode(e) case {'nom': final String n, 'ville': final String v}) LieuVue(n, ville: v),
      ];
      if (mounted) setState(() => _recents = _liste = l);
    } catch (_) {}
  }

  Future<void> _memoriser(LieuVue l) async {
    try {
      final p = await SharedPreferences.getInstance();
      final e = jsonEncode({'nom': l.nom, 'ville': l.ville});
      final liste = [e, ...(p.getStringList(_cleRecents) ?? const <String>[]).where((x) => x != e)].take(8).toList();
      await p.setStringList(_cleRecents, liste);
    } catch (_) {}
  }

  static LieuVue? _depuisPhoton(Map f) {
    final pr = f['properties'];
    if (pr is! Map) return null;
    final nom = '${pr['name'] ?? pr['street'] ?? pr['city'] ?? ''}'.trim();
    if (nom.isEmpty) return null;
    final ville = [pr['city'] ?? pr['town'] ?? pr['village'] ?? pr['county'], pr['country']].where((x) => x != null && '$x'.trim().isNotEmpty && '$x' != nom).join(', ');
    return LieuVue(nom, ville: ville);
  }

  Future<List<LieuVue>> _photon(Uri u) async {
    final r = await http.get(u, headers: {'User-Agent': 'Yann/1.0 (yann.horyzonshq.tech)', 'Accept': 'application/json'}).timeout(const Duration(seconds: 12));
    if (r.statusCode != 200) throw StateError('lieux ${r.statusCode}');
    final d = jsonDecode(utf8.decode(r.bodyBytes));
    final vus = <String>{};
    return [
      for (final f in (d is Map && d['features'] is List ? d['features'] as List : const []).whereType<Map>())
        if (_depuisPhoton(f) case final l? when vus.add('${l.nom}|${l.ville}')) l,
    ];
  }

  void _rechercher(String q) {
    _attente?.cancel();
    if (q.trim().length < 2) {
      setState(() {
        etat = EtatLieux.recents;
        _liste = _recents;
      });
      return;
    }
    setState(() => etat = EtatLieux.chargement);
    _attente = Timer(const Duration(milliseconds: 450), () async {
      try {
        final l = await _photon(Uri.https('photon.komoot.io', '/api/', {'q': q.trim(), 'limit': '10', 'lang': 'fr'}));
        if (!mounted || requete.text.trim() != q.trim()) return;
        setState(() {
          _liste = l;
          etat = l.isEmpty ? EtatLieux.aucun : EtatLieux.resultats;
        });
      } catch (_) {
        if (mounted) setState(() => etat = EtatLieux.erreur);
      }
    });
  }

  /// Lieux autour de moi : autorisation, position GPS, puis lieux publics proches.
  Future<void> _proches() async {
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        setState(() => etat = EtatLieux.desactivee);
        return;
      }
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) perm = await Geolocator.requestPermission();
      if (perm == LocationPermission.denied || perm == LocationPermission.deniedForever) {
        setState(() => etat = EtatLieux.refusee);
        return;
      }
      setState(() => etat = EtatLieux.chargement);
      final pos = await Geolocator.getCurrentPosition(locationSettings: const LocationSettings(accuracy: LocationAccuracy.medium, timeLimit: Duration(seconds: 15)));
      final l = await _photon(Uri.https('photon.komoot.io', '/reverse', {'lat': '${pos.latitude}', 'lon': '${pos.longitude}', 'radius': '1', 'limit': '12', 'lang': 'fr'}));
      if (!mounted) return;
      setState(() {
        _liste = l;
        etat = l.isEmpty ? EtatLieux.aucun : EtatLieux.autorisee;
      });
    } catch (_) {
      if (mounted) setState(() => etat = EtatLieux.erreur);
    }
  }

  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() {}));
    if (widget.enDirect) _chargerRecents();
    if (widget.etat == EtatLieux.choisi && widget.lieux.isNotEmpty) choisi = widget.lieux.first;
  }

  @override
  void dispose() {
    _attente?.cancel();
    requete.dispose();
    focus.dispose();
    super.dispose();
  }

  void _saisie(String v) {
    if (widget.enDirect) return _rechercher(v);
    final q = v.trim().toLowerCase();
    setState(() {
      if (q.isEmpty) {
        etat = EtatLieux.recents;
      } else {
        etat = widget.lieux.any((l) => l.nom.toLowerCase().contains(q) || l.ville.toLowerCase().contains(q)) ? EtatLieux.resultats : EtatLieux.aucun;
      }
    });
  }

  void _choisir(LieuVue l) => setState(() {
        choisi = l;
        etat = EtatLieux.choisi;
      });

  void _confirmer(LieuVue? l) {
    if (widget.enDirect && l != null) unawaited(_memoriser(l));
    widget.onConfirmer?.call(l);
    Navigator.maybePop(context, l);
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final info = YannText.regular13h189.copyWith(color: c.texteSecondaire);
    final actif = widget.clavier != null || focus.hasFocus;
    final style = YannText.regular15.copyWith(color: c.texte);
    final q = requete.text.trim().toLowerCase();
    final trouves = widget.enDirect
        ? _liste
        : etat == EtatLieux.resultats && widget.clavier == null && q.isNotEmpty
            ? widget.lieux.where((l) => l.nom.toLowerCase().contains(q) || l.ville.toLowerCase().contains(q)).toList()
            : widget.lieux;
    Widget lieu(LieuVue l, {bool coche = false, String? prefixe}) => LigneOption(
          icone: YannIcons.repere,
          libelle: '${prefixe ?? ''}${l.nom}',
          precision: coche ? '${l.ville} · Lieu public' : l.ville,
          fin: coche ? YannIcon(YannIcons.coche, taille: 20, couleur: c.texte) : null,
          onTap: () => _choisir(l),
        );
    final recentsListe = widget.enDirect ? _recents : widget.lieux;
    final recent = recentsListe.isEmpty ? null : lieu(recentsListe.first, prefixe: 'Récents · ');
    final proches = LigneOption(icone: YannIcons.navigation, libelle: 'Afficher les lieux proches', precision: 'Votre position sert uniquement à proposer des lieux', onTap: _proches);
    final sans = ActionCreation('Continuer sans localisation', onTap: () => _confirmer(null));
    final corps = <Widget>[
      Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Rechercher un lieu', style: YannText.medium13.copyWith(color: c.texteSecondaire)),
        const SizedBox(height: 8),
        Container(
          constraints: const BoxConstraints(minHeight: 52),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(8)),
          foregroundDecoration: BoxDecoration(border: Border.all(color: actif ? c.texte : c.bordure), borderRadius: BorderRadius.circular(8)),
          child: TextField(
            controller: requete,
            focusNode: focus,
            onChanged: _saisie,
            showCursor: widget.clavier == null,
            cursorColor: c.texte,
            style: style,
            decoration: const InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none),
          ),
        ),
      ]),
      Text('Le lieu confirmé sera visible publiquement.', style: info),
      if (widget.enDirect && (etat == EtatLieux.recents || etat == EtatLieux.aucun || etat == EtatLieux.erreur)) proches,
      ...switch (etat) {
        EtatLieux.recents => [
            if (recentsListe.isNotEmpty) Text('Lieux récents', style: info),
            for (final l in recentsListe) lieu(l),
            if (widget.enDirect && recentsListe.isEmpty) Text('Recherchez une ville, un quartier ou un lieu public.', style: info),
          ],
        EtatLieux.resultats => [Text('Résultats', style: info), for (final l in trouves) lieu(l)],
        EtatLieux.autorisation => [
            LigneOption(icone: YannIcons.navigation, libelle: 'Afficher les lieux proches', precision: 'Votre autorisation sera demandée', onTap: _proches),
            ActionCreation('Autoriser la localisation', principale: true, onTap: widget.enDirect ? _proches : () => setState(() => etat = EtatLieux.autorisee)),
            sans,
            ?recent,
          ],
        EtatLieux.refusee => [
            const NoticeCreation('Autorisez la localisation pour afficher les lieux proches.'),
            ActionCreation('Ouvrir les paramètres', principale: true, onTap: () => unawaited(Geolocator.openAppSettings())),
            sans,
            Text('Vous pouvez aussi rechercher un lieu manuellement.', style: info),
          ],
        EtatLieux.desactivee => [
            const NoticeCreation('La localisation est désactivée', 'Recherchez un lieu par son nom ou activez la localisation dans les paramètres.'),
            ActionCreation('Ouvrir les paramètres', onTap: () => unawaited(Geolocator.openLocationSettings())),
            ?recent,
          ],
        EtatLieux.aucun => [const NoticeCreation('Aucun lieu trouvé', 'Essayez le nom d’une ville ou d’un lieu public.')],
        EtatLieux.chargement => [const NoticeCreation('Recherche de lieux…', 'Votre requête est conservée.')],
        EtatLieux.erreur => [
            const NoticeCreation('Impossible de charger les lieux', 'Votre recherche et votre contenu sont conservés.'),
            ActionCreation('Réessayer', principale: true, onTap: () => _saisie(requete.text)),
          ],
        EtatLieux.choisi => [
            const NoticeCreation('Lieu choisi · Pas encore ajouté'),
            if (choisi != null) lieu(choisi!, coche: true),
            ActionCreation('Confirmer ce lieu public', principale: true, onTap: () => _confirmer(choisi)),
            ActionCreation('Retirer la localisation', onTap: () => _confirmer(null)),
          ],
        EtatLieux.autorisee => [
            LigneOption(icone: YannIcons.navigation, libelle: 'Rechercher autour de moi', precision: widget.enDirect ? 'Actualiser les lieux proches' : 'Autorisation accordée · Aucun lieu ajouté', onTap: widget.enDirect ? _proches : null),
            Text(widget.enDirect ? 'Lieux proches' : 'Lieux récents', style: info),
            for (final l in _lieux) lieu(l),
          ],
      },
    ];
    return SafeArea(
      bottom: widget.clavier == null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        EnTeteCreation(
          'Ajouter une localisation',
          retour: true,
          action: etat == EtatLieux.choisi ? 'Confirmer' : null,
          actionActive: true,
          onAction: () => _confirmer(choisi),
        ),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 24), children: [
            for (final (i, x) in corps.indexed) ...[if (i > 0) const SizedBox(height: 16), x],
          ]),
        ),
        ?widget.clavier,
      ]),
    );
  }
}
