// 05 — sections 51, 52, 57, 58 branchées : paramètres d'un groupe privé ou d'une
// communauté (PATCH /api/groups/:id), membres et rôles, demandes d'adhésion,
// règles, transfert, archivage et suppression.
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/widgets.dart' show showError;
import 'communautes.dart';
import 'conversation.dart';
import 'creation_espaces.dart';
import 'groupes.dart';
import 'nouveau_message.dart';
import '../profil/profil_screen.dart';
import 'messages_screen.dart' show ChargementPersonnes;
import 'pieces_jointes.dart';

Map<String, dynamic> _carte(dynamic v) => v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};

Future<T?> _panneau<T>(BuildContext context, Widget Function(BuildContext) contenu) => showModalBottomSheet<T>(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (c) => SafeArea(top: false, child: Padding(padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(c).bottom), child: contenu(c))),
    );

Future<bool> _confirmer(BuildContext context, String titre, String texte, String action, {bool danger = true}) async =>
    await _panneau<bool>(context, (c) => DialogueBas(titre: titre, texte: texte, principal: action, danger: danger, onPrincipal: () => Navigator.pop(c, true), onAnnuler: () => Navigator.pop(c, false))) ??
    false;

/// Choix dans une liste (panneau bas).
Future<String?> _choisir(BuildContext context, String titre, Map<String, String> options, String actuel) => _panneau<String>(
      context,
      (c) => PanneauLignes(titre: titre, lignes: [
        for (final e in options.entries) LigneAction(e.value, e.key == actuel ? YannIcons.cercleCoche : YannIcons.cercle, onTap: () => Navigator.pop(c, e.key)),
      ]),
    );

PersonneVue _personne(Session s, Map<String, dynamic> m, {String? mention}) {
  final nom = '${m['name'] ?? ''}'.trim().isEmpty ? 'Membre' : '${m['name']}';
  final pseudo = '${m['username'] ?? ''}';
  final url = '${m['avatarUrl'] ?? ''}';
  return PersonneVue(
    id: '${m['id']}',
    nom: nom,
    pseudo: pseudo.isEmpty ? '' : '@$pseudo',
    initiales: nom.split(RegExp(r'\s+')).where((w) => w.isNotEmpty).take(2).map((w) => w[0].toUpperCase()).join(),
    avatar: url.isEmpty ? null : CachedNetworkImageProvider(s.api.mediaUrl(url)),
    mention: mention,
  );
}

const _roles = {'owner': 'Responsable', 'moderator': 'Administrateur', 'member': 'Membre'};
const _rangs = {'owner': 3, 'moderator': 2, 'member': 1};

class ReglagesEspaceEnDirect extends StatefulWidget {
  const ReglagesEspaceEnDirect({super.key, required this.groupeId, this.communaute = true});
  final String groupeId;
  final bool communaute;
  @override
  State<ReglagesEspaceEnDirect> createState() => _ReglagesEspaceEnDirectState();
}

class _ReglagesEspaceEnDirectState extends State<ReglagesEspaceEnDirect> {
  late final Session _s = SessionScope.of(context);
  final _nom = TextEditingController(), _identifiant = TextEditingController(), _description = TextEditingController();
  Map<String, dynamic>? _g;
  bool _erreur = false, _envoi = false, _modifie = false;
  String? _bandeau;
  bool _bandeauErreur = false;
  late String _categorie, _acces, _publication, _ordre;
  late bool _approbation;
  late List<String> _regles;
  ImageChoisie? _image;
  int _demandes = 0;

  String get _titreEcran => widget.communaute ? 'Paramètres communauté' : 'Paramètres du groupe';
  String get _espace => widget.communaute ? 'communauté' : 'groupe';
  String? get _role => _g?['myRole'] as String?;
  bool get _admin => _rangs[_role] != null && _rangs[_role]! >= 2;
  bool get _responsable => _role == 'owner';

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_g == null && !_erreur) _charger();
  }

  @override
  void dispose() {
    _nom.dispose();
    _identifiant.dispose();
    _description.dispose();
    super.dispose();
  }

  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final g = _carte(await _s.api.get('/api/groups/${widget.groupeId}'));
      _nom.text = '${g['name'] ?? ''}';
      _identifiant.text = g['handle'] == null ? '' : '@${g['handle']}';
      _description.text = '${g['description'] ?? ''}';
      _categorie = '${g['category'] ?? ''}';
      _acces = '${g['joinPolicy'] ?? 'open'}';
      _publication = '${g['whoCanPost'] ?? 'all'}';
      _ordre = '${g['feedOrder'] ?? 'recent'}';
      _approbation = g['postApproval'] == true;
      _regles = [for (final r in (g['rules'] as List? ?? const [])) '$r'];
      final demandes = int.tryParse('${g['pendingRequests'] ?? 0}') ?? 0;
      if (mounted) {
        setState(() {
          _g = g;
          _demandes = demandes;
          _modifie = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  void _change(VoidCallback f) => setState(() {
        f();
        _modifie = true;
        _bandeau = 'Vous avez des modifications non enregistrées.';
        _bandeauErreur = false;
      });

  Future<void> _enregistrer() async {
    final nom = _nom.text.trim();
    if (nom.isEmpty) {
      setState(() => (_bandeau = 'Le nom est requis.', _bandeauErreur = true));
      return;
    }
    setState(() => _envoi = true);
    try {
      final corps = <String, dynamic>{
        'name': nom,
        'description': _description.text.trim(),
        'handle': _identifiant.text.trim().replaceFirst('@', '').toLowerCase(),
        if (_categorie.isNotEmpty) 'category': _categorie,
        'joinPolicy': _acces,
        'whoCanPost': _publication,
        'feedOrder': _ordre,
        'postApproval': _approbation,
        'rules': _regles,
      };
      if (_image != null) corps['avatarUrl'] = '${(await _s.api.upload(_image!.octets, _image!.nom, mime: _image!.type))['url']}';
      final g = _carte(await _s.api.patch('/api/groups/${widget.groupeId}', corps));
      if (!mounted) return;
      setState(() {
        if (g.isNotEmpty) _g = {...?_g, ...g};
        _image = null;
        _modifie = false;
        _envoi = false;
        _bandeau = widget.communaute ? 'Les paramètres de la communauté ont été enregistrés.' : 'Les paramètres du groupe ont été enregistrés.';
        _bandeauErreur = false;
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => (_envoi = false, _bandeau = e.message, _bandeauErreur = true));
    } catch (_) {
      if (mounted) setState(() => (_envoi = false, _bandeau = 'Les paramètres n’ont pas pu être enregistrés. Vos modifications sont conservées.', _bandeauErreur = true));
    }
  }

  Future<void> _ajouterRegle() async {
    final texte = await _panneau<String>(context, (c) => const _SaisieRegle());
    if (texte != null && texte.trim().isNotEmpty) _change(() => _regles.add(texte.trim()));
  }

  Future<void> _danger(String action) async {
    final nom = _nom.text.trim();
    try {
      switch (action) {
        case 'transferer':
          final membre = await Navigator.of(context).push<Map<String, dynamic>>(MaterialPageRoute(
            builder: (_) => Scaffold(body: MembresEspaceEnDirect(groupeId: widget.groupeId, nom: nom, choix: true)),
          ));
          if (membre == null || !mounted) return;
          final p = _personne(_s, _carte(membre['member']));
          if (!await _confirmer(context, 'Transférer la responsabilité ?', '${p.nom} deviendra responsable de $nom. Vous resterez administrateur.', 'Transférer', danger: false)) return;
          await _s.api.post('/api/groups/${widget.groupeId}/transfer', {'memberId': p.id});
          _charger();
        case 'archiver':
          final archive = _g?['archived'] == true;
          if (!archive &&
              !await _confirmer(context, 'Archiver cette $_espace ?', 'Les membres pourront consulter les publications existantes, mais la publication de nouveaux contenus sera arrêtée.', 'Archiver')) {
            return;
          }
          await _s.api.post('/api/groups/${widget.groupeId}/${archive ? 'unarchive' : 'archive'}', const {});
          _charger();
        case 'supprimer':
          if (!await _confirmer(context, 'Supprimer ce $_espace ?', 'Les membres ne pourront plus y accéder. Cette action est définitive.', 'Supprimer')) return;
          await _s.api.delete('/api/groups/${widget.groupeId}');
          if (mounted) Navigator.of(context).popUntil((r) => r.isFirst);
      }
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<bool> _quitterEcran() async {
    if (!_modifie) return true;
    return _confirmer(context, 'Abandonner les modifications ?', 'Les changements non enregistrés seront perdus.', 'Abandonner');
  }

  @override
  Widget build(BuildContext context) {
    final g = _g;
    void retour() async {
      if (await _quitterEcran() && context.mounted) Navigator.maybePop(context);
    }

    if (_erreur || g == null) {
      return EcranPieceJointe(titre: _titreEcran, fermer: false, onRetour: () => Navigator.maybePop(context), enfants: [
        if (_erreur) ...[
          EncadreInfo('Les paramètres n’ont pas pu être chargés.', erreur: true),
          BoutonInverse('Réessayer', onTap: _charger),
        ] else
          const ChargementPersonnes(marge: 0),
      ]);
    }
    final nom = '${g['name'] ?? ''}';
    if (!_admin) {
      return EcranPieceJointe(titre: _titreEcran, sousTitre: nom, fermer: false, onRetour: () => Navigator.maybePop(context), enfants: [
        EncadreInfo(widget.communaute ? 'Vous n’avez pas l’autorisation de modifier les paramètres de cette communauté.' : 'Seuls les administrateurs peuvent modifier les paramètres de ce groupe.'),
        LigneAction(widget.communaute ? 'Nom de la communauté' : 'Nom du groupe', YannIcons.cadenas, info: nom),
        LigneAction('Votre rôle', YannIcons.profil, info: _roles[_role] ?? 'Membre'),
        LigneAction(
          'Membres',
          YannIcons.personnes,
          info: '${g['membersCount'] ?? 0} membres',
          onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: MembresEspaceEnDirect(groupeId: widget.groupeId, nom: nom)))),
        ),
      ]);
    }
    final avatar = '${g['avatarUrl'] ?? ''}';
    final ImageProvider? image = _image != null ? MemoryImage(_image!.octets) : (avatar.isEmpty ? null : CachedNetworkImageProvider(_s.api.mediaUrl(avatar)));
    Widget selecteur(String libelle, String valeur, Map<String, String> options, ValueChanged<String> f) => GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () async {
            final v = await _choisir(context, libelle, options, valeur);
            if (v != null && v != valeur) _change(() => f(v));
          },
          child: AbsorbPointer(child: ChampLibelle(libelle: libelle, texte: options[valeur] ?? valeur, accessoire: YannIcons.chevronBas)),
        );
    return PopScope(
      canPop: !_modifie,
      onPopInvokedWithResult: (fait, _) async {
        if (!fait && await _quitterEcran() && context.mounted) Navigator.of(context).pop();
      },
      child: EcranPieceJointe(
        titre: _titreEcran,
        sousTitre: nom,
        fermer: false,
        onRetour: retour,
        pied: BoutonInverse(_envoi ? 'Chargement…' : 'Enregistrer', actif: !_envoi && _modifie, onTap: _enregistrer),
        enfants: [
          if (_bandeau != null) EncadreInfo(_bandeau!, erreur: _bandeauErreur),
          if (g['archived'] == true) const EncadreInfo('Cet espace est archivé : la publication de nouveaux contenus est arrêtée.'),
          const TitreBloc('Identité'),
          if (image != null) PhotoArrondie(image, hauteur: 120),
          LigneAction('Modifier l’image', YannIcons.appareilPhoto, onTap: () async {
            final i = await choisirImage();
            if (i != null) _change(() => _image = i);
          }),
          ChampLibelle(libelle: 'Nom', texte: 'Nom', controleur: _nom, onChanged: (_) => _change(() {})),
          ChampLibelle(libelle: 'Identifiant', texte: '@identifiant', controleur: _identifiant, onChanged: (_) => _change(() {})),
          ChampLibelle(libelle: 'Description', texte: 'Décrivez cet espace', lignes: 3, controleur: _description, onChanged: (_) => _change(() {})),
          if (widget.communaute)
            selecteur('Catégorie', _categorie, {for (final c in categoriesCommunaute) c: c, if (_categorie.isNotEmpty && !categoriesCommunaute.contains(_categorie)) _categorie: _categorie}, (v) => _categorie = v),
          const TitreBloc('Accès'),
          selecteur(
            widget.communaute ? 'Visibilité' : 'Adhésion',
            _acces,
            widget.communaute ? const {'open': 'Publique', 'approval': 'Sur demande'} : const {'invite': 'Sur invitation', 'approval': 'Sur demande'},
            (v) => _acces = v,
          ),
          const TitreBloc('Publication'),
          selecteur('Qui peut publier', _publication, const {'all': 'Tous les membres', 'admin': 'Administrateurs uniquement'}, (v) => _publication = v),
          selecteur('Ordre du fil', _ordre, const {'recent': 'Récentes d’abord', 'popular': 'Populaires d’abord'}, (v) => _ordre = v),
          if (widget.communaute) ...[
            const TitreBloc('Modération'),
            LigneAction(
              'Approbation des publications',
              _approbation ? YannIcons.cercleCoche : YannIcons.cercle,
              info: _approbation ? 'Activée' : 'Désactivée',
              onTap: () => _change(() => _approbation = !_approbation),
            ),
            LigneAction(
              'Demandes d’adhésion',
              YannIcons.personneValidee,
              info: _demandes == 0 ? 'Aucune demande' : '$_demandes demande${_demandes > 1 ? 's' : ''} en attente',
              onTap: () async {
                await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: DemandesEspaceEnDirect(groupeId: widget.groupeId, nom: nom))));
                if (mounted) _charger();
              },
            ),
          ],
          const TitreBloc('Rôles'),
          LigneAction(
            'Membres',
            YannIcons.personnes,
            info: '${g['membersCount'] ?? 0} membres',
            onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: MembresEspaceEnDirect(groupeId: widget.groupeId, nom: nom)))),
          ),
          const TitreBloc('Règles'),
          if (_regles.isEmpty) const InfoTexte('Aucune règle pour le moment.'),
          for (final (i, r) in _regles.indexed) CarteRegle(titre: 'Règle ${i + 1}', description: r, onSupprimer: () => _change(() => _regles.removeAt(i))),
          if (_regles.length < 30) BoutonContour('Ajouter une règle', onTap: _ajouterRegle),
          if (_responsable) ...[
            const TitreBloc('Zone dangereuse'),
            LigneAction('Transférer la responsabilité', YannIcons.echanger, onTap: () => _danger('transferer')),
            LigneAction(g['archived'] == true ? 'Désarchiver' : 'Archiver', YannIcons.archive, danger: g['archived'] != true, onTap: () => _danger('archiver')),
            LigneAction(widget.communaute ? 'Supprimer la communauté' : 'Supprimer le groupe', YannIcons.poubelle, danger: true, onTap: () => _danger('supprimer')),
          ],
        ],
      ),
    );
  }
}

class _SaisieRegle extends StatefulWidget {
  const _SaisieRegle();
  @override
  State<_SaisieRegle> createState() => _SaisieRegleState();
}

class _SaisieRegleState extends State<_SaisieRegle> {
  final _champ = TextEditingController();
  @override
  void dispose() {
    _champ.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => PanneauLignes(titre: 'Nouvelle règle', lignes: [
        const SizedBox(height: 8),
        ChampLibelle(libelle: 'Règle', texte: 'Échangez avec bienveillance…', lignes: 3, controleur: _champ),
        const SizedBox(height: 12),
        BoutonInverse('Ajouter', onTap: () => Navigator.pop(context, _champ.text)),
      ]);
}

/// Section 52 — gestion des membres : rôles, retrait ; [choix] renvoie le membre touché.
class MembresEspaceEnDirect extends StatefulWidget {
  const MembresEspaceEnDirect({super.key, required this.groupeId, required this.nom, this.choix = false});
  final String groupeId, nom;
  final bool choix;
  @override
  State<MembresEspaceEnDirect> createState() => _MembresEspaceEnDirectState();
}

class _MembresEspaceEnDirectState extends State<MembresEspaceEnDirect> {
  late final Session _s = SessionScope.of(context);
  final _recherche = TextEditingController();
  List<Map<String, dynamic>>? _membres;
  String? _monRole, _avis;
  bool _erreur = false, _avisErreur = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_membres == null && !_erreur) _charger();
  }

  @override
  void dispose() {
    _recherche.dispose();
    super.dispose();
  }

  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final r = await Future.wait([_s.api.get('/api/groups/${widget.groupeId}/members'), _s.api.get('/api/groups/${widget.groupeId}')]);
      if (mounted) setState(() => (_membres = rows(r[0]), _monRole = _carte(r[1])['myRole'] as String?));
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _options(Map<String, dynamic> m) async {
    final p = _personne(_s, _carte(m['member']));
    final role = '${m['role']}';
    final monRang = _rangs[_monRole] ?? 0;
    final action = await _panneau<String>(
      context,
      (c) => PanneauLignes(titre: p.nom, lignes: [
        LigneAction('Voir le profil', YannIcons.profil, onTap: () => Navigator.pop(c, 'profil')),
        if (_monRole == 'owner' && role != 'owner')
          LigneAction(role == 'moderator' ? 'Retirer le rôle d’administrateur' : 'Nommer administrateur', YannIcons.bouclierSimple, onTap: () => Navigator.pop(c, 'role')),
        if (monRang >= 2 && (_rangs[role] ?? 1) < monRang) LigneAction('Retirer', YannIcons.retirerPersonne, danger: true, onTap: () => Navigator.pop(c, 'retirer')),
      ]),
    );
    if (action == null || !mounted) return;
    try {
      switch (action) {
        case 'profil':
          Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => Scaffold(body: ProfilScreen(membreId: p.id))));
        case 'role':
          await _s.api.patch('/api/groups/${widget.groupeId}/members/${p.id}', {'role': role == 'moderator' ? 'member' : 'moderator'});
          setState(() => (_avis = role == 'moderator' ? '${p.nom} n’est plus administrateur.' : '${p.nom} est maintenant administrateur.', _avisErreur = false));
          _charger();
        case 'retirer':
          if (!await _confirmer(context, 'Retirer ${p.pseudo.isEmpty ? p.nom : p.pseudo} ?', 'Cette personne perdra l’accès aux nouveaux contenus de ${widget.nom}.', 'Retirer')) return;
          await _s.api.delete('/api/groups/${widget.groupeId}/members/${p.id}');
          setState(() => (_avis = '${p.nom} a été retiré(e).', _avisErreur = false));
          _charger();
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => (_avis = e.message, _avisErreur = true));
    }
  }

  @override
  Widget build(BuildContext context) {
    final q = _recherche.text.trim().toLowerCase();
    final l = (_membres ?? const <Map<String, dynamic>>[]).where((m) {
      final p = _carte(m['member']);
      return q.isEmpty || '${p['name']} ${p['username']}'.toLowerCase().contains(q);
    }).toList();
    return EcranPieceJointe(
      titre: widget.choix ? 'Choisir le nouveau responsable' : 'Gestion des membres',
      sousTitre: widget.nom,
      fermer: false,
      onRetour: () => Navigator.maybePop(context),
      enfants: [
        if (_avis != null) EncadreInfo(_avis!, erreur: _avisErreur),
        ChampLibelle(libelle: 'Rechercher un membre', texte: 'Nom ou pseudo', controleur: _recherche, onChanged: (_) => setState(() {})),
        if (_erreur) ...[
          const EncadreInfo('Les membres n’ont pas pu être chargés.', erreur: true),
          BoutonInverse('Réessayer', onTap: _charger),
        ] else if (_membres == null)
          const ChargementPersonnes(marge: 0)
        else ...[
          InfoTexte('${_membres!.length} membre${_membres!.length > 1 ? 's' : ''} · ${widget.nom}'),
          for (final m in l)
            if (!widget.choix || m['role'] != 'owner')
              SelecteurPersonne(
                _personne(_s, _carte(m['member'])),
                onTap: widget.choix ? () => Navigator.pop(context, m) : () => _options(m),
                fin: RoleMembre(_roles['${m['role']}'] ?? 'Membre', onOptions: widget.choix ? null : () => _options(m)),
              ),
        ],
      ],
    );
  }
}

/// Section 57 — demandes d'adhésion : accepter ou refuser.
class DemandesEspaceEnDirect extends StatefulWidget {
  const DemandesEspaceEnDirect({super.key, required this.groupeId, required this.nom});
  final String groupeId, nom;
  @override
  State<DemandesEspaceEnDirect> createState() => _DemandesEspaceEnDirectState();
}

class _DemandesEspaceEnDirectState extends State<DemandesEspaceEnDirect> {
  late final Session _s = SessionScope.of(context);
  List<Map<String, dynamic>>? _demandes;
  final _statuts = <String, String>{};
  bool _erreur = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_demandes == null && !_erreur) _charger();
  }

  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final l = rows(await _s.api.get('/api/groups/${widget.groupeId}/requests'));
      if (mounted) setState(() => _demandes = l);
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _decider(PersonneVue p, bool accepter) async {
    try {
      await _s.api.post('/api/groups/${widget.groupeId}/requests/${p.id}/${accepter ? 'approve' : 'decline'}', const {});
      if (mounted) setState(() => _statuts[p.id] = accepter ? 'Acceptée · Membre' : 'Refusée');
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = _demandes ?? const <Map<String, dynamic>>[];
    final restantes = l.where((d) => !_statuts.containsKey('${_carte(d['member'])['id']}')).length;
    return EcranPieceJointe(
      titre: 'Demandes d’adhésion',
      sousTitre: widget.nom,
      fermer: false,
      onRetour: () => Navigator.maybePop(context),
      enfants: [
        if (_erreur) ...[
          const EncadreInfo('Les demandes n’ont pas pu être chargées.', erreur: true),
          BoutonInverse('Réessayer', onTap: _charger),
        ] else if (_demandes == null)
          const ChargementPersonnes(marge: 0)
        else if (l.isEmpty)
          const EncadreInfo('Aucune demande en attente.')
        else ...[
          TitreBloc('$restantes demande${restantes > 1 ? 's' : ''} à examiner'),
          for (final d in l)
            Builder(builder: (_) {
              final p = _personne(_s, _carte(d['member']), mention: '${d['message'] ?? ''}'.trim().isEmpty ? 'Demande d’adhésion' : '${d['message']}');
              return CarteDemande(p, statut: _statuts[p.id], onAccepter: () => _decider(p, true), onRefuser: () => _decider(p, false));
            }),
        ],
      ],
    );
  }
}
