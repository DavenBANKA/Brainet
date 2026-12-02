// Création d'un groupe privé (section 46) et d'une communauté (section 54),
// au même niveau que le web : étapes, validation, membres, règles, revue,
// progression, succès et échec avec saisie conservée.
import 'dart:async';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';
import '../groups.dart' show GroupScreen;
import 'communautes.dart' show CarteRegle;
import 'conversation.dart';
import 'groupes.dart';
import 'messages_screen.dart';
import 'nouveau_message.dart';
import 'pieces_jointes.dart';

/// Nombre maximal de membres choisis à la création d'un groupe (en plus de vous).
const limiteMembresGroupe = 50;

/// Catégories proposées pour une communauté (même liste que le web).
const categoriesCommunaute = [
  'Photographie',
  'Création',
  'Art et design',
  'Musique',
  'Cinéma',
  'Lecture et écriture',
  'Voyage',
  'Cuisine',
  'Sport',
  'Technologie',
  'Éducation',
  'Entrepreneuriat',
  'Culture',
  'Société',
  'Autre',
];

/// Champ éditable au style « Champ » des messages : libellé 13/500, zone 52 (ou plus), erreur rouge.
class ChampSaisie extends StatelessWidget {
  const ChampSaisie({
    super.key,
    required this.libelle,
    required this.controleur,
    this.indication = '',
    this.lignes = 1,
    this.erreur,
    this.aide,
    this.longueurMax,
    this.prefixe,
    this.onChanged,
  });
  final String libelle, indication;
  final TextEditingController controleur;
  final int lignes;
  final String? erreur;

  /// Information secondaire sous le champ (« ✓ Identifiant disponible »).
  final String? aide;
  final int? longueurMax;
  final String? prefixe;
  final ValueChanged<String>? onChanged;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final style = YannText.regular15.copyWith(color: c.texte);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(libelle, style: YannText.medium13.copyWith(color: c.texte)),
      const SizedBox(height: 8),
      Container(
        constraints: BoxConstraints(minHeight: lignes > 1 ? 52.0 + 20 * (lignes - 1) : 52),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
        foregroundDecoration: BoxDecoration(
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: erreur != null ? YannColors.dangerPlein : c.bordure),
        ),
        child: TextField(
          controller: controleur,
          minLines: lignes,
          maxLines: lignes == 1 ? 1 : lignes + 3,
          maxLength: longueurMax,
          onChanged: onChanged,
          style: style,
          cursorColor: c.texte,
          textCapitalization: prefixe == null ? TextCapitalization.sentences : TextCapitalization.none,
          decoration: InputDecoration(isCollapsed: true, contentPadding: EdgeInsets.zero, filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none, disabledBorder: InputBorder.none, hintText: indication, hintStyle: style.copyWith(color: c.texteSecondaire)).copyWith(
            counterText: '',
            prefixText: prefixe,
            prefixStyle: style.copyWith(color: c.texteSecondaire),
          ),
        ),
      ),
      if (erreur != null) ...[
        const SizedBox(height: 8),
        Text(erreur!, style: YannText.apercu12.copyWith(height: 1.5, color: rougeMessages(context))),
      ] else if (aide != null) ...[
        const SizedBox(height: 8),
        Text(aide!, style: YannText.apercu12.copyWith(height: 1.5, color: c.texteSecondaire)),
      ],
    ]);
  }
}

/// Image choisie (pas encore envoyée) : octets, nom, type.
class ImageChoisie {
  const ImageChoisie(this.octets, this.nom, this.type);
  final Uint8List octets;
  final String nom;
  final String? type;
}

Future<ImageChoisie?> choisirImage() async {
  final f = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 2048);
  if (f == null) return null;
  return ImageChoisie(await f.readAsBytes(), f.name, f.mimeType);
}

/// Aperçu d'image (arrondi 8) ou zone vide avec invitation.
class ApercuImageEspace extends StatelessWidget {
  const ApercuImageEspace({super.key, this.image, required this.hauteur, this.onTap});
  final ImageChoisie? image;
  final double hauteur;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return GestureDetector(
      onTap: onTap,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(8),
        child: image != null
            ? Image.memory(image!.octets, height: hauteur, width: double.infinity, fit: BoxFit.cover)
            : Container(
                height: hauteur,
                color: c.surface,
                alignment: Alignment.center,
                child: YannIcon(YannIcons.appareilPhoto, taille: 28, couleur: c.texteSecondaire),
              ),
      ),
    );
  }
}

/// Personne venant de l'API (abonnements ou recherche).
PersonneVue personneDe(Map<String, dynamic> m) {
  final nom = displayName(m).trim().isEmpty ? '${m['name'] ?? m['username'] ?? 'Membre'}' : displayName(m);
  final pseudo = '${m['username'] ?? m['settings']?['username'] ?? ''}';
  final mots = nom.split(RegExp(r'\s+')).where((w) => w.isNotEmpty).toList();
  final initiales = mots.take(2).map((w) => w[0].toUpperCase()).join();
  return PersonneVue(
    id: '${m['id'] ?? m['uid'] ?? m['following_id'] ?? ''}',
    nom: nom,
    pseudo: pseudo.isEmpty ? '' : '@$pseudo',
    initiales: initiales,
    avatar: null,
  );
}

/// Puces des personnes choisies (retrait au toucher), sur plusieurs lignes.
class PucesRetirables extends StatelessWidget {
  const PucesRetirables(this.personnes, {super.key, this.onRetirer});
  final List<PersonneVue> personnes;
  final ValueChanged<PersonneVue>? onRetirer;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Wrap(spacing: 8, runSpacing: 8, children: [
      for (final p in personnes)
        Semantics(
          button: true,
          label: 'Retirer ${p.nom}',
          child: GestureDetector(
            onTap: onRetirer == null ? null : () => onRetirer!(p),
            child: Container(
              height: 40,
              padding: const EdgeInsets.fromLTRB(8, 8, 4, 8),
              decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                AvatarYann(taille: 24, image: p.avatar, initiales: p.initiales, styleInitiales: YannText.medium13.copyWith(fontSize: 10)),
                const SizedBox(width: 6),
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 140),
                  child: Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.regular11h16.copyWith(color: c.texte)),
                ),
                const SizedBox(width: 4),
                YannIcon(YannIcons.fermer, taille: 16, couleur: c.texteSecondaire),
              ]),
            ),
          ),
        ),
    ]);
  }
}

/// Recherche de personnes : abonnements par défaut, recherche si saisie.
mixin _ChoixPersonnes<T extends StatefulWidget> on State<T> {
  final recherche = TextEditingController();
  List<PersonneVue> suivis = [];
  List<PersonneVue>? resultats;
  bool chargementPersonnes = true;
  String? erreurPersonnes;
  Timer? _attente;

  Future<void> chargerSuivis() async {
    final s = SessionScope.of(context);
    try {
      final data = await s.api.get('/api/social/profile/${s.id}/following');
      final liste = rows(data).map((m) => personneDe(Map<String, dynamic>.from(m['profile'] is Map ? m['profile'] : (m['following'] is Map ? m['following'] : m)))).where((p) => p.id.isNotEmpty && p.id != s.id).toList();
      if (mounted) setState(() => (suivis = liste, chargementPersonnes = false));
    } catch (e) {
      if (mounted) setState(() => (erreurPersonnes = 'Vos abonnements n’ont pas pu être chargés.', chargementPersonnes = false));
    }
  }

  void rechercher(String q) {
    _attente?.cancel();
    if (q.trim().isEmpty) {
      setState(() => resultats = null);
      return;
    }
    _attente = Timer(const Duration(milliseconds: 300), () async {
      final s = SessionScope.of(context);
      try {
        final data = await s.api.get('/api/social/search/users', {'q': q.trim()});
        final liste = rows(data)
            .where((p) => p['type'] != 'community' && p['type'] != 'group' && '${p['id']}' != s.id)
            .map((m) => personneDe(Map<String, dynamic>.from(m)))
            .toList();
        if (mounted && recherche.text.trim() == q.trim()) setState(() => resultats = liste);
      } catch (_) {
        if (mounted) setState(() => resultats = const []);
      }
    });
  }

  @override
  void dispose() {
    _attente?.cancel();
    recherche.dispose();
    super.dispose();
  }
}

/// Confirmation d'abandon (saisie non enregistrée).
Future<bool> confirmerAbandon(BuildContext context, String texte) async {
  final r = await showModalBottomSheet<bool>(
    context: context,
    backgroundColor: Colors.transparent,
    builder: (context) => DialogueBas(
      titre: 'Abandonner la création ?',
      texte: texte,
      texteSuite: 'Annuler permet de reprendre la création avec les valeurs saisies.',
      principal: 'Abandonner',
      danger: true,
      onPrincipal: () => Navigator.pop(context, true),
      onAnnuler: () => Navigator.pop(context, false),
    ),
  );
  return r ?? false;
}

// ---------------------------------------------------------------------------
// Groupe privé (section 46) : 1 · Informations, 2 · Membres, création, succès.

enum _EtatCreation { saisie, creation, succes, echec }

class ParcoursCreationGroupe extends StatefulWidget {
  const ParcoursCreationGroupe({super.key});
  @override
  State<ParcoursCreationGroupe> createState() => _ParcoursCreationGroupeState();
}

class _ParcoursCreationGroupeState extends State<ParcoursCreationGroupe> with _ChoixPersonnes<ParcoursCreationGroupe> {
  final nom = TextEditingController();
  final description = TextEditingController();
  ImageChoisie? image;
  int etape = 0;
  _EtatCreation etat = _EtatCreation.saisie;
  final choisis = <PersonneVue>[];
  String? erreurNom;
  double progression = 0;
  Map<String, dynamic>? groupe;
  List<String> nonAjoutes = [];

  bool get _modifie => nom.text.trim().isNotEmpty || description.text.trim().isNotEmpty || image != null || choisis.isNotEmpty;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (chargementPersonnes && erreurPersonnes == null && suivis.isEmpty) chargerSuivis();
  }

  @override
  void dispose() {
    nom.dispose();
    description.dispose();
    super.dispose();
  }

  Future<void> _retour() async {
    if (etat == _EtatCreation.creation) return;
    if (etat == _EtatCreation.succes) return Navigator.pop(context, groupe);
    if (etape == 1) return setState(() => etape = 0);
    if (!_modifie || await confirmerAbandon(context, 'Le nom, la description, l’image et la sélection seront abandonnés.')) {
      if (mounted) Navigator.pop(context);
    }
  }

  void _suivant() {
    final n = nom.text.trim();
    setState(() => erreurNom = n.length < 2 ? 'Indiquez un nom d’au moins 2 caractères.' : n.length > 80 ? '80 caractères maximum.' : null);
    if (erreurNom == null) setState(() => etape = 1);
  }

  void _basculer(PersonneVue p) {
    setState(() {
      final i = choisis.indexWhere((x) => x.id == p.id);
      if (i >= 0) {
        choisis.removeAt(i);
      } else if (choisis.length < limiteMembresGroupe) {
        choisis.add(p);
      }
    });
  }

  Future<void> _creer() async {
    final s = SessionScope.of(context);
    setState(() => (etat = _EtatCreation.creation, progression = 0.1));
    try {
      // Reprise après échec : le groupe déjà créé n'est pas recréé.
      groupe ??= Map<String, dynamic>.from(await s.api.post('/api/students/${s.id}/private-groups', {
        'name': nom.text.trim(),
        'description': description.text.trim(),
      }));
      final id = '${groupe!['id']}';
      if (mounted) setState(() => progression = 0.4);
      if (image != null) {
        final r = await s.api.upload(image!.octets, image!.nom, mime: image!.type);
        await s.api.patch('/api/groups/$id', {'avatarUrl': r['url'], 'coverUrl': r['url']});
        groupe!['avatar_url'] = r['url'];
      }
      if (mounted) setState(() => progression = 0.6);
      nonAjoutes = [];
      for (final (i, p) in choisis.indexed) {
        try {
          await s.api.post('/api/groups/$id/members', {'memberId': p.id});
        } catch (_) {
          nonAjoutes.add(p.nom);
        }
        if (mounted) setState(() => progression = 0.6 + 0.4 * (i + 1) / choisis.length);
      }
      if (mounted) setState(() => (etat = _EtatCreation.succes, progression = 1));
    } catch (_) {
      if (mounted) setState(() => etat = _EtatCreation.echec);
    }
  }

  @override
  Widget build(BuildContext context) {
    final page = switch ((etat, etape)) {
      (_EtatCreation.succes, _) => _succes(),
      (_, 0) => _informations(),
      _ => _membres(),
    };
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (pop, _) {
        if (!pop) _retour();
      },
      child: Scaffold(backgroundColor: YannColors.of(context).fond, body: page),
    );
  }

  Widget _informations() => EcranPieceJointe(
        titre: 'Créer un groupe',
        sousTitre: nom.text.trim().isEmpty ? '1 · Informations' : nom.text.trim(),
        fermer: false,
        onRetour: _retour,
        enfants: [
          const InfoTexte('Étape 1 sur 2 · Informations', petit: true),
          ApercuImageEspace(image: image, hauteur: 156, onTap: _image),
          LigneAction(image == null ? 'Ajouter une image' : 'Modifier l’image', YannIcons.appareilPhoto, info: 'Facultatif', onTap: _image),
          if (image != null) LigneAction('Retirer l’image', YannIcons.poubelle, onTap: () => setState(() => image = null)),
          ChampSaisie(libelle: 'Nom du groupe', controleur: nom, indication: 'Ex. Créateurs du week-end', erreur: erreurNom, longueurMax: 80, onChanged: (_) => setState(() => erreurNom = null)),
          ChampSaisie(libelle: 'Description (facultatif)', controleur: description, indication: 'Un espace privé pour partager nos idées et références.', lignes: 2, longueurMax: 1000),
          InfoTexte('Vous serez responsable du groupe. ${SessionScope.of(context).name} · @${SessionScope.of(context).username}'),
          const EncadreInfo('Un groupe privé n’est visible que par ses membres. Seuls les responsables peuvent y ajouter des personnes.'),
        ],
        pied: BoutonInverse('Suivant', onTap: _suivant),
      );

  Future<void> _image() async {
    final i = await choisirImage();
    if (i != null && mounted) setState(() => image = i);
  }

  Widget _membres() {
    final c = YannColors.of(context);
    final creation = etat == _EtatCreation.creation;
    final liste = resultats ?? suivis;
    final limite = choisis.length >= limiteMembresGroupe;
    final n = choisis.length;
    return EcranPieceJointe(
      titre: 'Ajouter des membres',
      sousTitre: nom.text.trim(),
      fermer: false,
      onRetour: _retour,
      enfants: [
        const InfoTexte('Étape 2 sur 2 · Membres', petit: true),
        if (creation) Progression(libelle: 'Création du groupe…', valeur: progression),
        if (etat == _EtatCreation.echec)
          EncadreInfo(
            groupe == null
                ? 'Le groupe n’a pas pu être créé. Vos informations et votre sélection sont conservées.'
                : 'Le groupe a été créé, mais la configuration n’a pas pu être terminée. Réessayez pour la compléter.',
            erreur: true,
          ),
        if (limite) const EncadreInfo('Vous avez atteint la limite de membres pour ce groupe. Retirez une personne pour continuer.'),
        ChampSaisie(libelle: 'Rechercher une personne', controleur: recherche, indication: 'Nom ou pseudo', onChanged: rechercher),
        if (n > 0) PucesRetirables(choisis, onRetirer: creation ? null : _basculer),
        InfoTexte(n == 0 ? 'Aucun membre sélectionné' : '$n personne${n > 1 ? 's' : ''} sélectionnée${n > 1 ? 's' : ''} · ${n + 1} membres avec vous'),
        if (chargementPersonnes && resultats == null)
          SizedBox(height: 120, child: Center(child: CircularProgressIndicator(color: c.texte, strokeWidth: 2)))
        else if (erreurPersonnes != null && resultats == null)
          EncadreInfo(erreurPersonnes!, erreur: true)
        else if (liste.isEmpty)
          resultats != null
              ? const VideCompact(icone: YannIcons.recherche, titre: 'Aucun résultat', texte: 'Essayez un autre nom ou pseudo.')
              : const VideCompact(icone: YannIcons.personnes, titre: 'Aucun abonnement', texte: 'Recherchez une personne par son nom ou son pseudo.')
        else ...[
          TitreBloc(resultats != null ? 'Résultats' : 'Comptes suivis'),
          Column(children: [
            for (final (i, p) in liste.indexed) ...[
              if (i > 0) const SizedBox(height: 16),
              Opacity(
                opacity: limite && !choisis.any((x) => x.id == p.id) ? 0.4 : 1,
                child: SelecteurPersonne(p, choisi: choisis.any((x) => x.id == p.id), onTap: creation ? null : () => _basculer(p)),
              ),
            ],
          ]),
        ],
        if (n == 0) const InfoTexte('Sélectionnez au moins une personne pour créer votre groupe.'),
      ],
      pied: BoutonInverse(
        creation ? 'Création en cours…' : etat == _EtatCreation.echec ? 'Réessayer' : 'Créer le groupe',
        actif: !creation && n > 0,
        onTap: _creer,
      ),
    );
  }

  Widget _succes() {
    final s = SessionScope.of(context);
    final g = groupe!;
    final n = choisis.length - nonAjoutes.length;
    final noms = choisis.where((p) => !nonAjoutes.contains(p.nom)).map((p) => p.nom).toList();
    final texteNoms = noms.isEmpty ? '' : noms.length == 1 ? ' ${noms.first} en fait partie.' : ' ${noms.sublist(0, noms.length - 1).join(', ')} et ${noms.last} en font partie.';
    return EcranPieceJointe(
      titre: 'Groupe créé',
      sousTitre: nom.text.trim(),
      fermer: false,
      onRetour: () => Navigator.pop(context, g),
      enfants: [
        if (image != null) ApercuImageEspace(image: image, hauteur: 156),
        TitreBloc(nom.text.trim()),
        InfoTexte('${n + 1} membre${n > 0 ? 's' : ''} · Groupe privé'),
        EncadreInfo('Votre groupe a été créé.$texteNoms'),
        if (nonAjoutes.isNotEmpty) EncadreInfo('Ces personnes n’ont pas pu être ajoutées : ${nonAjoutes.join(', ')}. Vous pourrez les inviter depuis les informations du groupe.', erreur: true),
        Column(children: [
          SelecteurPersonne(
            PersonneVue(id: s.id, nom: s.name, pseudo: '@${s.username}', initiales: _initiales(s.name)),
            fin: const RoleMembre('Responsable'),
          ),
          for (final p in choisis.where((p) => !nonAjoutes.contains(p.nom))) ...[
            const SizedBox(height: 16),
            SelecteurPersonne(p, fin: const RoleMembre('Membre')),
          ],
        ]),
      ],
      pied: BoutonInverse(
        'Ouvrir le groupe',
        onTap: () => Navigator.pushReplacement(context, MaterialPageRoute<void>(builder: (_) => GroupScreen(group: {...g, 'name': nom.text.trim()}))),
      ),
    );
  }
}

String _initiales(String nom) => nom.split(RegExp(r'\s+')).where((w) => w.isNotEmpty).take(2).map((w) => w[0].toUpperCase()).join();

// ---------------------------------------------------------------------------
// Communauté (section 54) : 1 · Identité, 2 · Visibilité, 3 · Règles, 4 · Revue.

/// Identifiant proposé à partir du nom : minuscules, sans accents, points.
String identifiantDepuis(String nom) {
  const accents = {'à': 'a', 'â': 'a', 'ä': 'a', 'á': 'a', 'ã': 'a', 'ç': 'c', 'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'î': 'i', 'ï': 'i', 'í': 'i', 'ô': 'o', 'ö': 'o', 'ó': 'o', 'õ': 'o', 'ù': 'u', 'û': 'u', 'ü': 'u', 'ú': 'u', 'ÿ': 'y', 'ñ': 'n', 'œ': 'oe', 'æ': 'ae'};
  final b = StringBuffer();
  for (final ch in nom.toLowerCase().split('')) {
    b.write(accents[ch] ?? ch);
  }
  final s = b.toString().replaceAll(RegExp(r'[^a-z0-9]+'), '.').replaceAll(RegExp(r'^\.+|\.+$'), '');
  return s.length > 40 ? s.substring(0, 40).replaceAll(RegExp(r'\.+$'), '') : s;
}

final _formatIdentifiant = RegExp(r'^[a-z0-9._-]{3,40}$');

class _Regle {
  _Regle(String titre, String description)
      : titre = TextEditingController(text: titre),
        description = TextEditingController(text: description);
  final TextEditingController titre, description;
  String get texte => description.text.trim().isEmpty ? titre.text.trim() : '${titre.text.trim()} — ${description.text.trim()}';
  void dispose() {
    titre.dispose();
    description.dispose();
  }
}

enum Adhesion { ouverte, surDemande }

class ParcoursCreationCommunaute extends StatefulWidget {
  const ParcoursCreationCommunaute({super.key});
  @override
  State<ParcoursCreationCommunaute> createState() => _ParcoursCreationCommunauteState();
}

class _ParcoursCreationCommunauteState extends State<ParcoursCreationCommunaute> {
  final nom = TextEditingController();
  final identifiant = TextEditingController();
  final description = TextEditingController();
  String? categorie;
  ImageChoisie? image;
  bool identifiantManuel = false;
  int etape = 0;
  Adhesion adhesion = Adhesion.ouverte;
  final regles = <_Regle>[
    _Regle('Respecter chaque regard', 'Échangez avec bienveillance, sans attaques personnelles.'),
    _Regle('Partager vos propres créations', 'Créditez les sources et respectez les droits des auteurs.'),
  ];
  _EtatCreation etat = _EtatCreation.saisie;
  String? erreurNom, erreurIdentifiant, erreurDescription, erreurRegles;
  bool identifiantIndisponible = false;
  double progression = 0;
  Map<String, dynamic>? communaute;

  @override
  void dispose() {
    nom.dispose();
    identifiant.dispose();
    description.dispose();
    for (final r in regles) {
      r.dispose();
    }
    super.dispose();
  }

  String get _id => identifiant.text.trim().toLowerCase().replaceFirst(RegExp(r'^@'), '');

  bool get _modifie => nom.text.trim().isNotEmpty || description.text.trim().isNotEmpty || image != null || categorie != null;

  Future<void> _retour() async {
    if (etat == _EtatCreation.creation) return;
    if (etat == _EtatCreation.succes) return Navigator.pop(context, communaute);
    if (etape > 0) return setState(() => etape--);
    if (!_modifie || await confirmerAbandon(context, 'Les informations saisies et les règles seront abandonnées.')) {
      if (mounted) Navigator.pop(context);
    }
  }

  bool _validerIdentite() {
    final n = nom.text.trim();
    setState(() {
      erreurNom = n.length < 2 ? 'Vérifiez le nom de la communauté (2 caractères minimum).' : n.length > 80 ? '80 caractères maximum.' : null;
      erreurIdentifiant = identifiantIndisponible
          ? 'Cet identifiant n’est pas disponible. Choisissez-en un autre.'
          : !_formatIdentifiant.hasMatch(_id)
              ? 'Identifiant invalide : 3 à 40 caractères (lettres, chiffres, . _ -).'
              : null;
      erreurDescription = description.text.trim().isEmpty ? 'Décrivez la communauté en quelques mots.' : null;
    });
    return erreurNom == null && erreurIdentifiant == null && erreurDescription == null && categorie != null;
  }

  bool _validerRegles() {
    final vides = regles.any((r) => r.titre.text.trim().isEmpty);
    setState(() => erreurRegles = regles.isEmpty
        ? 'Ajoutez au moins une règle.'
        : vides
            ? 'Chaque règle doit avoir un titre.'
            : regles.length > 30
                ? '30 règles au plus.'
                : null);
    return erreurRegles == null;
  }

  void _suivant() {
    if (etape == 0 && !_validerIdentite()) return;
    if (etape == 2 && !_validerRegles()) return;
    if (etape < 3) setState(() => etape++);
  }

  Future<void> _creer() async {
    final s = SessionScope.of(context);
    setState(() => (etat = _EtatCreation.creation, progression = 0.1));
    try {
      communaute ??= Map<String, dynamic>.from(await s.api.post('/api/students/${s.id}/communities', {
        'name': nom.text.trim(),
        'description': description.text.trim(),
      }));
      final id = '${communaute!['id']}';
      if (mounted) setState(() => progression = 0.4);
      String? url;
      if (image != null) {
        url = '${(await s.api.upload(image!.octets, image!.nom, mime: image!.type))['url']}';
      }
      if (mounted) setState(() => progression = 0.7);
      try {
        await s.api.patch('/api/groups/$id', {
          'name': nom.text.trim(),
          'description': description.text.trim(),
          'handle': _id,
          'category': categorie,
          'joinPolicy': adhesion == Adhesion.ouverte ? 'open' : 'approval',
          'rules': [for (final r in regles) r.texte],
          'avatarUrl': ?url,
          'coverUrl': ?url,
        });
      } on ApiException catch (e) {
        if (e.status == 409) {
          // Identifiant pris : retour à l'étape 1, la communauté créée sera complétée à la reprise.
          if (mounted) {
            setState(() {
              identifiantIndisponible = true;
              etat = _EtatCreation.saisie;
              etape = 0;
            });
            _validerIdentite();
          }
          return;
        }
        rethrow;
      }
      communaute!['avatar_url'] = url;
      if (mounted) setState(() => (etat = _EtatCreation.succes, progression = 1));
    } catch (_) {
      if (mounted) setState(() => etat = _EtatCreation.echec);
    }
  }

  @override
  Widget build(BuildContext context) => PopScope(
        canPop: false,
        onPopInvokedWithResult: (pop, _) {
          if (!pop) _retour();
        },
        child: Scaffold(backgroundColor: YannColors.of(context).fond, body: etat == _EtatCreation.succes ? _succes() : _etape()),
      );

  static const _etapes = ['Identité', 'Visibilité', 'Règles', 'Revue'];

  Widget _etape() {
    final creation = etat == _EtatCreation.creation;
    final derniere = etape == 3;
    final enfants = <Widget>[
      InfoTexte('Étape ${etape + 1} sur 4 · ${_etapes[etape]}', petit: true),
      if (creation) Progression(libelle: 'Création de votre communauté…', valeur: progression),
      if (etat == _EtatCreation.echec) const EncadreInfo('La communauté n’a pas pu être créée. Vos informations et vos règles sont conservées.', erreur: true),
      ...switch (etape) {
        0 => _identite(),
        1 => _visibilite(),
        2 => _regles(),
        _ => _revue(),
      },
    ];
    final pret = etape != 0 || (nom.text.trim().isNotEmpty && identifiant.text.trim().isNotEmpty && categorie != null && description.text.trim().isNotEmpty);
    return EcranPieceJointe(
      titre: 'Créer une communauté',
      fermer: false,
      onRetour: _retour,
      enfants: enfants,
      pied: derniere
          ? BoutonInverse(creation ? 'Chargement…' : etat == _EtatCreation.echec ? 'Réessayer' : 'Créer la communauté', actif: !creation, onTap: _creer)
          : Row(children: [
              if (etape > 0) ...[Expanded(flex: 2, child: BoutonContour('Précédent', onTap: () => setState(() => etape--))), const SizedBox(width: 8)],
              Expanded(flex: 3, child: BoutonInverse('Suivant', actif: pret && !(etape == 0 && identifiantIndisponible && erreurIdentifiant != null), onTap: _suivant)),
            ]),
    );
  }

  List<Widget> _identite() {
    final id = _id;
    final formatOk = _formatIdentifiant.hasMatch(id);
    return [
      ApercuImageEspace(image: image, hauteur: 120, onTap: _image),
      LigneAction(image == null ? 'Ajouter une image' : 'Modifier l’image', YannIcons.appareilPhoto, info: 'Image et couverture · Facultatives', onTap: _image),
      if (image != null) LigneAction('Retirer l’image', YannIcons.poubelle, onTap: () => setState(() => image = null)),
      ChampSaisie(
        libelle: 'Nom de la communauté',
        controleur: nom,
        indication: 'Ex. La Fabrique des idées',
        erreur: erreurNom,
        longueurMax: 80,
        onChanged: (v) => setState(() {
          erreurNom = null;
          if (!identifiantManuel) {
            identifiant.text = identifiantDepuis(v);
            identifiantIndisponible = false;
            erreurIdentifiant = null;
          }
        }),
      ),
      ChampSaisie(
        libelle: 'Identifiant unique',
        controleur: identifiant,
        prefixe: '@',
        indication: 'nom.de.la.communaute',
        erreur: erreurIdentifiant,
        aide: id.isEmpty ? 'Lettres, chiffres, points, tirets. Il identifie la communauté dans les liens.' : formatOk ? 'yann · @$id' : null,
        longueurMax: 40,
        onChanged: (_) => setState(() {
          identifiantManuel = true;
          identifiantIndisponible = false;
          erreurIdentifiant = null;
        }),
      ),
      ChampSaisie(libelle: 'Description', controleur: description, indication: 'Un lieu pour partager nos essais et nos projets.', lignes: 2, erreur: erreurDescription, longueurMax: 1000, onChanged: (_) => setState(() => erreurDescription = null)),
      _Categorie(valeur: categorie, onChoisir: (v) => setState(() => categorie = v)),
      InfoTexte('Responsable : ${SessionScope.of(context).name} · @${SessionScope.of(context).username}'),
    ];
  }

  Future<void> _image() async {
    final i = await choisirImage();
    if (i != null && mounted) setState(() => image = i);
  }

  List<Widget> _visibilite() => [
        const TitreBloc('Qui peut rejoindre ?'),
        const InfoTexte('La communauté sera publique : elle apparaît dans la découverte.'),
        LigneAction('Publique · Adhésion ouverte', adhesion == Adhesion.ouverte ? YannIcons.cercleCoche : YannIcons.cercle,
            info: 'Visible à tous. Tout le monde peut la rejoindre.', onTap: () => setState(() => adhesion = Adhesion.ouverte)),
        LigneAction('Publique · Adhésion sur demande', adhesion == Adhesion.surDemande ? YannIcons.cercleCoche : YannIcons.cercle,
            info: 'Visible à tous. L’adhésion doit être approuvée.', onTap: () => setState(() => adhesion = Adhesion.surDemande)),
        const EncadreInfo('Vous pourrez modifier ce choix dans les paramètres de la communauté.'),
      ];

  void _deplacer(int i, int d) => setState(() {
        final r = regles.removeAt(i);
        regles.insert(i + d, r);
      });

  List<Widget> _regles() {
    final c = YannColors.of(context);
    return [
      const TitreBloc('Un cadre pour créer ensemble'),
      const InfoTexte('Les règles sont affichées aux membres et aux personnes qui découvrent la communauté.'),
      Column(children: [
        for (final (i, r) in regles.indexed) ...[
          if (i > 0) const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Row(children: [
                Text('Règle ${i + 1}', style: YannText.medium13.copyWith(color: c.texteSecondaire)),
                const Spacer(),
                Opacity(opacity: i == 0 ? 0.3 : 1, child: BoutonIcone(YannIcons.flecheHaut, libelle: 'Monter la règle ${i + 1}', onTap: i == 0 ? null : () => _deplacer(i, -1))),
                Opacity(
                  opacity: i == regles.length - 1 ? 0.3 : 1,
                  child: BoutonIcone(YannIcons.flecheBas, libelle: 'Descendre la règle ${i + 1}', onTap: i == regles.length - 1 ? null : () => _deplacer(i, 1)),
                ),
                BoutonIcone(YannIcons.poubelle, libelle: 'Supprimer la règle ${i + 1}', onTap: () => setState(() => regles.removeAt(i).dispose())),
              ]),
              const SizedBox(height: 8),
              ChampSaisie(libelle: 'Titre de la règle', controleur: r.titre, indication: 'Ex. Respecter chaque regard', longueurMax: 120, onChanged: (_) => setState(() => erreurRegles = null)),
              const SizedBox(height: 8),
              ChampSaisie(libelle: 'Description', controleur: r.description, indication: 'Ce que la règle demande aux membres.', lignes: 2, longueurMax: 170),
            ]),
          ),
        ],
      ]),
      if (erreurRegles != null) EncadreInfo(erreurRegles!, erreur: true),
      if (regles.length < 30) BoutonContour('Ajouter une règle', onTap: () => setState(() {
            regles.add(_Regle('', ''));
            erreurRegles = null;
          })),
    ];
  }

  List<Widget> _revue() {
    final s = SessionScope.of(context);
    return [
      if (image != null) ApercuImageEspace(image: image, hauteur: 156),
      TitreBloc(nom.text.trim()),
      InfoTexte('@$_id · ${categorie ?? ''}'),
      InfoTexte(description.text.trim(), fort: true),
      LigneAction('Visibilité', YannIcons.globe, info: adhesion == Adhesion.ouverte ? 'Publique · Adhésion ouverte' : 'Publique · Adhésion sur demande', onTap: () => setState(() => etape = 1)),
      LigneAction('Responsable', YannIcons.bouclierSimple, info: s.name),
      Column(children: [
        for (final (i, r) in regles.indexed) ...[
          if (i > 0) const SizedBox(height: 12),
          CarteRegle(titre: '${i + 1}. ${r.titre.text.trim()}', description: r.description.text.trim()),
        ],
      ]),
      BoutonContour('Modifier les règles', onTap: () => setState(() => etape = 2)),
    ];
  }

  Widget _succes() {
    final s = SessionScope.of(context);
    final g = communaute!;
    return EcranPieceJointe(
      titre: 'Communauté créée',
      fermer: false,
      onRetour: () => Navigator.pop(context, g),
      enfants: [
        if (image != null) ApercuImageEspace(image: image, hauteur: 156),
        TitreBloc(nom.text.trim()),
        const EncadreInfo('Votre communauté a été créée. Vous en êtes responsable.'),
        InfoTexte('@$_id · ${categorie ?? ''} · 1 membre'),
        SelecteurPersonne(PersonneVue(id: s.id, nom: s.name, pseudo: '@${s.username}', initiales: _initiales(s.name)), fin: const RoleMembre('Responsable')),
      ],
      pied: BoutonInverse(
        'Ouvrir la communauté',
        onTap: () => Navigator.pushReplacement(context, MaterialPageRoute<void>(builder: (_) => GroupScreen(group: {...g, 'name': nom.text.trim()}))),
      ),
    );
  }
}

/// Liste déroulante « Catégorie » (feuille de choix).
class _Categorie extends StatelessWidget {
  const _Categorie({required this.valeur, required this.onChoisir});
  final String? valeur;
  final ValueChanged<String> onChoisir;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text('Catégorie', style: YannText.medium13.copyWith(color: c.texte)),
      const SizedBox(height: 8),
      ChampMessages(
        texte: valeur ?? 'Choisir une catégorie',
        saisi: valeur != null,
        accessoire: YannIcons.chevronBas,
        onTap: () async {
          final v = await showModalBottomSheet<String>(
            context: context,
            backgroundColor: c.surface,
            isScrollControlled: true,
            shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
            builder: (context) => SafeArea(
              child: ConstrainedBox(
                constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.7),
                child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(20, 16, 20, 8), children: [
                  const TitreBloc('Catégorie'),
                  const SizedBox(height: 8),
                  for (final cat in categoriesCommunaute)
                    LigneAction(cat, cat == valeur ? YannIcons.cercleCoche : YannIcons.cercle, onTap: () => Navigator.pop(context, cat)),
                ]),
              ),
            ),
          );
          if (v != null) onChoisir(v);
        },
      ),
    ]);
  }
}
