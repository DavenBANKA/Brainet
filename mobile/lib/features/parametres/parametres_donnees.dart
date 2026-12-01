// 08B — sections branchées sur l'API : parrainage (filleuls, remises),
// comptes bloqués, suppression du compte. Mêmes composants que les écrans du Figma.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../core/traduction.dart';
import '../auth/auth_common.dart' show CriteresMotDePasse;
import '../../ui/icons.dart';
import '../../ui/social_kit.dart' show PublicationVue;
import '../fil/detail.dart' show DetailPublication;
import '../fil/fil_screen.dart' show publicationDepuisApi;
import 'favoris.dart';
import '../../ui/tokens.dart';
import 'parametres_screen.dart';
import 'parrainage.dart';
import 'suppression_compte.dart';

/// Chargement générique : squelette, erreur avec « Réessayer », contenu.
class _Charge<T> extends StatefulWidget {
  const _Charge({required this.titre, required this.charger, required this.contenu, this.titreErreur = 'Les informations n’ont pas pu être chargées'});
  final String titre, titreErreur;
  final Future<T> Function(Session s) charger;
  final Widget Function(BuildContext context, T donnees, VoidCallback recharger) contenu;
  @override
  State<_Charge<T>> createState() => _ChargeState<T>();
}

class _ChargeState<T> extends State<_Charge<T>> {
  Future<T>? _f;
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _f ??= widget.charger(SessionScope.of(context));
  }

  void _recharger() => setState(() => _f = widget.charger(SessionScope.of(context)));

  @override
  Widget build(BuildContext context) => FutureBuilder<T>(
        future: _f,
        builder: (context, snap) {
          if (snap.connectionState != ConnectionState.done) {
            return PageParametre(titre: widget.titre, corps: squeletteParametres(context, 8, court: 240, rayon: 0));
          }
          if (snap.hasError) {
            return PageParametre(titre: widget.titre, corps: [titreParametre(context, widget.titreErreur), BoutonParametre('Réessayer', onTap: _recharger)]);
          }
          return widget.contenu(context, snap.data as T, _recharger);
        },
      );
}

void _ouvrir(BuildContext context, Widget ecran) => Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (context) => Scaffold(backgroundColor: YannColors.of(context).fond, body: ecran)),
    );

void _avis(BuildContext context, String texte) => ScaffoldMessenger.maybeOf(context)?.showSnackBar(SnackBar(content: Text(texte)));

String _date(dynamic v) {
  final d = DateTime.tryParse('${v ?? ''}')?.toLocal();
  if (d == null) return '';
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  return '${d.day} ${mois[d.month - 1]} ${d.year}';
}

// --- 108 · Parrainage -------------------------------------------------------

class ParrainageEnDirect extends StatelessWidget {
  const ParrainageEnDirect({super.key});
  @override
  Widget build(BuildContext context) => _Charge<Map<String, dynamic>>(
        titre: 'Parrainage',
        titreErreur: 'Votre invitation n’a pas pu être chargée',
        charger: (s) async => Map<String, dynamic>.from(await s.api.get('/api/referrals/me')),
        contenu: (context, d, recharger) {
          final code = '${d['code'] ?? ''}';
          final lien = '${d['invitationUrl'] ?? d['invitation_url'] ?? ''}';
          if (code.isEmpty && lien.isEmpty) return const ParrainageScreen(vue: VueParrainage.indisponible);
          final dispo = d['availableRewards'] ?? d['rewardsAvailable'];
          return ParrainageScreen(
            vue: VueParrainage.detail,
            code: code,
            lien: lien,
            remises: dispo == null ? 'Vos remises' : '$dispo remise${dispo == 1 ? '' : 's'} disponible${dispo == 1 ? '' : 's'}',
            onCopierCode: () {
              Clipboard.setData(ClipboardData(text: code));
              _avis(context, 'Code copié dans le presse-papiers.');
            },
            onCopierLien: () {
              Clipboard.setData(ClipboardData(text: lien));
              _avis(context, 'Lien copié dans le presse-papiers.');
            },
            onPartager: () => SharePlus.instance.share(ShareParams(text: 'Rejoignez-moi sur Yann : $lien')),
            onFilleuls: () => _ouvrir(context, const _ListeParrainage(remises: false)),
            onRemises: () => _ouvrir(context, const _ListeParrainage(remises: true)),
          );
        },
      );
}

class _ListeParrainage extends StatelessWidget {
  const _ListeParrainage({required this.remises});
  final bool remises;

  static String _statut(String s) => switch (s) {
        'validated' || 'valid' || 'approved' => 'Validé',
        'pending' => 'En attente',
        'rejected' || 'invalid' => 'Non admissible',
        'available' => 'Disponible',
        'reserved' => 'Réservée',
        'used' => 'Utilisée',
        'expired' => 'Expirée',
        _ => s,
      };

  @override
  Widget build(BuildContext context) {
    final titre = remises ? 'Mes remises' : 'Mes filleuls';
    return _Charge<List<Map<String, dynamic>>>(
      titre: titre,
      titreErreur: remises ? 'Les remises n’ont pas pu être chargées' : 'Les filleuls n’ont pas pu être chargés',
      charger: (s) async {
        final d = await s.api.get('/api/referrals/${remises ? 'rewards' : 'referrals'}');
        return remises ? rows(d) : rows(d, 'items');
      },
      contenu: (context, liste, _) {
        if (liste.isEmpty) {
          return PageParametre(titre: titre, corps: [
            titreParametre(context, remises ? 'Aucune remise disponible' : 'Aucun filleul'),
            texteParametre(context, remises ? 'Les remises de parrainage ne sont pas cumulables. Une seule remise de 10 % peut être appliquée à un paiement.' : 'Partagez votre lien pour inviter votre premier filleul.'),
          ]);
        }
        return PageParametre(titre: titre, corps: [
          if (remises) const SectionParametres('10 % sur le badge Yann'),
          for (final r in liste)
            remises
                ? LigneParametre(
                    _statut('${r['status'] ?? ''}'),
                    icone: YannIcons.ticketPourcent,
                    precision: [
                      'Remise de ${r['discount_percent'] ?? 10} %',
                      if (r['expires_at'] != null) 'Expire : ${_date(r['expires_at'])}',
                    ].join('\n'),
                  )
                : LigneParametre(
                    '${r['name'] ?? r['referred_name'] ?? 'Filleul'}${r['username'] != null ? ' · @${r['username']}' : ''}',
                    precision: ['Inscription : ${_date(r['created_at'])}', _statut('${r['status'] ?? r['state'] ?? ''}')].join('\n'),
                    recherche: true,
                  ),
          if (remises) texteParametre(context, 'Les remises de parrainage ne sont pas cumulables. Une seule remise de 10 % peut être appliquée à un paiement.'),
        ]);
      },
    );
  }
}

// --- 102 · Comptes bloqués (/api/me/blocks) ----------------------------------

/// Élément bloqué : compte (déblocage par DELETE /api/me/blocks/:id) ou conversation.
class _Bloque {
  const _Bloque({required this.id, required this.nom, required this.pseudo, this.date, this.conversation = false});
  final String id, nom, pseudo;
  final String? date;
  final bool conversation;
}

class BloquesEnDirect extends StatefulWidget {
  const BloquesEnDirect({super.key});
  @override
  State<BloquesEnDirect> createState() => _BloquesEnDirectState();
}

class _BloquesEnDirectState extends State<BloquesEnDirect> {
  bool _conversations = false;
  List<_Bloque>? _comptes, _convs;
  bool _erreur = false;
  _Bloque? _confirmer;
  bool _envoi = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_comptes == null && !_erreur) _charger();
  }

  Future<void> _charger() async {
    final s = SessionScope.of(context);
    setState(() => _erreur = false);
    try {
      final r = await Future.wait([s.api.get('/api/me/blocks'), s.api.get('/api/me/blocks/conversations')]);
      final comptes = [
        for (final m in rows(r[0]))
          _Bloque(id: '${m['id']}', nom: '${m['name'] ?? 'Membre'}', pseudo: '${m['username'] ?? ''}', date: _date(m['blockedAt'])),
      ];
      final convs = [
        for (final m in rows(r[1]))
          _Bloque(
            id: '${m['conversationId']}',
            nom: '${(m['with'] as Map?)?['name'] ?? 'Conversation'}',
            pseudo: '${(m['with'] as Map?)?['username'] ?? ''}',
            conversation: true,
          ),
      ];
      if (mounted) setState(() => (_comptes = comptes, _convs = convs));
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _debloquer(_Bloque b) async {
    final s = SessionScope.of(context);
    setState(() => _envoi = true);
    try {
      if (b.conversation) {
        await s.api.post('/api/messages/conversations/${b.id}/unblock', s.identity);
      } else {
        await s.api.delete('/api/me/blocks/${b.id}');
      }
      if (!mounted) return;
      setState(() {
        _comptes = [for (final x in _comptes!) if (b.conversation || x.id != b.id) x];
        _convs = [for (final x in _convs!) if (!b.conversation || x.id != b.id) x];
        _confirmer = null;
        _envoi = false;
      });
      _avis(context, b.pseudo.isEmpty ? 'Débloqué' : '@${b.pseudo} débloqué');
    } catch (_) {
      if (!mounted) return;
      setState(() => _envoi = false);
      _avis(context, 'Le déblocage a échoué. Réessayez.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    if (_erreur) return PageParametre(titre: 'Comptes bloqués', corps: [titreParametre(context, 'La liste n’a pas pu être chargée'), BoutonParametre('Réessayer', onTap: _charger)]);
    if (_comptes == null) return PageParametre(titre: 'Comptes bloqués', corps: squeletteParametres(context, 10));
    Widget onglet(String t, bool actif, VoidCallback onTap) => GestureDetector(
          onTap: onTap,
          child: Container(
            height: 44,
            padding: const EdgeInsets.symmetric(horizontal: 8),
            alignment: Alignment.center,
            foregroundDecoration: actif ? BoxDecoration(border: Border(bottom: BorderSide(color: c.bordure))) : null,
            child: Text(t, style: (actif ? YannText.semi12Auto : YannText.regular12).copyWith(color: actif ? c.texte : c.texteSecondaire)),
          ),
        );
    final liste = _conversations ? _convs! : _comptes!;
    final b = _confirmer;
    return PageParametre(
      titre: 'Comptes bloqués',
      hautCorps: 8,
      corps: [
        SizedBox(
          height: 48,
          child: Align(
            alignment: Alignment.topLeft,
            child: Row(children: [
              onglet('Comptes', !_conversations, () => setState(() => _conversations = false)),
              const SizedBox(width: 4),
              onglet('Conversations', _conversations, () => setState(() => _conversations = true)),
            ]),
          ),
        ),
        if (liste.isEmpty) ...[
          titreParametre(context, _conversations ? 'Aucune conversation bloquée' : 'Aucun compte bloqué'),
          texteParametre(context, _conversations ? 'Les conversations que vous bloquez apparaîtront ici.' : 'Les comptes que vous bloquez apparaîtront ici.'),
        ] else
          for (final x in liste) ...[
            if (_conversations)
              LigneParametre('Conversation avec ${x.nom}', precision: x.pseudo.isEmpty ? null : '@${x.pseudo}')
            else ...[
              BlocCompte(nom: x.nom, pseudo: x.pseudo),
              LigneParametre('Compte bloqué', precision: (x.date ?? '').isEmpty ? null : x.date),
            ],
            LigneParametre(x.pseudo.isEmpty ? 'Débloquer' : 'Débloquer @${x.pseudo}', onTap: () => setState(() => _confirmer = x)),
          ],
      ],
      dialogue: b == null
          ? null
          : DialogueParametre(
              titre: b.pseudo.isEmpty ? 'Débloquer ?' : 'Débloquer @${b.pseudo} ?',
              texte: b.conversation
                  ? 'Vous pourrez de nouveau recevoir des messages dans cette conversation.'
                  : 'Cette personne pourra de nouveau interagir avec vous selon vos paramètres de confidentialité.',
              action: _envoi ? 'Déblocage…' : 'Débloquer',
              plein: true,
              onAnnuler: () => setState(() => _confirmer = null),
              onConfirmer: _envoi ? null : () => _debloquer(b),
            ),
    );
  }
}

// --- 124 / 125 · Suppression du compte --------------------------------------

class SuppressionEnDirect extends StatefulWidget {
  const SuppressionEnDirect({super.key});
  @override
  State<SuppressionEnDirect> createState() => _SuppressionEnDirectState();
}

class _SuppressionEnDirectState extends State<SuppressionEnDirect> {
  bool _coche = false;
  bool _confirmation = false;
  bool _envoi = false;
  String? _erreur;
  final _saisie = TextEditingController();

  @override
  void dispose() {
    _saisie.dispose();
    super.dispose();
  }

  Future<void> _supprimer() async {
    final s = SessionScope.of(context);
    final nav = Navigator.of(context);
    setState(() => (_envoi = true, _erreur = null));
    try {
      await s.api.delete('/api/students/${s.id}/account', null, {'confirmation': 'SUPPRIMER'});
      await s.signOut();
      nav.popUntil((r) => r.isFirst);
    } catch (e) {
      if (mounted) setState(() => (_envoi = false, _erreur = 'Le compte n’a pas pu être supprimé. Vous êtes toujours connecté à votre compte.'));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!_confirmation) {
      return _Charge<Map<String, dynamic>>(
        titre: 'Supprimer le compte',
        titreErreur: 'Les informations de suppression n’ont pas pu être chargées',
        charger: (s) async => Map<String, dynamic>.from(await s.api.get('/api/students/${s.id}/account/consequences')),
        contenu: (context, d, _) {
          final abonnement = (d['activeSubscriptions'] ?? 0) as num > 0;
          return PageParametre(titre: 'Supprimer le compte', corps: [
            titreParametre(context, 'Avant de supprimer votre compte'),
            const LigneParametre('Votre profil ne sera plus accessible.', recherche: true),
            LigneParametre('${d['posts'] ?? 0} publication(s) et ${d['comments'] ?? 0} commentaire(s) seront traités selon la politique officielle de suppression.', recherche: true, lignesLibelle: 3),
            LigneParametre('Votre accès à ${d['groups'] ?? 0} groupe(s) et communauté(s) sera perdu.', recherche: true, lignesLibelle: 2),
            const LigneParametre('Les remises de parrainage inutilisées seront perdues.', recherche: true, lignesLibelle: 2),
            if (abonnement) texteParametre(context, 'Votre badge est actif. Consultez son statut et les conditions de renouvellement avant de poursuivre.'),
            texteParametre(context, 'Cette action est irréversible.'),
            GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () => setState(() => _coche = !_coche),
              child: ConsentementParametre('Je comprends les conséquences de la suppression de mon compte.', coche: _coche),
            ),
            BoutonParametre('Continuer', actif: _coche, onTap: () => setState(() => _confirmation = true)),
          ]);
        },
      );
    }
    final s = SessionScope.of(context);
    final exact = _saisie.text.trim() == 'SUPPRIMER';
    return PageParametre(titre: 'Suppression du compte', corps: [
      titreParametre(context, 'Supprimer définitivement le compte ?'),
      LigneParametre('${s.name} · @${s.username}', recherche: true),
      texteParametre(context, 'Votre profil et vos contenus seront traités selon la politique officielle de suppression.'),
      if (_erreur != null) texteParametre(context, _erreur!, erreur: true),
      ChampParametreSaisie(libelle: 'Saisissez SUPPRIMER pour confirmer', controleur: _saisie, onChanged: (_) => setState(() {})),
      BoutonParametre('Annuler', onTap: () => Navigator.maybePop(context)),
      BoutonParametre(_envoi ? 'Suppression…' : 'Supprimer définitivement mon compte', confirmeDanger: true, actif: exact && !_envoi, onTap: _supprimer),
    ]);
  }
}

/// Champ des paramètres éditable (même rendu que [ChampParametre]).
class ChampParametreSaisie extends StatelessWidget {
  const ChampParametreSaisie({super.key, required this.libelle, required this.controleur, this.onChanged});
  final String libelle;
  final TextEditingController controleur;
  final ValueChanged<String>? onChanged;
  @override
  Widget build(BuildContext context) => Material(
        type: MaterialType.transparency,
        child: ChampParametre(libelle, controleur: controleur, oeil: false, onChanged: onChanged),
      );
}

// --- 118 / 119 · Feedback et assistance -------------------------------------

const _secret = 'Ne partagez pas de mot de passe ni d’informations bancaires.';

/// Formulaire envoyé : choix unique, sujet, description, envoi, succès, échec (saisie conservée).
class _Formulaire extends StatefulWidget {
  const _Formulaire({required this.assistance});
  final bool assistance;
  @override
  State<_Formulaire> createState() => _FormulaireState();
}

class _FormulaireState extends State<_Formulaire> {
  static const _types = ['Idée ou suggestion', 'Problème rencontré', 'Expérience générale', 'Autre'];
  static const _categories = {
    'Compte': 'account',
    'Sécurité': 'security',
    'Publication': 'content',
    'Messagerie': 'messages',
    'Parrainage': 'referral',
    'Badge et paiement': 'billing',
    'Signalement': 'report',
    'Autre': 'general',
  };
  late String _choix = widget.assistance ? 'Compte' : _types.first;
  final _sujet = TextEditingController();
  final _description = TextEditingController();
  final _reference = TextEditingController();
  bool _technique = false;
  bool _envoi = false;
  bool _echec = false;
  bool _validation = false;
  Map<String, dynamic>? _resultat;

  static String _numero(String id) => id.isEmpty ? 'Enregistrée' : (id.length > 8 ? id.substring(0, 8) : id).toUpperCase();

  String get _titre => widget.assistance ? 'Contacter l’assistance' : 'Envoyer un feedback';

  @override
  void dispose() {
    _sujet.dispose();
    _description.dispose();
    _reference.dispose();
    super.dispose();
  }

  Future<void> _envoyer() async {
    setState(() => _validation = true);
    if (_sujet.text.trim().isEmpty || _description.text.trim().isEmpty) return;
    final s = SessionScope.of(context);
    setState(() => (_envoi = true, _echec = false));
    try {
      final ref = _reference.text.trim();
      final r = widget.assistance
          ? await s.api.post('/api/member/support/tickets', {
              'subject': _sujet.text.trim(),
              'body': [_description.text.trim(), if (ref.isNotEmpty) 'Référence de paiement : $ref'].join('\n\n'),
              'category': _categories[_choix],
            })
          : await s.api.post('/api/feedbacks', {
              'content': [
                '[$_choix] ${_sujet.text.trim()}',
                _description.text.trim(),
                if (_technique) 'Informations techniques partagées avec l’accord du membre : application mobile Yann.',
              ].join('\n\n'),
            });
      if (mounted) setState(() => (_resultat = r is Map ? Map<String, dynamic>.from(r) : {}, _envoi = false));
    } catch (_) {
      if (mounted) setState(() => (_envoi = false, _echec = true));
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    final r = _resultat;
    if (r != null) {
      return PageParametre(titre: _titre, corps: [
        titreParametre(context, widget.assistance ? 'Votre demande a été envoyée' : 'Merci pour votre retour.'),
        if (widget.assistance) ...[
          LigneParametre('Demande', precision: _numero('${r['id'] ?? ''}'), recherche: true),
          const LigneParametre('Statut', precision: 'Envoyée', recherche: true),
          texteParametre(context, 'L’assistance vous répondra via le canal indiqué.'),
        ] else
          texteParametre(context, 'Votre avis a été envoyé.'),
        BoutonParametre('Retour aux paramètres', onTap: () => Navigator.maybePop(context)),
      ]);
    }
    final choix = widget.assistance ? _categories.keys.toList() : _types;
    final erreurSujet = _validation && _sujet.text.trim().isEmpty;
    final erreurDescription = _validation && _description.text.trim().isEmpty;
    return PageParametre(titre: _titre, corps: [
      if (_echec) texteParametre(context, widget.assistance ? 'Votre demande n’a pas pu être envoyée.' : 'Votre retour n’a pas pu être envoyé.', erreur: true),
      titreParametre(context, widget.assistance ? 'Votre demande' : 'Donner votre avis'),
      SectionParametres(widget.assistance ? 'Catégorie' : 'Type de retour'),
      for (final c in choix) LigneParametre(c, fin: c == _choix ? YannIcons.cercleCoche : YannIcons.cercle, onTap: () => setState(() => _choix = c)),
      ChampParametreSaisie(libelle: 'Sujet', controleur: _sujet, onChanged: (_) => setState(() {})),
      if (erreurSujet) texteParametre(context, 'Renseignez un sujet.', erreur: true),
      ChampParametreSaisie(libelle: 'Description', controleur: _description, onChanged: (_) => setState(() {})),
      if (erreurDescription) texteParametre(context, widget.assistance ? 'Décrivez votre demande.' : 'Décrivez votre retour.', erreur: true),
      if (widget.assistance) ...[
        if (_choix == 'Badge et paiement') ChampParametreSaisie(libelle: 'Référence de paiement facultative', controleur: _reference),
        LigneParametre('Votre adresse e-mail', precision: '${s.user?['email'] ?? 'Adresse du compte'}', recherche: true),
      ] else
        LigneParametre(
          'Partager des informations techniques minimales',
          precision: 'Version de l’application et plateforme uniquement, avec votre accord.',
          lignesPrecision: 3,
          interrupteur: _technique,
          pisteNeutre: !_technique,
          onTap: () => setState(() => _technique = !_technique),
        ),
      texteParametre(context, _secret),
      BoutonParametre(
        _envoi ? 'Envoi…' : _echec ? 'Réessayer' : widget.assistance ? 'Envoyer une demande' : 'Envoyer',
        actif: !_envoi,
        onTap: _envoyer,
      ),
    ]);
  }
}

class AssistanceEnDirect extends StatelessWidget {
  const AssistanceEnDirect({super.key});
  @override
  Widget build(BuildContext context) => const _Formulaire(assistance: true);
}

class FeedbackEnDirect extends StatelessWidget {
  const FeedbackEnDirect({super.key});
  @override
  Widget build(BuildContext context) => const _Formulaire(assistance: false);
}

// --- 99 / 100 / 103 · Réglages du compte (/api/me/settings) ------------------

const audiencesLibelles = {
  'everyone': 'Tout le monde',
  'followers': 'Abonnés',
  'following': 'Comptes suivis',
  'mutuals': 'Abonnements mutuels',
  'nobody': 'Personne',
};

const confidentialiteLibelles = {
  'follow': 'Me suivre',
  'message': 'M’envoyer un message',
  'comment': 'Commenter mes publications',
  'moment_reply': 'Répondre à mes Moments',
  'mention': 'Me mentionner',
  'tag': 'M’identifier',
  'collab': 'M’inviter comme collaborateur',
  'group_add': 'M’ajouter à un groupe privé',
  'see_connections': 'Voir mes abonnés et abonnements',
};

const notificationsLibelles = {
  'likes': 'J’aime',
  'comments': 'Commentaires',
  'followers': 'Nouveaux abonnés',
  'follow_requests': 'Demandes d’abonnement',
  'mentions': 'Mentions',
  'tags': 'Identifications',
  'collaborations': 'Collaborations',
  'messages': 'Messages',
  'private_groups': 'Groupes privés',
  'communities': 'Communautés',
  'reels_moments': 'Reels et Moments',
  'referral': 'Parrainage',
  'badge': 'Badge Yann',
  'brainet': 'Annonces Yann',
};

/// Réglages chargés une fois puis modifiés par PATCH /api/me/settings (avec retour en arrière si l'envoi échoue).
abstract class _ReglagesState<T extends StatefulWidget> extends State<T> {
  Map<String, dynamic>? reglages;
  Object? erreur;
  bool envoi = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (reglages == null && erreur == null) charger();
  }

  Future<void> charger() async {
    setState(() => erreur = null);
    try {
      final r = Map<String, dynamic>.from(await SessionScope.of(context).api.get('/api/me/settings'));
      if (mounted) setState(() => reglages = r);
    } catch (e) {
      if (mounted) setState(() => erreur = e);
    }
  }

  /// Modifie localement puis envoie ; rétablit l'ancienne valeur si l'envoi échoue.
  Future<bool> enregistrer(Map<String, dynamic> corps, void Function(Map<String, dynamic> r) local) async {
    final avant = jsonCopie(reglages!);
    setState(() {
      local(reglages!);
      envoi = true;
    });
    try {
      await SessionScope.of(context).api.patch('/api/me/settings', corps);
      if (mounted) setState(() => envoi = false);
      return true;
    } catch (e) {
      if (mounted) {
        setState(() => (reglages = avant, envoi = false));
        _avis(context, 'Le réglage n’a pas pu être enregistré.');
      }
      return false;
    }
  }

  Widget page(String titre, List<Widget> Function(Map<String, dynamic> r) corps) {
    if (erreur != null) return PageParametre(titre: titre, corps: [titreParametre(context, 'Vos réglages n’ont pas pu être chargés'), BoutonParametre('Réessayer', onTap: charger)]);
    if (reglages == null) return PageParametre(titre: titre, corps: squeletteParametres(context, 10));
    return PageParametre(titre: titre, hautCorps: 8, corps: corps(reglages!));
  }
}

Map<String, dynamic> jsonCopie(Map<String, dynamic> m) => {
      for (final e in m.entries) e.key: e.value is Map ? jsonCopie(Map<String, dynamic>.from(e.value)) : e.value,
    };

class ConfidentialiteEnDirect extends StatefulWidget {
  const ConfidentialiteEnDirect({super.key});
  @override
  State<ConfidentialiteEnDirect> createState() => _ConfidentialiteEnDirectState();
}

class _ConfidentialiteEnDirectState extends _ReglagesState<ConfidentialiteEnDirect> {
  Future<void> _choisir(String cle, String actuelle) async {
    final v = await Navigator.of(context).push<String>(MaterialPageRoute(
      builder: (context) => Scaffold(
        backgroundColor: YannColors.of(context).fond,
        body: _ChoixAudience(titre: 'Qui peut ${confidentialiteLibelles[cle]!.replaceFirst(RegExp(r'^M’|^Me |^Voir '), '').toLowerCase()} ?', actuelle: actuelle),
      ),
    ));
    if (v != null && v != actuelle) await enregistrer({'privacy': {cle: v}}, (r) => (r['privacy'] as Map)[cle] = v);
  }

  @override
  Widget build(BuildContext context) => page('Confidentialité', (r) {
        final prive = r['isPrivate'] == true;
        final p = Map<String, dynamic>.from(r['privacy'] ?? {});
        return [
          const SectionParametres('Visibilité du compte'),
          LigneParametre('Public',
              precision: 'Vos contenus publics sont visibles sur Yann.',
              fin: prive ? YannIcons.cercle : YannIcons.cercleCoche,
              onTap: !prive || envoi ? null : () => enregistrer({'isPrivate': false}, (r) => r['isPrivate'] = false)),
          LigneParametre('Privé',
              precision: 'Seuls les abonnés approuvés voient vos contenus privés.',
              lignesPrecision: 2,
              fin: prive ? YannIcons.cercleCoche : YannIcons.cercle,
              onTap: prive || envoi ? null : () => enregistrer({'isPrivate': true}, (r) => r['isPrivate'] = true)),
          const SectionParametres('Qui peut…'),
          for (final e in confidentialiteLibelles.entries)
            LigneParametre(e.value,
                precision: audiencesLibelles['${p[e.key] ?? 'everyone'}'] ?? '${p[e.key]}',
                onTap: envoi ? null : () => _choisir(e.key, '${p[e.key] ?? 'everyone'}')),
        ];
      });
}

class _ChoixAudience extends StatefulWidget {
  const _ChoixAudience({required this.titre, required this.actuelle});
  final String titre, actuelle;
  @override
  State<_ChoixAudience> createState() => _ChoixAudienceState();
}

class _ChoixAudienceState extends State<_ChoixAudience> {
  late String _v = widget.actuelle;
  @override
  Widget build(BuildContext context) => PageParametre(titre: 'Confidentialité', corps: [
        titreParametre(context, widget.titre),
        for (final e in audiencesLibelles.entries) ChoixParametre(e.value, choisi: e.key == _v, onTap: () => setState(() => _v = e.key)),
        BoutonParametre('Enregistrer', onTap: () => Navigator.pop(context, _v)),
      ]);
}

class NotificationsEnDirect extends StatefulWidget {
  const NotificationsEnDirect({super.key});
  @override
  State<NotificationsEnDirect> createState() => _NotificationsEnDirectState();
}

class _NotificationsEnDirectState extends _ReglagesState<NotificationsEnDirect> {
  @override
  Widget build(BuildContext context) => page('Notifications', (r) {
        final n = Map<String, dynamic>.from(r['notifications'] ?? {});
        final toutes = notificationsLibelles.keys.every((k) => n[k] != false);
        return [
          LigneParametre('Toutes les notifications',
              interrupteur: toutes,
              onTap: () => enregistrer({
                    'notifications': {for (final k in notificationsLibelles.keys) k: !toutes},
                  }, (r) {
                    for (final k in notificationsLibelles.keys) {
                      (r['notifications'] as Map)[k] = !toutes;
                    }
                  })),
          const SectionParametres('Catégories'),
          for (final e in notificationsLibelles.entries)
            LigneParametre(e.value,
                interrupteur: n[e.key] != false,
                onTap: () => enregistrer({'notifications': {e.key: n[e.key] == false}}, (r) => (r['notifications'] as Map)[e.key] = n[e.key] == false)),
          texteParametre(context, 'Les alertes de sécurité restent toujours actives.'),
        ];
      });
}

class LangueEnDirect extends StatefulWidget {
  const LangueEnDirect({super.key});
  @override
  State<LangueEnDirect> createState() => _LangueEnDirectState();
}

class _LangueEnDirectState extends _ReglagesState<LangueEnDirect> {
  static const _langues = {'fr': 'Français', 'en': 'English'};
  @override
  Widget build(BuildContext context) => page('Langue', (r) {
        final l = '${r['language'] ?? 'fr'}';
        return [
          titreParametre(context, 'Langue de l’application'),
          for (final e in _langues.entries)
            ChoixParametre(e.value, choisi: e.key == l, onTap: e.key == l || envoi ? null : () {
              Traduction.instance.definir(e.key);
              enregistrer({'language': e.key}, (r) => r['language'] = e.key);
            }),
          texteParametre(context, 'Les contenus publiés par les membres restent dans leur langue d’origine.'),
        ];
      });
}

// --- 105 · Favoris (/api/favorites) ------------------------------------------

class FavorisEnDirect extends StatefulWidget {
  const FavorisEnDirect({super.key});
  @override
  State<FavorisEnDirect> createState() => _FavorisEnDirectState();
}

class _FavorisEnDirectState extends State<FavorisEnDirect> {
  List<PublicationVue>? _liste;
  bool _erreur = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_liste == null && !_erreur) _charger();
  }

  Future<void> _charger() async {
    final s = SessionScope.of(context);
    setState(() => _erreur = false);
    try {
      final d = await s.api.get('/api/favorites/${s.id}/${s.role}', {'filter': 'all'});
      final liste = [
        for (final f in rows(d))
          if (publicationDepuisApi(Map<String, dynamic>.from(f['details'] ?? f), s.api.mediaUrl) case final p?) p,
      ];
      if (mounted) setState(() => _liste = liste);
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _retirer(PublicationVue p) async {
    final s = SessionScope.of(context);
    final avant = _liste!;
    setState(() => _liste = [for (final x in avant) if (x.id != p.id) x]);
    try {
      await s.api.post('/api/favorites/toggle', {'userId': s.id, 'userType': s.role, 'itemId': p.id, 'itemType': 'post'});
      if (mounted) _avis(context, 'Retiré des favoris');
    } catch (_) {
      if (mounted) {
        setState(() => _liste = avant);
        _avis(context, 'Le favori n’a pas pu être retiré.');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = _liste;
    if (_erreur) return FavorisScreen(erreur: true, entete: false, onReessayer: _charger);
    if (l == null) return const FavorisScreen(chargement: true, entete: false);
    if (l.isEmpty) return const FavorisScreen(vide: true, entete: false);
    return FavorisScreen(
      entete: false,
      favoris: [
        for (final p in l)
          FavoriMedia(
            p.media,
            p.texte.isNotEmpty ? p.texte.split('\n').first : (p.titre.isNotEmpty ? p.titre : 'Publication'),
            '${p.nom} · @${p.pseudo.replaceFirst('@', '')} · ${p.date}',
            onOuvrir: () => DetailPublication.ouvrir(context, p),
            onRetirer: () => _retirer(p),
          ),
      ],
    );
  }
}

// --- 98 · Sécurité (/api/me/sessions, /api/auth/change-password) -------------

class SecuriteEnDirect extends StatefulWidget {
  const SecuriteEnDirect({super.key});
  @override
  State<SecuriteEnDirect> createState() => _SecuriteEnDirectState();
}

class _SecuriteEnDirectState extends State<SecuriteEnDirect> {
  List<Map<String, dynamic>>? _sessions;
  bool _erreur = false;
  Map<String, dynamic>? _confirmer; // session à fermer ; {'tous': true} pour toutes les autres
  bool _envoi = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_sessions == null && !_erreur) _charger();
  }

  Future<void> _charger() async {
    setState(() => _erreur = false);
    try {
      final r = rows(await SessionScope.of(context).api.get('/api/me/sessions'));
      if (mounted) setState(() => _sessions = r);
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  String _derniere(dynamic v) {
    final d = DateTime.tryParse('${v ?? ''}')?.toLocal();
    if (d == null) return '';
    final ecart = DateTime.now().difference(d);
    if (ecart.inMinutes < 5) return 'Actif maintenant';
    if (ecart.inHours < 1) return 'Il y a ${ecart.inMinutes} min';
    if (ecart.inDays < 1) return 'Il y a ${ecart.inHours} h';
    return 'Dernière activité : ${_date(v)}';
  }

  Future<void> _fermer(Map<String, dynamic> cible) async {
    final s = SessionScope.of(context);
    setState(() => _envoi = true);
    try {
      if (cible['tous'] == true) {
        await s.api.post('/api/me/sessions/revoke-others', {});
      } else {
        await s.api.delete('/api/me/sessions/${cible['id']}');
      }
      if (!mounted) return;
      setState(() => (_confirmer = null, _envoi = false));
      _avis(context, cible['tous'] == true ? 'Les autres appareils ont été déconnectés.' : 'L’appareil a été déconnecté.');
      _charger();
    } catch (e) {
      if (!mounted) return;
      setState(() => _envoi = false);
      _avis(context, '$e');
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_erreur) return PageParametre(titre: 'Sécurité', corps: [titreParametre(context, 'La sécurité n’a pas pu être chargée'), BoutonParametre('Réessayer', onTap: _charger)]);
    final sessions = _sessions;
    if (sessions == null) return PageParametre(titre: 'Sécurité', corps: squeletteParametres(context, 10));
    final autres = sessions.where((x) => x['current'] != true).toList();
    final c = _confirmer;
    return PageParametre(
      titre: 'Sécurité',
      hautCorps: 8,
      corps: [
        const SectionParametres('Mot de passe'),
        LigneParametre('Modifier le mot de passe', icone: YannIcons.cle2, onTap: () => _ouvrir(context, const _MotDePasse())),
        const SectionParametres('Sessions actives'),
        for (final x in sessions)
          LigneParametre(
            x['current'] == true ? 'Cet appareil' : '${x['device'] ?? 'Appareil'}',
            icone: '${x['device'] ?? ''}'.toLowerCase().contains('navigateur') || '${x['device'] ?? ''}'.toLowerCase().contains('web') ? YannIcons.ecran : YannIcons.smartphone,
            precision: [if (x['current'] == true) '${x['device'] ?? 'Appareil'}', _derniere(x['lastSeenAt'] ?? x['createdAt'])].where((t) => t.isNotEmpty).join('\n'),
            onTap: x['current'] == true ? null : () => setState(() => _confirmer = x),
          ),
        if (autres.isNotEmpty)
          LigneParametre('Déconnecter tous les autres appareils', icone: YannIcons.deconnexion, danger: true, onTap: () => setState(() => _confirmer = {'tous': true})),
        texteParametre(context, 'Touchez un appareil pour le déconnecter. Pour fermer cette session, utilisez « Déconnexion ».'),
      ],
      hautDialogue: 312,
      dialogue: c == null
          ? null
          : DialogueParametre(
              titre: c['tous'] == true ? 'Déconnecter tous les autres appareils ?' : 'Déconnecter cet appareil ?',
              texte: c['tous'] == true ? 'Cet appareil restera connecté.' : 'Cette session devra se reconnecter pour accéder à votre compte.',
              action: _envoi ? 'Déconnexion…' : (c['tous'] == true ? 'Déconnecter les autres appareils' : 'Déconnecter cet appareil'),
              onAnnuler: () => setState(() => _confirmer = null),
              onConfirmer: _envoi ? null : () => _fermer(c),
            ),
    );
  }
}

class _MotDePasse extends StatefulWidget {
  const _MotDePasse();
  @override
  State<_MotDePasse> createState() => _MotDePasseState();
}

class _MotDePasseState extends State<_MotDePasse> {
  final _actuel = TextEditingController();
  final _nouveau = TextEditingController();
  final _confirmation = TextEditingController();
  String? _erreur;
  bool _envoi = false;
  bool _fait = false;

  @override
  void dispose() {
    _actuel.dispose();
    _nouveau.dispose();
    _confirmation.dispose();
    super.dispose();
  }

  Future<void> _enregistrer() async {
    final n = _nouveau.text;
    String? e;
    if (_actuel.text.isEmpty) {
      e = 'Saisissez votre mot de passe actuel.';
    } else if (!CriteresMotDePasse(n).ok) {
      e = 'Le nouveau mot de passe ne satisfait pas les critères requis.';
    } else if (n != _confirmation.text) {
      e = 'Les deux nouveaux mots de passe sont différents.';
    } else if (n == _actuel.text) {
      e = 'Choisissez un mot de passe différent de l’actuel.';
    }
    setState(() => _erreur = e);
    if (e != null) return;
    final s = SessionScope.of(context);
    setState(() => _envoi = true);
    try {
      final r = await s.api.post('/api/auth/change-password', {'currentPassword': _actuel.text, 'newPassword': n});
      if (r is Map && r['token'] != null) await s.accept('${r['token']}', s.user!, s.role);
      if (mounted) setState(() => (_envoi = false, _fait = true));
    } on ApiException catch (x) {
      if (mounted) setState(() => (_envoi = false, _erreur = x.status == 401 ? 'Le mot de passe actuel est incorrect.' : 'Le mot de passe n’a pas pu être modifié. Vos champs sont conservés.'));
    } catch (_) {
      if (mounted) setState(() => (_envoi = false, _erreur = 'Le mot de passe n’a pas pu être modifié. Vos champs sont conservés.'));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_fait) {
      return PageParametre(titre: 'Sécurité', corps: [
        titreParametre(context, 'Votre mot de passe a été modifié'),
        texteParametre(context, 'Utilisez-le lors de votre prochaine connexion.'),
        BoutonParametre('Retour à la sécurité', onTap: () => Navigator.maybePop(context)),
      ]);
    }
    final k = CriteresMotDePasse(_nouveau.text);
    Widget critere(bool ok, String t) => texteParametre(context, '${ok ? '✓' : '○'} $t', secondaire: !ok);
    return PageParametre(titre: 'Sécurité', corps: [
      titreParametre(context, 'Modifier le mot de passe'),
      ChampParametre('Mot de passe actuel', controleur: _actuel, masque: true),
      ChampParametre('Nouveau mot de passe', controleur: _nouveau, masque: true, onChanged: (_) => setState(() {})),
      critere(k.longueur && !k.tropLong, 'Entre 8 et 72 caractères'),
      critere(k.majuscule && k.minuscule, 'Une majuscule et une minuscule'),
      critere(k.chiffre, 'Au moins un chiffre'),
      ChampParametre('Confirmer le nouveau mot de passe', controleur: _confirmation, masque: true, onChanged: (_) => setState(() {})),
      if (_erreur != null) texteParametre(context, _erreur!, erreur: true),
      BoutonParametre(_envoi ? 'Enregistrement…' : 'Enregistrer', actif: !_envoi, onTap: _enregistrer),
      texteParametre(context, 'Compte Google : gérez le mot de passe depuis votre compte Google.'),
    ]);
  }
}

// --- 98 · Informations personnelles (/api/me/profile, /api/me/email) ----------

class InfosEnDirect extends StatefulWidget {
  const InfosEnDirect({super.key});
  @override
  State<InfosEnDirect> createState() => _InfosEnDirectState();
}

class _InfosEnDirectState extends State<InfosEnDirect> {
  late final Session _s = SessionScope.of(context);
  late final _prenom = TextEditingController(text: '${_s.user?['first_name'] ?? _s.user?['firstName'] ?? ''}');
  late final _nom = TextEditingController(text: '${_s.user?['last_name'] ?? _s.user?['lastName'] ?? ''}');
  late final _pseudo = TextEditingController(text: _s.username);
  final _email = TextEditingController();
  final _motDePasse = TextEditingController();
  String? _erreur, _avisEmail, _erreurEmail;
  bool _envoi = false, _envoiEmail = false;

  @override
  void dispose() {
    for (final c in [_prenom, _nom, _pseudo, _email, _motDePasse]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _enregistrer() async {
    final pseudo = _pseudo.text.trim().toLowerCase().replaceFirst('@', '');
    if (_prenom.text.trim().isEmpty) return setState(() => _erreur = 'Le prénom est requis.');
    if (!RegExp(r'^[a-z0-9._]{3,30}$').hasMatch(pseudo)) return setState(() => _erreur = 'Pseudo invalide : 3 à 30 caractères, lettres, chiffres, points et underscores.');
    setState(() => (_envoi = true, _erreur = null));
    try {
      await _s.api.patch('/api/me/profile', {'firstName': _prenom.text.trim(), 'lastName': _nom.text.trim(), if (pseudo != _s.username) 'username': pseudo});
      await _s.refreshUser();
      if (!mounted) return;
      setState(() => _envoi = false);
      _avis(context, 'Informations enregistrées');
    } on ApiException catch (e) {
      if (mounted) setState(() => (_envoi = false, _erreur = e.status == 409 ? 'Ce pseudo existe déjà.' : e.message));
    } catch (_) {
      if (mounted) setState(() => (_envoi = false, _erreur = 'Vos informations n’ont pas pu être enregistrées.'));
    }
  }

  Future<void> _changerEmail() async {
    final email = _email.text.trim().toLowerCase();
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) return setState(() => _erreurEmail = 'Adresse e-mail invalide.');
    setState(() => (_envoiEmail = true, _erreurEmail = null, _avisEmail = null));
    try {
      await _s.api.post('/api/me/email', {'email': email, 'password': _motDePasse.text});
      if (mounted) setState(() => (_envoiEmail = false, _avisEmail = 'Un lien de confirmation a été envoyé à $email. Il est valable 24 heures.', _motDePasse.text = ''));
    } on ApiException catch (e) {
      if (mounted) setState(() => (_envoiEmail = false, _erreurEmail = e.status == 401 ? 'Mot de passe incorrect.' : e.message));
    } catch (_) {
      if (mounted) setState(() => (_envoiEmail = false, _erreurEmail = 'La demande n’a pas pu être envoyée.'));
    }
  }

  @override
  Widget build(BuildContext context) => PageParametre(titre: 'Informations personnelles', corps: [
        titreParametre(context, 'Profil'),
        ChampParametre('Prénom', controleur: _prenom, oeil: false),
        ChampParametre('Nom', controleur: _nom, oeil: false),
        ChampParametre('Pseudo', controleur: _pseudo, oeil: false),
        if (_erreur != null) texteParametre(context, _erreur!, erreur: true),
        BoutonParametre(_envoi ? 'Enregistrement…' : 'Enregistrer', actif: !_envoi, onTap: _enregistrer),
        titreParametre(context, 'Adresse e-mail'),
        LigneParametre('Adresse actuelle', precision: '${_s.user?['email'] ?? '—'}', recherche: true),
        ChampParametre('Nouvelle adresse e-mail', controleur: _email, oeil: false),
        ChampParametre('Mot de passe actuel', controleur: _motDePasse, masque: true),
        if (_erreurEmail != null) texteParametre(context, _erreurEmail!, erreur: true),
        if (_avisEmail != null) texteParametre(context, _avisEmail!),
        BoutonParametre(_envoiEmail ? 'Envoi…' : 'Changer d’adresse', actif: !_envoiEmail, onTap: _changerEmail),
        texteParametre(context, 'Certaines modifications peuvent nécessiter une nouvelle vérification.'),
      ]);
}

// --- 111 à 116 · Badge Yann (/api/member/badge/*) --------------------------

String _xof(num v) {
  final s = v.round().toString();
  final b = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) b.write(' ');
    b.write(s[i]);
  }
  return '$b FCFA';
}

/// Le badge n'est pas encore ouvert : la page affiche « Bientôt disponible ».
const badgeOuvert = false;

class BadgeEnDirect extends StatefulWidget {
  const BadgeEnDirect({super.key});
  @override
  State<BadgeEnDirect> createState() => _BadgeEnDirectState();
}

/// « Bientôt disponible » : présentation du badge et inscription pour être prévenu.
class BadgeBientot extends StatefulWidget {
  const BadgeBientot({super.key});
  @override
  State<BadgeBientot> createState() => _BadgeBientotState();
}

class _BadgeBientotState extends State<BadgeBientot> {
  bool _inscrit = false, _envoi = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final s = SessionScope.of(context);
    s.api.get('/api/member/badge/waitlist').then((r) {
      if (mounted && r is Map && r['joined'] == true) setState(() => _inscrit = true);
    }, onError: (_) {});
  }

  Future<void> _prevenir() async {
    setState(() => _envoi = true);
    try {
      await SessionScope.of(context).api.post('/api/member/badge/waitlist', const {});
      if (mounted) setState(() => _inscrit = true);
    } catch (_) {
      if (mounted) ScaffoldMessenger.maybeOf(context)?.showSnackBar(const SnackBar(content: Text('Inscription impossible pour le moment.')));
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    Widget avantage(YannIconData i, String t) => Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: c.bordure)),
          child: Row(children: [
            YannIcon(i, taille: 18, couleur: c.texte),
            const SizedBox(width: 12),
            Expanded(child: Text(t, style: YannText.regular14.copyWith(color: c.texte))),
          ]),
        );
    return PageParametre(titre: 'Badge Yann', hautCorps: 24, corps: [
      Center(
        child: Container(
          width: 96,
          height: 96,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(28),
            border: Border.all(color: c.bordure),
            gradient: RadialGradient(center: const Alignment(-0.4, -0.6), radius: 1.2, colors: [c.bordure, c.surface]),
          ),
          child: Center(child: YannIcon(YannIcons.badgeCoche, taille: 44, couleur: c.texte)),
        ),
      ),
      const SizedBox(height: 16),
      Center(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(999), border: Border.all(color: c.bordure)),
          child: Text('Bientôt disponible', style: YannText.semi13.copyWith(color: c.texte)),
        ),
      ),
      const SizedBox(height: 14),
      Text('Le badge Yann arrive bientôt', textAlign: TextAlign.center, style: YannText.titre20.copyWith(color: c.texte)),
      const SizedBox(height: 8),
      Text(
        'Un signe distinctif près de votre nom, la mise en avant de votre profil et des avantages réservés. Nous finalisons son ouverture à tous les membres.',
        textAlign: TextAlign.center,
        style: YannText.regular14.copyWith(height: 1.45, color: c.texteSecondaire),
      ),
      const SizedBox(height: 24),
      avantage(YannIcons.badgeCoche, 'Badge certifié à côté de votre nom'),
      avantage(YannIcons.personnes, 'Profil mis en avant dans les suggestions'),
      avantage(YannIcons.cloche, 'Accès en avant-première aux nouveautés'),
      const SizedBox(height: 14),
      BoutonParametre(
        _inscrit ? 'Vous serez prévenu' : (_envoi ? 'Chargement…' : 'Me prévenir à l’ouverture'),
        actif: !_inscrit && !_envoi,
        onTap: _prevenir,
      ),
    ]);
  }
}

class _BadgeEnDirectState extends State<BadgeEnDirect> {
  Map<String, dynamic>? _statut, _offres;
  bool? _attente;
  bool _erreur = false;
  bool _envoi = false;
  String? _choix;
  String? _avisPaiement;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_statut == null && !_erreur) _charger();
  }

  Future<void> _charger() async {
    final s = SessionScope.of(context);
    setState(() => _erreur = false);
    try {
      final r = await Future.wait([s.api.get('/api/member/badge/status'), s.api.get('/api/member/badge/offers')]);
      final statut = Map<String, dynamic>.from(r[0]);
      bool? attente;
      if (statut['active'] != true && statut['salesOpen'] != true) {
        attente = (await s.api.get('/api/member/badge/waitlist'))['joined'] == true;
      }
      if (mounted) setState(() => (_statut = statut, _offres = Map<String, dynamic>.from(r[1]), _attente = attente));
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _action(Future<dynamic> Function(Session s) appel, String reussite) async {
    setState(() => _envoi = true);
    try {
      await appel(SessionScope.of(context));
      if (!mounted) return;
      setState(() => _envoi = false);
      _avis(context, reussite);
      _charger();
    } catch (e) {
      if (!mounted) return;
      setState(() => _envoi = false);
      _avis(context, '$e');
    }
  }

  Future<void> _payer() async {
    final s = SessionScope.of(context);
    setState(() => (_envoi = true, _avisPaiement = null));
    try {
      final r = await s.api.post('/api/member/badge/checkout', {'offerCode': _choix});
      final url = r is Map ? r['checkoutUrl'] as String? : null;
      if (url != null) await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
      if (mounted) setState(() => (_envoi = false, _avisPaiement = 'Terminez le paiement auprès du prestataire, puis revenez ici. Le badge s’active dès la confirmation du paiement.'));
    } on ApiException catch (e) {
      if (mounted) setState(() => (_envoi = false, _avisPaiement = e.message));
    } catch (_) {
      if (mounted) setState(() => (_envoi = false, _avisPaiement = 'Le paiement n’a pas pu être lancé.'));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!badgeOuvert) return const BadgeBientot();
    if (_erreur) return PageParametre(titre: 'Badge Yann', corps: [titreParametre(context, 'Les offres n’ont pas pu être chargées'), BoutonParametre('Réessayer', onTap: _charger)]);
    final st = _statut;
    if (st == null) return PageParametre(titre: 'Badge Yann', corps: squeletteParametres(context, 8, court: 240, rayon: 0));
    final s = SessionScope.of(context);
    final presentation = [
      titreParametre(context, 'Affirmez votre présence sur Yann'),
      LigneParametre('${s.name} · @${s.username}', precision: 'Badge Yann', recherche: true),
      const LigneParametre('Badge visible sur votre profil', icone: YannIcons.badgeCoche),
      const LigneParametre('Un profil clairement identifiable', icone: YannIcons.utilisateur),
      const LigneParametre('Un abonnement que vous pouvez gérer', icone: YannIcons.recu),
    ];
    if (st['active'] == true) {
      final sub = st['subscription'] is Map ? Map<String, dynamic>.from(st['subscription']) : null;
      final renouvele = st['autoRenew'] == true;
      return PageParametre(titre: 'Badge Yann', corps: [
        ...presentation,
        texteParametre(context, 'Votre badge est actif.'),
        if (st['endsAt'] != null) LigneParametre(renouvele ? 'Prochaine échéance' : 'Actif jusqu’au', precision: _date(st['endsAt']), recherche: true),
        if (st['source'] == 'grant') texteParametre(context, 'Badge attribué par l’équipe Yann.'),
        if (sub != null && st['source'] == 'subscription')
          renouvele
              ? BoutonParametre(_envoi ? 'Annulation…' : 'Annuler le renouvellement',
                  actif: !_envoi, onTap: () => _action((s) => s.api.post('/api/member/badge/subscriptions/${sub['id']}/cancel', {}), 'Le renouvellement a été annulé. Le badge reste actif jusqu’à la fin de la période.'))
              : BoutonParametre(_envoi ? 'Réactivation…' : 'Réactiver le renouvellement',
                  actif: !_envoi, onTap: () => _action((s) => s.api.post('/api/member/badge/subscriptions/${sub['id']}/reactivate', {}), 'Le renouvellement a été réactivé.')),
      ]);
    }
    final offres = [for (final o in (_offres?['offers'] as List? ?? const [])) Map<String, dynamic>.from(o)];
    if (st['salesOpen'] != true || offres.isEmpty) {
      final inscrit = _attente == true;
      return PageParametre(titre: 'Badge Yann', corps: [
        ...presentation,
        texteParametre(context, 'Le badge Yann sera bientôt disponible.'),
        texteParametre(context, inscrit ? 'Vous êtes sur la liste d’attente : nous vous préviendrons à l’ouverture.' : 'Inscrivez-vous pour être prévenu à l’ouverture.'),
        BoutonParametre(
          _envoi ? 'Envoi…' : inscrit ? 'Quitter la liste d’attente' : 'Me prévenir à l’ouverture',
          actif: !_envoi,
          onTap: () => _action(
            (s) => inscrit ? s.api.delete('/api/member/badge/waitlist') : s.api.post('/api/member/badge/waitlist', {}),
            inscrit ? 'Vous avez quitté la liste d’attente.' : 'Vous serez prévenu à l’ouverture du badge.',
          ),
        ),
      ]);
    }
    return PageParametre(titre: 'Badge Yann', corps: [
      ...presentation,
      titreParametre(context, 'Choisir une offre'),
      for (final o in offres)
        ChoixParametre(
          '${o['label']} · ${_xof(o['amount'] as num)}${o['months'] == 12 ? ' par an' : ' par mois'}',
          choisi: _choix == o['code'],
          onTap: () => setState(() => _choix = '${o['code']}'),
        ),
      texteParametre(context, 'Montants en FCFA, toutes taxes comprises selon la réglementation applicable. Le renouvellement peut être annulé à tout moment.'),
      if (_offres?['providerConfigured'] != true) texteParametre(context, 'Le paiement en ligne n’est pas encore disponible.', erreur: true),
      if (_avisPaiement != null) texteParametre(context, _avisPaiement!),
      BoutonParametre(_envoi ? 'Ouverture du paiement…' : 'Continuer', actif: !_envoi && _choix != null && _offres?['providerConfigured'] == true, onTap: _payer),
    ]);
  }
}
