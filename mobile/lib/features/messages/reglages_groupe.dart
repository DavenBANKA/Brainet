// Réglages d'un groupe privé ou d'une communauté branchés sur /api/groups/:id
// (Figma 48 Informations, 51 Paramètres, 52 Quitter ou retirer ; 57-59 côté communauté).
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/widgets.dart' show showError, showMessage;
import 'conversation.dart';
import 'creation_espaces.dart' show choisirImage;
import 'groupes.dart';
import 'messages_screen.dart';
import 'nouveau_message.dart';
import 'pieces_jointes.dart';
import 'vocal.dart';

Map<String, dynamic> _carte(dynamic v) => v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};

String _initiales(String nom) => nom.split(RegExp(r'\s+')).where((w) => w.isNotEmpty).take(2).map((w) => w[0].toUpperCase()).join();

ImageProvider? _image(Session s, dynamic url) {
  final u = '${url ?? ''}'.trim();
  return u.isEmpty ? null : NetworkImage(s.api.mediaUrl(u));
}

String _message(Object e) => e is ApiException ? e.message : 'L’opération n’a pas pu aboutir.';

Future<T?> _panneau<T>(BuildContext context, Widget Function(BuildContext) contenu) => showModalBottomSheet<T>(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (c) => SafeArea(top: false, child: contenu(c)),
    );

Future<bool> _confirmer(BuildContext context, {required String titre, required String texte, required String action, bool danger = true}) async =>
    await _panneau<bool>(
      context,
      (c) => DialogueBas(titre: titre, texte: texte, principal: action, danger: danger, onPrincipal: () => Navigator.pop(c, true), onAnnuler: () => Navigator.pop(c, false)),
    ) ??
    false;

const _rang = {'owner': 3, 'admin': 2, 'moderator': 2, 'member': 1};

String _libelleRole(String r) => switch (r) {
      'owner' => 'Responsable',
      'admin' || 'moderator' => 'Administrateur',
      _ => 'Membre',
    };

/// Membre d'un espace (réponse de GET /api/groups/:id/members).
class MembreEspace {
  MembreEspace(Map<String, dynamic> m)
      : id = '${_carte(m['member'])['id']}',
        nom = '${_carte(m['member'])['name'] ?? ''}'.trim(),
        pseudo = '${_carte(m['member'])['username'] ?? ''}',
        avatar = _carte(m['member'])['avatarUrl'],
        role = '${m['role'] ?? 'member'}';
  final String id, nom, pseudo, role;
  final dynamic avatar;
  String get affiche => nom.isEmpty ? (pseudo.isEmpty ? 'Membre' : pseudo) : nom;
}

// --- 48 / 57 · Informations ------------------------------------------------------

class InfosEspaceEnDirect extends StatefulWidget {
  const InfosEspaceEnDirect({super.key, required this.id, this.communaute = false});
  final String id;
  final bool communaute;
  @override
  State<InfosEspaceEnDirect> createState() => _InfosEspaceEnDirectState();
}

class _InfosEspaceEnDirectState extends State<InfosEspaceEnDirect> {
  late final Session _s = SessionScope.of(context);
  final _recherche = TextEditingController();
  Map<String, dynamic>? _g;
  List<MembreEspace>? _membres;
  bool _erreur = false;

  String get _espace => widget.communaute ? 'la communauté' : 'le groupe';
  String? get _monRole => _g?['myRole'] as String?;
  bool get _gestion => (_rang[_monRole] ?? 0) >= 2;
  bool get _responsable => _monRole == 'owner';

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_g == null && !_erreur) _charger();
  }

  @override
  void dispose() {
    _recherche.dispose();
    super.dispose();
  }

  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final r = await Future.wait([_s.api.get('/api/groups/${widget.id}'), _s.api.get('/api/groups/${widget.id}/members')]);
      if (!mounted) return;
      setState(() {
        _g = _carte(r[0]);
        _membres = [for (final m in (r[1] is List ? r[1] as List : const [])) if (m is Map) MembreEspace(Map<String, dynamic>.from(m))];
      });
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _gererMembre(MembreEspace m) async {
    final moi = m.id == '${_s.id}';
    final peutRetirer = _gestion && !moi && (_rang[m.role] ?? 1) < (_rang[_monRole] ?? 0);
    final peutNommer = _responsable && !moi && m.role != 'owner';
    if (!peutRetirer && !peutNommer) return;
    final admin = m.role == 'moderator' || m.role == 'admin';
    final choix = await _panneau<String>(
      context,
      (c) => PanneauLignes(titre: 'Gestion des membres', lignes: [
        SelecteurPersonne(PersonneVue(id: m.id, nom: m.affiche, pseudo: m.pseudo.isEmpty ? '' : '@${m.pseudo}', initiales: _initiales(m.affiche), avatar: _image(_s, m.avatar)), fin: RoleMembre(_libelleRole(m.role))),
        if (peutNommer)
          LigneAction(admin ? 'Retirer le rôle d’administrateur' : 'Nommer administrateur', BrainetIcons.bouclierSimple, onTap: () => Navigator.pop(c, 'role')),
        if (peutRetirer) LigneAction('Retirer ${widget.communaute ? 'de la communauté' : 'du groupe'}', BrainetIcons.retirerPersonne, danger: true, onTap: () => Navigator.pop(c, 'retirer')),
      ]),
    );
    if (!mounted || choix == null) return;
    try {
      if (choix == 'role') {
        await _s.api.patch('/api/groups/${widget.id}/members/${m.id}', {'role': admin ? 'member' : 'moderator'});
        if (mounted) showMessage(context, admin ? '${m.affiche} n’est plus administrateur.' : '${m.affiche} est maintenant administrateur.');
      } else {
        final pseudo = m.pseudo.isEmpty ? m.affiche : '@${m.pseudo}';
        if (!await _confirmer(context,
            titre: 'Retirer $pseudo ${widget.communaute ? 'de la communauté' : 'du groupe'} ?',
            texte: 'Cette personne perdra l’accès aux nouveaux messages ${widget.communaute ? 'de la communauté' : 'du groupe'}.',
            action: 'Retirer')) {
          return;
        }
        await _s.api.delete('/api/groups/${widget.id}/members/${m.id}');
        if (mounted) showMessage(context, '${m.affiche} a été retiré${widget.communaute ? 'e de la communauté' : ' du groupe'}.');
      }
      await _charger();
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _lienInvitation() async {
    try {
      var l = _carte(_carte(await _s.api.get('/api/groups/${widget.id}/invite-link'))['link']);
      if (l['url'] == null) l = _carte(_carte(await _s.api.post('/api/groups/${widget.id}/invite-link', {'expiresInDays': 7}))['link']);
      await Clipboard.setData(ClipboardData(text: '${l['url']}'));
      if (mounted) showMessage(context, 'Lien d’invitation copié (valable 7 jours).');
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _quitter() async {
    if (_responsable) {
      await _panneau<void>(
        context,
        (c) => DialogueBas(
          titre: 'Vous êtes responsable ${widget.communaute ? 'de la communauté' : 'du groupe'}',
          texte: 'Transférez d’abord la responsabilité ${widget.communaute ? 'de la communauté' : 'du groupe'} ou supprimez-le dans ses paramètres.',
          principal: 'Ouvrir les paramètres',
          onPrincipal: () {
            Navigator.pop(c);
            _parametres();
          },
          onAnnuler: () => Navigator.pop(c),
        ),
      );
      return;
    }
    if (!await _confirmer(context,
        titre: widget.communaute ? 'Quitter cette communauté ?' : 'Quitter ce groupe ?',
        texte: widget.communaute ? 'Vous ne verrez plus ses publications dans votre liste.' : 'Vous ne pourrez plus lire ni envoyer de messages, sauf si vous êtes invité de nouveau.',
        action: 'Quitter')) {
      return;
    }
    try {
      await _s.api.delete('/api/groups/${widget.id}/membership');
      if (!mounted) return;
      showMessage(context, 'Vous avez quitté ${_g?['name'] ?? _espace}.');
      Navigator.of(context).pop('quitte');
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _parametres() async {
    final g = _g;
    if (g == null) return;
    final r = await Navigator.of(context).push<String>(MaterialPageRoute(
      builder: (_) => Scaffold(body: ParametresEspaceEnDirect(groupe: g, membres: _membres ?? const [], communaute: widget.communaute)),
    ));
    if (!mounted) return;
    if (r == 'supprime') {
      Navigator.of(context).pop('supprime');
    } else {
      _charger();
    }
  }

  @override
  Widget build(BuildContext context) {
    final titre = widget.communaute ? 'Informations de la communauté' : 'Informations du groupe';
    final g = _g;
    if (_erreur) {
      return EcranPieceJointe(titre: titre, fermer: false, enfants: [
        EncadreInfo('Les informations ${widget.communaute ? 'de la communauté' : 'du groupe'} n’ont pas pu être chargées.', erreur: true),
        BoutonInverse('Réessayer', onTap: _charger),
      ]);
    }
    if (g == null) return EcranPieceJointe(titre: titre, fermer: false, enfants: const [ChargementPersonnes(marge: 0)]);
    final membres = _membres ?? const <MembreEspace>[];
    final q = _recherche.text.trim().toLowerCase();
    final filtres = q.isEmpty ? membres : membres.where((m) => m.affiche.toLowerCase().contains(q) || m.pseudo.toLowerCase().contains(q)).toList();
    final responsables = membres.where((m) => (_rang[m.role] ?? 1) >= 2).map((m) => m.affiche).join(' · ');
    final n = (g['membersCount'] as num?)?.toInt() ?? membres.length;
    final image = _image(_s, g['coverUrl'] ?? g['avatarUrl']);
    final type = widget.communaute ? (g['type'] == 'closed' ? 'Communauté privée' : 'Communauté publique') : 'Groupe privé';
    return EcranPieceJointe(
      titre: titre,
      fermer: false,
      commande: _gestion ? BoutonIcone(BrainetIcons.crayonSimple, libelle: widget.communaute ? 'Modifier la communauté' : 'Modifier le groupe', onTap: _parametres) : null,
      pied: BoutonDanger(widget.communaute ? 'Quitter la communauté' : 'Quitter le groupe', onTap: _quitter),
      enfants: [
        if (image != null) PhotoArrondie(image, hauteur: 156),
        TitreBloc('${g['name'] ?? ''}'),
        InfoTexte('$n membre${n > 1 ? 's' : ''} · $type'),
        if ('${g['description'] ?? ''}'.isNotEmpty) InfoTexte('${g['description']}', fort: true),
        if (responsables.isNotEmpty) LigneAction('Responsable et administrateurs', BrainetIcons.bouclierSimple, info: responsables),
        if (g['archived'] == true) const EncadreInfo('Cet espace est archivé : il n’accepte plus de nouveaux messages.'),
        if (_gestion) ...[
          LigneAction('Copier le lien d’invitation', BrainetIcons.lien, onTap: _lienInvitation),
          LigneAction(widget.communaute ? 'Paramètres de la communauté' : 'Paramètres du groupe', BrainetIcons.reglages, onTap: _parametres),
        ],
        TitreBloc('Membres · $n'),
        ChampMessages(texte: 'Nom ou pseudo', actif: q.isNotEmpty, controleur: _recherche, onChanged: (_) => setState(() {})),
        if (filtres.isEmpty)
          const VideCompact(icone: BrainetIcons.recherche, titre: 'Aucun membre correspondant', texte: 'Essayez un autre nom ou pseudo.')
        else
          for (final m in filtres)
            SelecteurPersonne(
              PersonneVue(id: m.id, nom: m.affiche, pseudo: m.pseudo.isEmpty ? '' : '@${m.pseudo}', initiales: _initiales(m.affiche), avatar: _image(_s, m.avatar)),
              fin: RoleMembre(_libelleRole(m.role), onOptions: _gestion && m.id != '${_s.id}' ? () => _gererMembre(m) : null),
              onTap: _gestion && m.id != '${_s.id}' ? () => _gererMembre(m) : null,
            ),
      ],
    );
  }
}

// --- 51 / 58 · Paramètres ------------------------------------------------------

class ParametresEspaceEnDirect extends StatefulWidget {
  const ParametresEspaceEnDirect({super.key, required this.groupe, this.membres = const [], this.communaute = false});
  final Map<String, dynamic> groupe;
  final List<MembreEspace> membres;
  final bool communaute;
  @override
  State<ParametresEspaceEnDirect> createState() => _ParametresEspaceEnDirectState();
}

class _ParametresEspaceEnDirectState extends State<ParametresEspaceEnDirect> {
  late final Session _s = SessionScope.of(context);
  late final _nom = TextEditingController(text: '${widget.groupe['name'] ?? ''}');
  late final _description = TextEditingController(text: '${widget.groupe['description'] ?? ''}');
  late String _quiPublie = '${widget.groupe['whoCanPost'] ?? 'all'}';
  late String _adhesion = '${widget.groupe['joinPolicy'] ?? 'open'}';
  late bool _validation = widget.groupe['postApproval'] == true;
  late String? _avatar = widget.groupe['avatarUrl'] as String?;
  bool _envoi = false, _imageModifiee = false;
  String? _bandeau;
  bool _bandeauErreur = false;

  String get _id => '${widget.groupe['id']}';
  bool get _responsable => widget.groupe['myRole'] == 'owner';
  bool get _gestion => (_rang[widget.groupe['myRole']] ?? 0) >= 2;
  String get _du => widget.communaute ? 'de la communauté' : 'du groupe';

  bool get _modifie =>
      _nom.text.trim() != '${widget.groupe['name'] ?? ''}' ||
      _description.text.trim() != '${widget.groupe['description'] ?? ''}' ||
      _quiPublie != '${widget.groupe['whoCanPost'] ?? 'all'}' ||
      _adhesion != '${widget.groupe['joinPolicy'] ?? 'open'}' ||
      _validation != (widget.groupe['postApproval'] == true) ||
      _avatar != widget.groupe['avatarUrl'];

  @override
  void dispose() {
    _nom.dispose();
    _description.dispose();
    super.dispose();
  }

  void _change() => setState(() => (_bandeau = _modifie ? 'Vous avez des modifications non enregistrées.' : null, _bandeauErreur = false));

  Future<void> _enregistrer() async {
    if (_nom.text.trim().isEmpty) {
      setState(() => (_bandeau = 'Le nom $_du est requis.', _bandeauErreur = true));
      return;
    }
    setState(() => _envoi = true);
    try {
      final r = _carte(await _s.api.patch('/api/groups/$_id', {
        'name': _nom.text.trim(),
        'description': _description.text.trim(),
        'whoCanPost': _quiPublie,
        if (widget.groupe['type'] != 'closed') 'joinPolicy': _adhesion,
        'postApproval': _validation,
        if (_avatar != widget.groupe['avatarUrl']) ...{'avatarUrl': _avatar, 'coverUrl': _avatar},
      }));
      widget.groupe.addAll(r);
      if (mounted) setState(() => (_bandeau = 'Les paramètres ${_du} ont été enregistrés.', _bandeauErreur = false));
    } catch (e) {
      if (mounted) setState(() => (_bandeau = '${_message(e)} Vos modifications sont conservées.', _bandeauErreur = true));
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  Future<void> _changerImage() async {
    final choix = await choisirImage();
    if (choix == null || !mounted) return;
    try {
      final r = await _s.api.upload(choix.octets, choix.nom, mime: choix.type);
      if (!mounted) return;
      setState(() => (_avatar = '${r['url']}', _imageModifiee = true));
      _change();
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _choisir(String titre, String actuel, Map<String, String> options, ValueChanged<String> choisi) async {
    final v = await _panneau<String>(
      context,
      (c) => PanneauLignes(titre: titre, lignes: [
        for (final e in options.entries) LigneAction(e.value, e.key == actuel ? BrainetIcons.cercleCoche : BrainetIcons.cercle, onTap: () => Navigator.pop(c, e.key)),
      ]),
    );
    if (v != null && mounted) {
      choisi(v);
      _change();
    }
  }

  Future<void> _transferer() async {
    final candidats = widget.membres.where((m) => m.id != '${_s.id}').toList();
    if (candidats.isEmpty) {
      showMessage(context, 'Ajoutez d’abord un autre membre pour lui transmettre la responsabilité.');
      return;
    }
    final m = await _panneau<MembreEspace>(
      context,
      (c) => ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(c).height * 0.8),
        child: SingleChildScrollView(
          child: PanneauLignes(titre: 'Transférer la responsabilité', lignes: [
            for (final m in candidats)
              SelecteurPersonne(PersonneVue(id: m.id, nom: m.affiche, pseudo: m.pseudo.isEmpty ? '' : '@${m.pseudo}', initiales: _initiales(m.affiche), avatar: _image(_s, m.avatar)),
                  fin: RoleMembre(_libelleRole(m.role)), onTap: () => Navigator.pop(c, m)),
          ]),
        ),
      ),
    );
    if (m == null || !mounted) return;
    if (!await _confirmer(context,
        titre: 'Transférer la responsabilité ?',
        texte: '${m.affiche} deviendra responsable de ${widget.groupe['name']}. Vous resterez administrateur.',
        action: 'Transférer',
        danger: false)) {
      return;
    }
    try {
      await _s.api.post('/api/groups/$_id/transfer', {'memberId': m.id});
      if (!mounted) return;
      showMessage(context, '${m.affiche} est maintenant responsable.');
      Navigator.of(context).pop('transfere');
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _supprimer() async {
    if (!await _confirmer(context,
        titre: widget.communaute ? 'Supprimer cette communauté ?' : 'Supprimer ce groupe ?',
        texte: 'Les membres ne pourront plus accéder à ${widget.communaute ? 'cette communauté' : 'ce groupe'}. Cette action est définitive.',
        action: widget.communaute ? 'Supprimer la communauté' : 'Supprimer le groupe')) {
      return;
    }
    try {
      await _s.api.delete('/api/groups/$_id', null, {'confirmation': 'SUPPRIMER'});
      if (!mounted) return;
      showMessage(context, '${widget.groupe['name']} a été supprimé.');
      Navigator.of(context).pop('supprime');
    } catch (e) {
      if (mounted) showError(context, e);
    }
  }

  Future<void> _retour() async {
    if (_modifie && !await _confirmer(context, titre: 'Abandonner les modifications ?', texte: 'Les changements non enregistrés seront perdus.', action: 'Abandonner')) return;
    if (mounted) Navigator.of(context).maybePop();
  }

  @override
  Widget build(BuildContext context) {
    final titre = widget.communaute ? 'Paramètres de la communauté' : 'Paramètres du groupe';
    final nom = '${widget.groupe['name'] ?? ''}';
    if (!_gestion) {
      return EcranPieceJointe(titre: titre, sousTitre: nom, fermer: false, enfants: [
        EncadreInfo('Seuls les administrateurs peuvent modifier les paramètres de ${widget.communaute ? 'cette communauté' : 'ce groupe'}.'),
        LigneAction(widget.communaute ? 'Nom de la communauté' : 'Nom du groupe', BrainetIcons.cadenas, info: nom),
        LigneAction('Votre rôle', BrainetIcons.profil, info: _libelleRole('${widget.groupe['myRole'] ?? 'member'}')),
      ]);
    }
    const qui = {'all': 'Tous les membres', 'admin': 'Administrateurs uniquement'};
    const adhesions = {'open': 'Libre', 'approval': 'Sur demande', 'invite': 'Sur invitation uniquement'};
    final image = _image(_s, _avatar);
    return PopScope(
      canPop: !_modifie,
      onPopInvokedWithResult: (fait, _) {
        if (!fait) _retour();
      },
      child: EcranPieceJointe(
        titre: titre,
        sousTitre: nom,
        fermer: false,
        onRetour: _retour,
        pied: BoutonInverse(_envoi ? 'Chargement…' : 'Enregistrer', actif: !_envoi && _modifie, onTap: _enregistrer),
        enfants: [
          if (_bandeau != null) EncadreInfo(_bandeau!, erreur: _bandeauErreur),
          const TitreBloc('Informations'),
          if (image != null) PhotoArrondie(image, hauteur: 120),
          LigneAction(_imageModifiee ? 'Image modifiée' : 'Modifier l’image', BrainetIcons.appareilPhoto, onTap: _changerImage),
          ChampLibelle(libelle: widget.communaute ? 'Nom de la communauté' : 'Nom du groupe', texte: '', saisi: true, controleur: _nom, onChanged: (_) => _change()),
          ChampLibelle(libelle: 'Description', texte: '', saisi: true, lignes: 3, controleur: _description, onChanged: (_) => _change()),
          const TitreBloc('Permissions'),
          LigneAction(widget.communaute ? 'Qui peut publier' : 'Qui peut envoyer des messages', BrainetIcons.chevronBas,
              info: qui[_quiPublie], onTap: () => _choisir('Qui peut ${widget.communaute ? 'publier' : 'envoyer des messages'}', _quiPublie, qui, (v) => _quiPublie = v)),
          if (widget.communaute)
            LigneAction('Validation des publications', BrainetIcons.chevronDroite,
                info: _validation ? 'Activée' : 'Désactivée', onTap: () => setState(() {
                      _validation = !_validation;
                      _change();
                    })),
          const TitreBloc('Gestion'),
          if (widget.groupe['type'] != 'closed')
            LigneAction('Adhésion des nouveaux membres', BrainetIcons.chevronDroite,
                info: adhesions[_adhesion], onTap: () => _choisir('Adhésion des nouveaux membres', _adhesion, adhesions, (v) => _adhesion = v)),
          if (_responsable) ...[
            LigneAction('Transférer la responsabilité', BrainetIcons.echanger, info: 'Responsable uniquement', onTap: _transferer),
            LigneAction(widget.communaute ? 'Supprimer la communauté' : 'Supprimer le groupe', BrainetIcons.poubelle, danger: true, onTap: _supprimer),
          ],
        ],
      ),
    );
  }
}
