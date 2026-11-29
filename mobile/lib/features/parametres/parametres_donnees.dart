// 08B — sections branchées sur l'API : parrainage (filleuls, remises),
// comptes bloqués, suppression du compte. Mêmes composants que les écrans du Figma.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../ui/icons.dart';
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
      MaterialPageRoute<void>(builder: (context) => Scaffold(backgroundColor: BrainetColors.of(context).fond, body: ecran)),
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
            onPartager: () => SharePlus.instance.share(ShareParams(text: 'Rejoignez-moi sur Brainet : $lien')),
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
          if (remises) const SectionParametres('10 % sur le badge Brainet'),
          for (final r in liste)
            remises
                ? LigneParametre(
                    _statut('${r['status'] ?? ''}'),
                    icone: BrainetIcons.ticketPourcent,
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

// --- 102 · Comptes bloqués --------------------------------------------------

class BloquesEnDirect extends StatefulWidget {
  const BloquesEnDirect({super.key});
  @override
  State<BloquesEnDirect> createState() => _BloquesEnDirectState();
}

class _BloquesEnDirectState extends State<BloquesEnDirect> {
  Map<String, dynamic>? _confirmer;
  bool _envoi = false;

  @override
  Widget build(BuildContext context) => _Charge<List<Map<String, dynamic>>>(
        titre: 'Comptes bloqués',
        titreErreur: 'La liste n’a pas pu être chargée',
        charger: (s) async => rows(await s.api.get('/api/member/blocked')),
        contenu: (context, liste, recharger) {
          if (liste.isEmpty) {
            return PageParametre(titre: 'Comptes bloqués', corps: [
              titreParametre(context, 'Aucun compte bloqué'),
              texteParametre(context, 'Les comptes que vous bloquez apparaîtront ici.'),
            ]);
          }
          String pseudo(Map<String, dynamic> p) => '${p['username'] ?? p['handle'] ?? ''}';
          final c = _confirmer;
          return PageParametre(
            titre: 'Comptes bloqués',
            hautCorps: 8,
            corps: [
              for (final p in liste) ...[
                BlocCompte(nom: '${p['name'] ?? 'Membre'}', pseudo: pseudo(p)),
                LigneParametre('Compte bloqué', precision: _date(p['blocked_at'] ?? p['created_at']).isEmpty ? null : _date(p['blocked_at'] ?? p['created_at'])),
                LigneParametre(pseudo(p).isEmpty ? 'Débloquer' : 'Débloquer @${pseudo(p)}', onTap: () => setState(() => _confirmer = p)),
              ],
            ],
            dialogue: c == null
                ? null
                : DialogueParametre(
                    titre: pseudo(c).isEmpty ? 'Débloquer ce compte ?' : 'Débloquer @${pseudo(c)} ?',
                    texte: 'Cette personne pourra de nouveau interagir avec vous selon vos paramètres de confidentialité.',
                    action: _envoi ? 'Déblocage…' : 'Débloquer',
                    plein: true,
                    onAnnuler: () => setState(() => _confirmer = null),
                    onConfirmer: _envoi
                        ? null
                        : () async {
                            final s = SessionScope.of(context);
                            setState(() => _envoi = true);
                            try {
                              await s.api.post('/api/messages/conversations/${c['conversation_id']}/unblock', s.identity);
                              if (!mounted) return;
                              setState(() => (_confirmer = null, _envoi = false));
                              recharger();
                            } catch (e) {
                              if (!mounted) return;
                              setState(() => _envoi = false);
                              if (context.mounted) _avis(context, '$e');
                            }
                          },
                  ),
          );
        },
      );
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
                if (_technique) 'Informations techniques partagées avec l’accord du membre : application mobile Brainet.',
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
      for (final c in choix) LigneParametre(c, fin: c == _choix ? BrainetIcons.cercleCoche : BrainetIcons.cercle, onTap: () => setState(() => _choix = c)),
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
