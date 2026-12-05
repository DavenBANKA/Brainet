// 03B — Explorer : découverte (26A), recherche active (26B), résultats par
// catégorie (27 Publications, 28 Personnes, 29 Communautés), sans résultat (30).
import 'package:cached_network_image/cached_network_image.dart';
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../core/suivis.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import '../../ui/pictos.dart';
import '../fil/detail.dart';
import '../fil/fil_screen.dart' show publicationDepuisApi;
import '../profil/personnes.dart' show PersonneVue, SuiviLigne;
import '../profil/profil_screen.dart' show FormatTuile, TuileVue, tuileDepuisApi;
import 'profil_recherche.dart';

enum CategorieRecherche { publications, personnes, communautes }

/// Communauté publique trouvée (29).
class CommunauteVue {
  const CommunauteVue({required this.id, required this.nom, this.image, this.description = '', this.membres = ''});
  final String id, nom, description, membres;
  final ImageProvider? image;
}

/// État des résultats d'une recherche saisie.
/// [saisie] : frappe en cours (petit indicateur sous les catégories, 26B).
enum EtatRecherche { charge, saisie, chargement, suite, erreur, fin }

class ExplorerScreen extends StatefulWidget {
  const ExplorerScreen({
    super.key,
    this.decouverte,
    this.requete = '',
    this.actif = false,
    this.historique,
    this.categorie = CategorieRecherche.publications,
    this.etat = EtatRecherche.charge,
    this.publications,
    this.personnes,
    this.communautes,
    this.echecSuivi = false,
    this.idMoi,
    this.clavier,
    this.curseur = true,
    this.onTuile,
    this.onCommunaute,
  });

  /// Données fournies (captures) ; null : chargées depuis l'API.
  final List<TuileVue>? decouverte, publications;
  final List<PersonneVue>? personnes;
  final List<CommunauteVue>? communautes;
  /// Message « Le suivi n’a pas pu être mis à jour » sous la liste (28).
  final bool echecSuivi;
  /// Compte courant : pas de bouton de suivi sur sa propre ligne.
  final String? idMoi;
  final List<String>? historique;
  final String requete;
  /// Champ de recherche actif (bord accentué, « Annuler »).
  final bool actif;
  final CategorieRecherche categorie;
  final EtatRecherche etat;
  /// Clavier statique (captures) : la barre de navigation est alors dessinée au-dessus.
  final Widget? clavier;
  final bool curseur;
  final void Function(TuileVue t)? onTuile;
  final void Function(CommunauteVue k)? onCommunaute;

  @override
  State<ExplorerScreen> createState() => ExplorerScreenState();
}

class ExplorerScreenState extends State<ExplorerScreen> {
  static const _cleHistorique = 'recherches_recentes';
  late final TextEditingController requete = TextEditingController(text: widget.requete);
  final focus = FocusNode();
  late bool actif = widget.actif;
  late CategorieRecherche categorie = widget.categorie;
  late EtatRecherche etat = widget.etat;
  late List<String> historique = widget.historique ?? const [];
  late List<TuileVue> decouverte = widget.decouverte ?? const [];
  late List<TuileVue> publications = widget.publications ?? const [];
  late List<PersonneVue> personnes = widget.personnes ?? const [];
  late List<CommunauteVue> communautes = widget.communautes ?? const [];
  late bool echecSuivi = widget.echecSuivi;
  Timer? _attente;
  /// Lignes brutes de l'API par identifiant (ouverture d'une publication, 31B).
  final _brut = <String, Map<String, dynamic>>{};
  var _demande = 0;

  bool get _fourni => widget.decouverte != null || widget.publications != null || widget.historique != null;

  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() => actif = focus.hasFocus || requete.text.isNotEmpty));
    if (widget.historique == null) _lireHistorique();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (widget.decouverte == null && decouverte.isEmpty) _chargerDecouverte();
  }

  @override
  void dispose() {
    _attente?.cancel();
    requete.dispose();
    focus.dispose();
    super.dispose();
  }

  Future<void> _lireHistorique() async {
    final p = await SharedPreferences.getInstance();
    if (mounted) setState(() => historique = p.getStringList(_cleHistorique) ?? const []);
  }

  Future<void> _ecrireHistorique(List<String> liste) async {
    setState(() => historique = liste);
    if (_fourni) return;
    final p = await SharedPreferences.getInstance();
    await p.setStringList(_cleHistorique, liste);
  }

  Future<void> _chargerDecouverte() async {
    final s = SessionScope.of(context);
    try {
      final data = await s.api.get('/api/social/feed', {...s.identity, 'limit': 60});
      if (!mounted) return;
      setState(() => decouverte = [for (final (i, p) in rows(data).indexed) _tuile(p, haute: i % 9 == 2)]);
    } catch (_) {}
  }

  TuileVue _tuile(Map<String, dynamic> p, {bool haute = false}) {
    final t = tuileDepuisApi(p, SessionScope.of(context).api.mediaUrl);
    _brut[t.id] = p;
    final combine = '${p['media_type'] ?? p['type'] ?? ''}'.toLowerCase().contains('combin');
    return TuileVue(
      id: t.id,
      image: t.image,
      format: combine ? FormatTuile.combine : t.format,
      extrait: t.extrait,
      auteur: t.auteur,
      haute: haute && t.format != FormatTuile.memo,
    );
  }

  PersonneVue _personne(Map<String, dynamic> p) {
    final s = SessionScope.of(context);
    final nom = displayName(p);
    final avatar = '${p['avatar_url'] ?? ''}';
    final suivi = p['is_following'] == true || Suivis.instance.suit('${p['id']}') || Suivis.instance.suit('${p['uid'] ?? ''}') ? SuiviLigne.abonne : (p['follow_requested'] == true ? SuiviLigne.demande : (p['is_private'] == true ? SuiviLigne.demander : SuiviLigne.suivre));
    return PersonneVue(
      id: '${p['id']}',
      nom: nom,
      pseudo: '${p['username'] ?? ''}',
      initiales: nom.trim().split(RegExp(r'\s+')).where((m) => m.isNotEmpty).take(2).map((m) => m[0].toUpperCase()).join(),
      avatar: avatar.isEmpty ? null : CachedNetworkImageProvider(s.api.mediaUrl(avatar)),
      officiel: p['is_verified'] == true,
      contexte: '${p['bio'] ?? ''}'.trim(),
      suivi: suivi,
    );
  }

  Future<void> _suivre(PersonneVue p) async {
    final s = SessionScope.of(context);
    final suivant = switch (p.suivi) {
      SuiviLigne.suivre => SuiviLigne.abonne,
      SuiviLigne.demander => SuiviLigne.demande,
      SuiviLigne.abonne => SuiviLigne.suivre,
      SuiviLigne.demande => SuiviLigne.demander,
    };
    void remplacer(PersonneVue v) => setState(() => personnes = [for (final x in personnes) x.id == p.id ? v : x]);
    remplacer(p.avec(suivant));
    setState(() => echecSuivi = false);
    try {
      final r = await s.api.post('/api/social/follow', {'followerId': s.id, 'followerType': s.identity['userType'], 'followingId': p.id, 'followingType': 'student'});
      if (r is Map && r.containsKey('followed')) Suivis.instance.maj([p.id], r['followed'] == true);
    } catch (_) {
      if (!mounted) return;
      remplacer(p);
      setState(() => echecSuivi = true);
    }
  }

  /// 31B : publication ouverte depuis la grille ; le retour garde la recherche (31C).
  void _ouvrirTuile(TuileVue t) {
    if (widget.onTuile != null) {
      widget.onTuile!(t);
      return;
    }
    final b = _brut[t.id];
    final p = b == null ? null : publicationDepuisApi(b, SessionScope.of(context).api.mediaUrl);
    if (p != null) DetailPublication.ouvrir(context, p, actif: Destination.explorer);
  }

  /// 31A : profil ouvert depuis les résultats ; le retour garde la recherche (31C).
  void _ouvrirPersonne(PersonneVue p) => Navigator.of(context).push(MaterialPageRoute(
        builder: (context) => Scaffold(
          body: ProfilRecherche(membreId: p.id, onTuile: widget.onTuile),
          bottomNavigationBar: NavigationInferieure(
            active: Destination.explorer,
            initiales: initialesDe(SessionScope.of(context).name),
            onChoisir: (_) => Navigator.of(context).popUntil((r) => r.isFirst),
          ),
        ),
      ));

  void _modifier() {
    requete.selection = TextSelection(baseOffset: 0, extentOffset: requete.text.length);
    focus.requestFocus();
  }

  void _saisie(String v) {
    _attente?.cancel();
    setState(() => etat = v.trim().isEmpty ? EtatRecherche.charge : EtatRecherche.saisie);
    if (v.trim().isNotEmpty) _attente = Timer(const Duration(milliseconds: 350), rechercher);
  }

  Future<void> rechercher() async {
    final q = requete.text.trim();
    if (q.isEmpty) return;
    final s = SessionScope.of(context);
    final n = ++_demande;
    setState(() => etat = publications.isEmpty ? EtatRecherche.chargement : EtatRecherche.saisie);
    try {
      final data = await s.api.get('/api/social/explore', {'q': q, 'userId': s.id});
      if (!mounted || n != _demande) return;
      setState(() {
        publications = [for (final p in rows(data, 'posts')) _tuile(p)];
        personnes = [for (final p in rows(data, 'students')) if (!Suivis.estMoi(SessionScope.of(context), '${p['id']}') && !Suivis.estMoi(SessionScope.of(context), '${p['uid'] ?? ''}')) _personne(p)];
        communautes = [
          for (final g in rows(data, 'groups'))
            CommunauteVue(
              id: '${g['id']}',
              nom: '${g['name'] ?? ''}',
              description: '${g['description'] ?? ''}'.trim(),
              membres: g['members_count'] == null ? '' : '${g['members_count']} membres',
              image: '${g['avatar_url'] ?? g['cover_url'] ?? ''}'.isEmpty ? null : CachedNetworkImageProvider(s.api.mediaUrl('${g['avatar_url'] ?? g['cover_url']}')),
            ),
        ];
        etat = EtatRecherche.fin;
      });
      _ecrireHistorique([q, ...historique.where((h) => h != q)].take(10).toList());
    } catch (_) {
      if (mounted && n == _demande) setState(() => etat = EtatRecherche.erreur);
    }
  }

  void _effacer() {
    requete.clear();
    _attente?.cancel();
    setState(() {
      etat = EtatRecherche.charge;
      publications = const [];
    });
    focus.requestFocus();
  }

  void _annuler() {
    requete.clear();
    _attente?.cancel();
    focus.unfocus();
    setState(() {
      actif = false;
      etat = EtatRecherche.charge;
      publications = const [];
    });
  }

  void _reprendre(String q) {
    requete.text = q;
    focus.unfocus();
    rechercher();
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final saisi = requete.text.isNotEmpty;
    final Widget corps;
    if (!saisi && !actif) {
      corps = SingleChildScrollView(child: GrilleExplorer(tuiles: decouverte, onTuile: _ouvrirTuile));
    } else if (!saisi) {
      corps = historique.isEmpty ? const _Invitation() : _Historique(
            historique: historique,
            onChoisir: _reprendre,
            onRetirer: (h) => _ecrireHistorique(historique.where((x) => x != h).toList()),
            onEffacer: () => _ecrireHistorique(const []),
          );
    } else {
      corps = _resultats();
    }
    return SafeArea(
      bottom: false,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(
          height: 56,
          child: Padding(
            padding: const EdgeInsets.only(left: 16),
            child: Align(
              alignment: Alignment.centerLeft,
              child: Semantics(header: true, child: Text('Explorer', style: YannText.titre24.copyWith(color: c.texte))),
            ),
          ),
        ),
        SizedBox(
          height: 60,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            child: Row(children: [
              Expanded(
                child: ChampRecherche(
                  controller: requete,
                  focus: focus,
                  actif: actif && focus.hasFocus || widget.actif && actif,
                  curseur: widget.curseur,
                  onChanged: _saisie,
                  onSubmitted: (_) => rechercher(),
                  onEffacer: _effacer,
                ),
              ),
              if (actif || saisi) ...[
                const SizedBox(width: 10),
                Semantics(
                  button: true,
                  label: 'Annuler',
                  excludeSemantics: true,
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: _annuler,
                    child: SizedBox(
                      width: 60,
                      height: 44,
                      child: Align(alignment: Alignment.centerLeft, child: Text('Annuler', style: YannText.regular14.copyWith(color: c.texte))),
                    ),
                  ),
                ),
              ],
            ]),
          ),
        ),
        if (saisi) CategoriesRecherche(actif: categorie, onChoisir: (k) => setState(() => categorie = k)),
        Expanded(child: corps),
        if (widget.clavier != null) ...[
          MediaQuery.removePadding(
            context: context,
            removeBottom: true,
            child: NavigationInferieure(active: Destination.explorer, onChoisir: (_) {}, initiales: 'CM'),
          ),
          widget.clavier!,
        ],
      ]),
    );
  }

  Widget _resultats() {
    if (etat == EtatRecherche.saisie && publications.isEmpty) return const Align(alignment: Alignment.topCenter, child: LigneStatut('Chargement…', chargement: true));
    if (etat == EtatRecherche.erreur) return EchecResultats(onReessayer: rechercher);
    final q = requete.text.trim();
    final vide = switch (categorie) {
      CategorieRecherche.publications => publications.isEmpty,
      CategorieRecherche.personnes => personnes.isEmpty,
      CategorieRecherche.communautes => communautes.isEmpty,
    };
    if (vide && (etat == EtatRecherche.charge || etat == EtatRecherche.fin)) {
      return AucunResultat(
        message: switch (categorie) {
          CategorieRecherche.publications => 'Aucune publication ne correspond à “$q”.',
          CategorieRecherche.personnes => 'Aucun compte ne correspond à “$q”.',
          CategorieRecherche.communautes => 'Aucune communauté publique ne correspond à “$q”.',
        },
        onModifier: _modifier,
      );
    }
    final moi = widget.idMoi ?? SessionScope.of(context).id;
    switch (categorie) {
      case CategorieRecherche.publications:
        if (etat == EtatRecherche.chargement) return const SingleChildScrollView(child: SqueletteGrille());
        return SingleChildScrollView(
          child: Column(children: [
            const SizedBox(height: 3),
            GrilleExplorer(tuiles: publications, onTuile: _ouvrirTuile),
            if (etat == EtatRecherche.suite) const LigneStatut('Chargement des résultats suivants…', chargement: true),
            if (etat == EtatRecherche.fin) const LigneStatut('Vous avez vu tous les résultats.'),
          ]),
        );
      case CategorieRecherche.personnes:
        if (etat == EtatRecherche.chargement) return const SqueletteListe(hauteur: 72);
        return ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 0), children: [
          for (final p in personnes) LigneResultatPersonne(p, bouton: p.id != moi, onSuivre: () => _suivre(p), onOuvrir: () => _ouvrirPersonne(p)),
          if (echecSuivi) const Padding(padding: EdgeInsets.only(top: 12), child: Confirmation('Le suivi n’a pas pu être mis à jour. Réessayez.', erreur: true)),
        ]);
      case CategorieRecherche.communautes:
        if (etat == EtatRecherche.chargement) return const SqueletteListe(hauteur: 104);
        return ListView(padding: const EdgeInsets.fromLTRB(16, 4, 16, 0), children: [
          for (final k in communautes) LigneCommunaute(k, onVoir: widget.onCommunaute == null ? null : () => widget.onCommunaute!(k)),
        ]);
    }
  }
}

/// Champ « Rechercher sur Yann » : 48, surface, bord 1, rayon 12.
class ChampRecherche extends StatelessWidget {
  const ChampRecherche({super.key, required this.controller, required this.focus, this.actif = false, this.curseur = true, this.onChanged, this.onSubmitted, this.onEffacer});
  final TextEditingController controller;
  final FocusNode focus;
  final bool actif, curseur;
  final ValueChanged<String>? onChanged, onSubmitted;
  final VoidCallback? onEffacer;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final style = YannText.regular15.copyWith(color: c.texte);
    return Container(
      height: 48,
      padding: const EdgeInsets.only(left: 12),
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
      foregroundDecoration: BoxDecoration(border: Border.all(color: actif ? c.texte : c.bordure), borderRadius: BorderRadius.circular(12)),
      child: Row(children: [
        YannIcon(YannIcons.recherche, taille: 20, couleur: c.texte),
        const SizedBox(width: 8),
        Expanded(
          child: TextField(
            controller: controller,
            focusNode: focus,
            onChanged: onChanged,
            onSubmitted: onSubmitted,
            textInputAction: TextInputAction.search,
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
              hintText: 'Rechercher sur Yann',
              hintStyle: style.copyWith(color: c.texteSecondaire),
            ),
          ),
        ),
        ValueListenableBuilder(
          valueListenable: controller,
          builder: (context, v, _) => v.text.isEmpty
              ? const SizedBox()
              : Semantics(
                  button: true,
                  label: 'Effacer la recherche',
                  excludeSemantics: true,
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: onEffacer,
                    child: SizedBox.square(dimension: 44, child: Center(child: YannIcon(YannIcons.cercleCroix, taille: 18, couleur: c.texte))),
                  ),
                ),
        ),
      ]),
    );
  }
}

/// Catégories : trois onglets de 48, filet bas 1 ; actif : souligné 1 au-dessus du filet.
class CategoriesRecherche extends StatelessWidget {
  const CategoriesRecherche({super.key, required this.actif, required this.onChoisir});
  final CategorieRecherche actif;
  final ValueChanged<CategorieRecherche> onChoisir;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    const libelles = ['Publications', 'Personnes', 'Communautés'];
    return Container(
      height: 48,
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
      child: Row(children: [
        for (final k in CategorieRecherche.values)
          Expanded(
            child: Semantics(
              button: true,
              selected: k == actif,
              label: libelles[k.index],
              excludeSemantics: true,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => onChoisir(k),
                child: Container(
                  alignment: Alignment.center,
                  decoration: k == actif ? BoxDecoration(border: Border(bottom: BorderSide(color: c.texte))) : null,
                  child: Text(
                    libelles[k.index],
                    style: (k == actif ? YannText.semi13 : YannText.regular13).copyWith(color: k == actif ? c.texte : c.texteSecondaire),
                  ),
                ),
              ),
            ),
          ),
      ]),
    );
  }
}

/// Grille en trois colonnes (écart 3) : chaque tuile va dans la colonne la plus courte.
class GrilleExplorer extends StatelessWidget {
  const GrilleExplorer({super.key, required this.tuiles, this.onTuile});
  final List<TuileVue> tuiles;
  final void Function(TuileVue t)? onTuile;
  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, b) {
        final cote = (b.maxWidth - 6) / 3;
        final colonnes = [<TuileVue>[], <TuileVue>[], <TuileVue>[]];
        final hauteurs = [0.0, 0.0, 0.0];
        for (final t in tuiles) {
          var i = 0;
          for (var j = 1; j < 3; j++) {
            if (hauteurs[j] < hauteurs[i] - 0.5) i = j;
          }
          colonnes[i].add(t);
          hauteurs[i] += (t.haute ? 2 * cote + 3 : cote) + 3;
        }
        return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          for (var i = 0; i < 3; i++) ...[
            if (i > 0) const SizedBox(width: 3),
            SizedBox(
              width: cote,
              child: Column(children: [
                for (final (j, t) in colonnes[i].indexed) ...[
                  if (j > 0) const SizedBox(height: 3),
                  SizedBox(height: t.haute ? 2 * cote + 3 : cote, child: TuileExplorer(t, onTap: onTuile == null ? null : () => onTuile!(t))),
                ],
              ]),
            ),
          ],
        ]);
      });
}

class TuileExplorer extends StatelessWidget {
  const TuileExplorer(this.t, {super.key, this.onTap});
  final TuileVue t;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final texte = t.format == FormatTuile.memo;
    Widget? badge;
    if (t.format != FormatTuile.photo && !texte) {
      badge = Positioned(
        top: 7,
        right: 7,
        child: Container(
          height: 24,
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(color: YannColors.mediaNoir, borderRadius: BorderRadius.circular(4)),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            YannIcon(
              switch (t.format) { FormatTuile.video => YannIcons.lecture, FormatTuile.combine => YannIcons.calques, _ => YannIcons.copier },
              taille: 16,
              couleur: YannColors.mediaBlanc,
            ),
            if (t.format == FormatTuile.combine) ...[
              const SizedBox(width: 4),
              Text('Combiné', style: YannText.legende10Actif.copyWith(color: YannColors.mediaBlanc)),
            ],
          ]),
        ),
      );
    }
    return Semantics(
      button: true,
      label: switch (t.format) {
        FormatTuile.memo => 'Publication : ${t.extrait}',
        FormatTuile.video => 'Vidéo',
        FormatTuile.carrousel => 'Album',
        FormatTuile.combine => 'Combiné',
        FormatTuile.photo => 'Photo',
      },
      excludeSemantics: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(color: c.surface, image: texte || t.image == null ? null : DecorationImage(image: t.image!, fit: BoxFit.cover)),
          child: texte
              ? Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(t.extrait, maxLines: 4, overflow: TextOverflow.ellipsis, style: YannText.semi15.copyWith(height: 1.3, color: c.texte)),
                    const SizedBox(height: 9),
                    Text(t.auteur, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.regular10.copyWith(color: c.texteSecondaire)),
                  ]),
                )
              : Stack(children: [?badge]),
        ),
      ),
    );
  }
}

/// Chargement initial des publications : tuiles vides de 128, écart 3.
class SqueletteGrille extends StatelessWidget {
  const SqueletteGrille({super.key, this.rangees = 4});
  final int rangees;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      label: 'Chargement des résultats',
      child: LayoutBuilder(builder: (context, b) {
        final cote = (b.maxWidth - 6) / 3;
        return Padding(
          padding: const EdgeInsets.only(top: 3),
          child: Column(children: [
            for (var r = 0; r < rangees; r++) ...[
              if (r > 0) const SizedBox(height: 3),
              Row(children: [
                for (var i = 0; i < 3; i++) ...[
                  if (i > 0) const SizedBox(width: 3),
                  Container(width: cote, height: cote, color: c.surface),
                ],
              ]),
            ],
          ]),
        );
      }),
    );
  }
}

/// Ligne d'état de 54 : indicateur 18 (facultatif), écart 10, texte 12 gris.
class LigneStatut extends StatelessWidget {
  const LigneStatut(this.texte, {super.key, this.chargement = false});
  final String texte;
  final bool chargement;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      liveRegion: true,
      label: texte,
      excludeSemantics: true,
      child: SizedBox(
        height: 54,
        child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          if (chargement) ...[YannIcon(YannIcons.chargement, taille: 18, couleur: c.texte), const SizedBox(width: 10)],
          Text(texte, style: YannText.regular12.copyWith(color: c.texteSecondaire)),
        ]),
      ),
    );
  }
}

/// Échec du chargement des résultats : pictogramme 32, titre 17, « Réessayer ».
class EchecResultats extends StatelessWidget {
  const EchecResultats({super.key, this.onReessayer});
  final VoidCallback? onReessayer;
  @override
  Widget build(BuildContext context) => EtatResultats(
        icone: YannIcons.wifiCoupe,
        titre: 'Impossible de charger les résultats.',
        action: 'Réessayer',
        onAction: onReessayer,
      );
}

/// État centré dans une zone de 520 sous les catégories (30, échec).
class EtatResultats extends StatelessWidget {
  const EtatResultats({super.key, required this.icone, required this.titre, this.textes = const [], this.action, this.onAction, this.taille = 32, this.ecartTitre = 20});
  final YannIconData icone;
  final String titre;
  final List<String> textes;
  final String? action;
  final VoidCallback? onAction;
  final double taille, ecartTitre;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Align(
      alignment: Alignment.topCenter,
      child: SizedBox(
        height: 520,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            YannIcon(icone, taille: taille, couleur: c.texte),
            SizedBox(height: ecartTitre),
            Semantics(header: true, child: Text(titre, textAlign: TextAlign.center, style: YannText.titre17.copyWith(color: c.texte))),
            for (final t in textes) ...[
              const SizedBox(height: 8),
              Text(t, textAlign: TextAlign.center, style: YannText.regular13.copyWith(color: c.texteSecondaire)),
            ],
            if (action != null) ...[
              const SizedBox(height: 20),
              BoutonAction(action!, onTap: onAction),
            ],
          ]),
        ),
      ),
    );
  }
}

/// Bouton plein compact : 44, rayon 12, libellé 13 Semi Bold, largeur 160 au minimum.
class BoutonAction extends StatelessWidget {
  const BoutonAction(this.libelle, {super.key, this.onTap, this.secondaire = false, this.largeur = 160});
  final String libelle;
  final VoidCallback? onTap;
  final bool secondaire;
  final double largeur;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      button: true,
      label: libelle,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          height: 44,
          constraints: BoxConstraints(minWidth: largeur),
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(
            color: secondaire ? c.surface : c.actionFond,
            border: Border.all(color: secondaire ? c.bordure : c.actionFond),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Center(widthFactor: 1, child: Text(libelle, style: YannText.semi13.copyWith(color: secondaire ? c.texte : c.actionTexte))),
        ),
      ),
    );
  }
}

class _Invitation extends StatelessWidget {
  const _Invitation();
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(32, 70, 32, 0),
      child: Column(children: [
        YannIcon(YannIcons.recherche, taille: 28, couleur: c.texte),
        const SizedBox(height: 16),
        Text(
          'Trouvez des personnes, des publications et des communautés.',
          textAlign: TextAlign.center,
          style: YannText.regular15.copyWith(height: 21.8 / 15, color: c.texteSecondaire),
        ),
      ]),
    );
  }
}

class _Historique extends StatelessWidget {
  const _Historique({required this.historique, required this.onChoisir, required this.onRetirer, required this.onEffacer});
  final List<String> historique;
  final ValueChanged<String> onChoisir, onRetirer;
  final VoidCallback onEffacer;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 0), children: [
      SizedBox(
        height: 48,
        child: Row(children: [
          Expanded(child: Semantics(header: true, child: Text('Recherches récentes', style: YannText.semi16.copyWith(color: c.texte)))),
          Semantics(
            button: true,
            label: 'Effacer tout',
            excludeSemantics: true,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: onEffacer,
              child: SizedBox(height: 44, child: Center(child: Text('Effacer tout', style: YannText.regular13.copyWith(color: c.texteSecondaire)))),
            ),
          ),
        ]),
      ),
      for (final h in historique)
        SizedBox(
          height: 56,
          child: Row(children: [
            Expanded(
              child: Semantics(
                button: true,
                label: 'Rechercher $h',
                excludeSemantics: true,
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: () => onChoisir(h),
                  child: Row(children: [
                    YannIcon(YannIcons.historique, taille: 20, couleur: c.texte),
                    const SizedBox(width: 12),
                    Expanded(child: Text(h, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.regular15.copyWith(color: c.texte))),
                  ]),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Semantics(
              button: true,
              label: 'Supprimer la recherche $h',
              excludeSemantics: true,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => onRetirer(h),
                child: SizedBox.square(dimension: 44, child: Center(child: YannIcon(YannIcons.fermer, taille: 18, couleur: c.texte))),
              ),
            ),
          ]),
        ),
    ]);
  }
}

/// Résultat « Personne » (28) : 76, avatar 40, nom 14/20, pseudo · bio 12/18, suivi 108 × 44.
class LigneResultatPersonne extends StatelessWidget {
  const LigneResultatPersonne(this.p, {super.key, this.bouton = true, this.onSuivre, this.onOuvrir, this.libelleBouton, this.boutonPlein});
  /// Libellé et style imposés (mentions 07A : « Sélectionner », « Sélectionné »…).
  final String? libelleBouton;
  final bool? boutonPlein;
  final PersonneVue p;
  final bool bouton;
  final VoidCallback? onSuivre, onOuvrir;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final meta = YannText.meta12.copyWith(color: c.texteSecondaire);
    final (l, pl) = switch (p.suivi) {
      SuiviLigne.suivre => ('Suivre', true),
      SuiviLigne.abonne => ('Abonné', false),
      SuiviLigne.demander => ('Demander', true),
      SuiviLigne.demande => ('Demandé', false),
    };
    final libelle = libelleBouton ?? l;
    final plein = boutonPlein ?? pl;
    return Container(
      height: 76,
      foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
      child: Row(children: [
        Expanded(
          child: Semantics(
            button: true,
            label: '${p.nom}, @${p.pseudo}',
            excludeSemantics: true,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: onOuvrir,
              child: Row(children: [
                AvatarYann(taille: 40, image: p.avatar, initiales: p.initiales, styleInitiales: YannText.medium13),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                    SizedBox(
                      height: 20,
                      child: Row(children: [
                        // Badge calé à droite de la zone d'identité (Figma).
                        Expanded(child: Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi14.copyWith(height: 20 / 14, color: c.texte))),
                        if (p.officiel) ...[
                          const SizedBox(width: 6),
                          const SizedBox.square(dimension: 18, child: Center(child: Pictogramme(picBadgeOfficiel, taille: Size(17, 17)))),
                        ],
                      ]),
                    ),
                    const SizedBox(height: 4),
                    SizedBox(
                      height: 18,
                      child: Row(children: [
                        Text('@${p.pseudo}', maxLines: 1, style: meta),
                        const SizedBox(width: 6),
                        Text('·', style: meta),
                        const SizedBox(width: 6),
                        Flexible(child: Text(p.contexte, maxLines: 1, softWrap: false, overflow: TextOverflow.clip, style: meta)),
                      ]),
                    ),
                  ]),
                ),
              ]),
            ),
          ),
        ),
        if (bouton) ...[
          const SizedBox(width: 8),
          Semantics(
            button: true,
            label: '$libelle ${p.nom}',
            excludeSemantics: true,
            child: GestureDetector(
              onTap: onSuivre,
              child: Container(
                width: 108,
                height: 44,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: plein ? c.actionFond : c.surface,
                  border: Border.all(color: plein ? c.actionFond : c.bordure),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(libelle, style: (plein ? YannText.semi13 : YannText.semi15).copyWith(color: plein ? c.actionTexte : c.texte)),
              ),
            ),
          ),
        ],
      ]),
    );
  }
}

/// Résultat « Communauté » (29) : avatar 48, nom 14/18 (2 lignes), type, description 12/17, membres, « Voir ».
class LigneCommunaute extends StatelessWidget {
  const LigneCommunaute(this.k, {super.key, this.onVoir});
  final CommunauteVue k;
  final VoidCallback? onVoir;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final petit = YannText.regular11h16.copyWith(color: c.texteSecondaire);
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 16),
      foregroundDecoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        AvatarYann(taille: 48, image: k.image, initiales: k.nom.isEmpty ? '' : k.nom[0].toUpperCase(), bord: Colors.transparent),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(k.nom, maxLines: 2, overflow: TextOverflow.ellipsis, style: YannText.semi14Serre.copyWith(color: c.texte)),
            const SizedBox(height: 3),
            Text('Communauté publique', style: petit),
            if (k.description.isNotEmpty) ...[
              const SizedBox(height: 3),
              Text(k.description, maxLines: 2, overflow: TextOverflow.ellipsis, style: YannText.regular12.copyWith(height: 17 / 12, color: c.texteSecondaire)),
            ],
            if (k.membres.isNotEmpty) ...[
              const SizedBox(height: 3),
              // Sans description, le nombre de membres prend le style de la description (Figma 29).
              Text(k.membres, style: k.description.isEmpty ? YannText.regular12.copyWith(height: 17 / 12, color: c.texteSecondaire) : petit),
            ],
          ]),
        ),
        const SizedBox(width: 12),
        BoutonAction('Voir', largeur: 64, onTap: onVoir),
      ]),
    );
  }
}

/// Liste en chargement (28, 29) : rangées de [hauteur], écart 24 ; avatar 48, trois barres, action 80 × 44.
class SqueletteListe extends StatelessWidget {
  const SqueletteListe({super.key, required this.hauteur, this.rangees = 5});
  final double hauteur;
  final int rangees;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    Widget barre(double l, double h) => Container(width: l, height: h, decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(4)));
    return Semantics(
      label: 'Chargement des résultats',
      child: ListView(padding: const EdgeInsets.fromLTRB(16, 16, 16, 0), physics: const NeverScrollableScrollPhysics(), children: [
        for (var r = 0; r < rangees; r++) ...[
          if (r > 0) const SizedBox(height: 24),
          SizedBox(
            height: hauteur,
            child: Row(children: [
              Container(width: 48, height: 48, decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle)),
              const SizedBox(width: 12),
              Expanded(
                child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                  barre(140, 14),
                  const SizedBox(height: 9),
                  barre(104, 10),
                  const SizedBox(height: 9),
                  barre(206, 10),
                ]),
              ),
              const SizedBox(width: 12),
              Container(width: 80, height: 44, decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12))),
            ]),
          ),
        ],
      ]),
    );
  }
}

/// Aucun résultat (30) : zone de 500, loupe 30, titre 20/29, message et conseil 14/20,3, « Modifier la recherche ».
class AucunResultat extends StatelessWidget {
  const AucunResultat({super.key, required this.message, this.onModifier});
  final String message;
  final VoidCallback? onModifier;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final texte = YannText.menu14.copyWith(color: c.texteSecondaire);
    return Align(
      alignment: Alignment.topCenter,
      child: SizedBox(
        height: 500,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 32),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            YannIcon(YannIcons.recherche, taille: 30, couleur: c.texte),
            const SizedBox(height: 16),
            Semantics(header: true, child: Text('Aucun résultat', textAlign: TextAlign.center, style: YannText.titre20.copyWith(color: c.texte))),
            const SizedBox(height: 16),
            Text(message, textAlign: TextAlign.center, style: texte),
            const SizedBox(height: 16),
            Text('Essayez un autre mot ou vérifiez l’orthographe.', textAlign: TextAlign.center, style: texte),
            const SizedBox(height: 16),
            BoutonAction('Modifier la recherche', largeur: 224, onTap: onModifier),
          ]),
        ),
      ),
    );
  }
}
