// 08B — sections 111 à 116 branchées sur /api/member/badge et /api/referrals :
// présentation, choix de l'offre, remise de parrainage, récapitulatif et paiement,
// résultat du paiement et gestion de l'abonnement. Mise en page des écrans du Figma
// (« principale »), avec les valeurs réelles à la place des champs officiels.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'badge.dart';
import 'parametres_screen.dart';

String montantXof(num v) {
  final s = v.round().toString();
  final b = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) b.write(' ');
    b.write(s[i]);
  }
  return '$b FCFA';
}

String _date(dynamic v) {
  final d = DateTime.tryParse('${v ?? ''}')?.toLocal();
  if (d == null) return '';
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  return '${d.day} ${mois[d.month - 1]} ${d.year}';
}

Map<String, dynamic> _carte(dynamic v) => v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};

void _avis(BuildContext context, String texte) => ScaffoldMessenger.maybeOf(context)?.showSnackBar(SnackBar(content: Text(texte)));

Future<T?> _ouvrir<T>(BuildContext context, Widget ecran) => Navigator.of(context).push<T>(
      MaterialPageRoute<T>(builder: (context) => Scaffold(backgroundColor: BrainetColors.of(context).fond, body: ecran)),
    );

String _periode(Map<String, dynamic> o) => o['months'] == 12 ? 'par an' : 'par mois';
String _offreNom(Map<String, dynamic> o) => o['months'] == 12 ? 'Annuelle' : 'Mensuelle';

/// Échéance estimée d'une nouvelle souscription (affichage seulement : la date réelle vient du serveur).
String _echeance(Map<String, dynamic> o) {
  final n = DateTime.now();
  return _date(DateTime(n.year, n.month + ((o['months'] as num?)?.toInt() ?? 1), n.day).toIso8601String());
}

/// Bloc d'en-tête des écrans du badge : icône 24, titre 22, texte 13.
Widget _entete(BuildContext context, BrainetIconData icone, String titre, {String? texte}) {
  final c = BrainetColors.of(context);
  return Padding(
    padding: const EdgeInsets.only(top: 16, bottom: 16),
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      BrainetIcon(icone, taille: 24, couleur: c.texte),
      const SizedBox(height: 12),
      Text(titre, style: BrainetText.titre22.copyWith(height: 26.4 / 22, color: c.texte)),
      if (texte != null) ...[
        const SizedBox(height: 12),
        Text(texte, style: BrainetText.regular13.copyWith(height: 18 / 13, color: c.texteSecondaire)),
      ],
    ]),
  );
}

// --- 111 · Présentation ------------------------------------------------------

class BadgeEnDirect extends StatefulWidget {
  const BadgeEnDirect({super.key});
  @override
  State<BadgeEnDirect> createState() => _BadgeEnDirectState();
}

class _BadgeEnDirectState extends State<BadgeEnDirect> {
  Map<String, dynamic>? _statut, _offres;
  bool? _attente;
  bool _erreur = false, _envoi = false;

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
      final statut = _carte(r[0]);
      bool? attente;
      if (statut['active'] != true && statut['salesOpen'] != true) {
        attente = _carte(await s.api.get('/api/member/badge/waitlist'))['joined'] == true;
      }
      if (mounted) setState(() => (_statut = statut, _offres = _carte(r[1]), _attente = attente));
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _listeAttente() async {
    final s = SessionScope.of(context);
    final inscrit = _attente == true;
    setState(() => _envoi = true);
    try {
      inscrit ? await s.api.delete('/api/member/badge/waitlist') : await s.api.post('/api/member/badge/waitlist', {});
      if (!mounted) return;
      setState(() => (_envoi = false, _attente = !inscrit));
      _avis(context, inscrit ? 'Vous avez quitté la liste d’attente.' : 'Vous serez prévenu à l’ouverture du badge.');
    } catch (e) {
      if (!mounted) return;
      setState(() => _envoi = false);
      _avis(context, e is ApiException ? e.message : 'L’opération n’a pas pu aboutir.');
    }
  }

  Future<void> _suite(Widget ecran) async {
    await _ouvrir<void>(context, ecran);
    if (mounted) _charger();
  }

  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    final detail = <Widget>[
      titreParametre(context, 'Affirmez votre présence sur Brainet'),
      LigneParametre('${s.name} · @${s.username}', precision: 'Badge Brainet', recherche: true),
      const LigneParametre('Badge visible sur votre profil', recherche: true),
      const LigneParametre('Un profil clairement identifiable', recherche: true),
      const LigneParametre('Un abonnement que vous pouvez gérer', recherche: true),
    ];
    if (_erreur) {
      return PageParametre(titre: 'Badge Brainet', corps: [...detail, texteParametre(context, 'Les offres n’ont pas pu être chargées.', erreur: true), BoutonParametre('Réessayer', onTap: _charger)]);
    }
    final st = _statut;
    if (st == null) {
      return PageParametre(titre: 'Badge Brainet', corps: [...detail, ...squeletteParametres(context, 4, court: 240, rayon: 0), const BoutonParametre('Voir les offres', actif: false)]);
    }
    final offres = [for (final o in (_offres?['offers'] as List? ?? const [])) _carte(o)];
    final actif = st['active'] == true;
    final ouvert = st['salesOpen'] == true && offres.isNotEmpty;
    final Widget pied;
    if (actif) {
      pied = piedBadge(context, 'Gérer mon abonnement', onTap: () => _suite(GestionBadgeEnDirect(statut: st)));
    } else if (ouvert) {
      pied = piedBadge(context, 'Voir les offres', onTap: () => _suite(OffreEnDirect(offres: offres, paiementDisponible: _offres?['providerConfigured'] == true)));
    } else {
      final inscrit = _attente == true;
      pied = piedBadge(context, _envoi ? 'Envoi…' : inscrit ? 'Quitter la liste d’attente' : 'Me prévenir à l’ouverture', actif: !_envoi, onTap: _listeAttente);
    }
    return PageParametre(titre: 'Badge Brainet', hautCorps: 8, pied: pied, corps: [
      BlocCompte(nom: s.name, pseudo: s.username),
      _entete(context, BrainetIcons.badgeCoche, actif ? 'Votre badge Brainet est actif' : 'Affirmez votre présence sur Brainet',
          texte: actif
              ? (st['source'] == 'grant'
                  ? 'Badge attribué par l’équipe Brainet${st['endsAt'] != null ? ' jusqu’au ${_date(st['endsAt'])}' : ''}.'
                  : st['endsAt'] != null
                      ? '${st['autoRenew'] == true ? 'Prochain renouvellement le' : 'Actif jusqu’au'} ${_date(st['endsAt'])}.'
                      : null)
              : null),
      const LigneParametre('Un badge visible', icone: BrainetIcons.badgeCoche, precision: 'Près de votre nom sur votre profil.'),
      const LigneParametre('Une identification plus claire', icone: BrainetIcons.utilisateur, precision: 'Votre profil est plus facile à reconnaître.'),
      const LigneParametre('Gestion de votre abonnement', icone: BrainetIcons.recu, precision: 'Retrouvez votre offre et vos justificatifs.'),
      if (ouvert) ...[
        const SectionParametres('Offres officielles'),
        for (final o in offres) LigneOfficielle([_offreNom(o), montantXof(o['amount'] as num), _periode(o) == 'par an' ? 'Par an' : 'Par mois']),
        const LigneOfficielle(['Taxes', 'Toutes taxes comprises']),
      ] else if (!actif) ...[
        const SectionParametres('Bientôt disponible'),
        InfoParametre(_attente == true
            ? 'Vous êtes sur la liste d’attente : nous vous préviendrons à l’ouverture.'
            : 'Le badge Brainet sera bientôt disponible. Inscrivez-vous pour être prévenu à l’ouverture.'),
      ],
      const SizedBox(height: 104, child: InfoParametre('Le badge ne constitue pas une vérification d’identité légale ou une certification de compétence. Il ne garantit pas de visibilité.')),
    ]);
  }
}

// --- 112 · Choix de l'offre ------------------------------------------------------

class OffreEnDirect extends StatefulWidget {
  const OffreEnDirect({super.key, required this.offres, required this.paiementDisponible});
  final List<Map<String, dynamic>> offres;
  final bool paiementDisponible;
  @override
  State<OffreEnDirect> createState() => _OffreEnDirectState();
}

class _OffreEnDirectState extends State<OffreEnDirect> {
  Map<String, dynamic>? _choix;

  @override
  Widget build(BuildContext context) {
    final o = _choix;
    return PageParametre(
      titre: 'Choix de l’offre',
      hautCorps: 8,
      pied: piedBadge(context, 'Continuer', actif: o != null && widget.paiementDisponible, onTap: () => _ouvrir<void>(context, PaiementEnDirect(offre: o!))),
      corps: [
        const SectionParametres('Choisissez votre offre'),
        for (final e in widget.offres)
          LigneOfficielle(
            [_offreNom(e), '${montantXof(e['amount'] as num)}  · ${_periode(e)}'],
            fin: identical(e, o) ? BrainetIcons.cercleCoche : BrainetIcons.cercle,
            onTap: () => setState(() => _choix = e),
          ),
        const LigneOfficielle(['Taxes applicables', 'Toutes taxes comprises']),
        LigneOfficielle(['Total de l’offre', o == null ? '—' : montantXof(o['amount'] as num)]),
        const LigneParametre('Renouvellement', precision: 'Automatique, annulable à tout moment'),
        LigneParametre('Prochain renouvellement', precision: o == null ? '—' : _echeance(o)),
        const InfoParametre('L’annulation arrête le renouvellement : le badge reste actif jusqu’à la fin de la période payée.'),
        if (!widget.paiementDisponible)
          const SizedBox(height: 68, child: InfoParametre('Le paiement en ligne n’est pas encore disponible.'))
        else if (o == null)
          const SizedBox(height: 68, child: InfoParametre('Sélectionnez une offre pour continuer.')),
      ],
    );
  }
}

// --- 113 + 114 · Remise et paiement ------------------------------------------------

class PaiementEnDirect extends StatefulWidget {
  const PaiementEnDirect({super.key, required this.offre});
  final Map<String, dynamic> offre;
  @override
  State<PaiementEnDirect> createState() => _PaiementEnDirectState();
}

class _PaiementEnDirectState extends State<PaiementEnDirect> {
  List<Map<String, dynamic>>? _remises;
  String? _remise, _erreur;
  bool _envoi = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_remises == null) _chargerRemises();
  }

  Future<void> _chargerRemises() async {
    try {
      final r = await SessionScope.of(context).api.get('/api/referrals/rewards');
      final n = DateTime.now();
      final l = [
        for (final e in (r is List ? r : const []))
          if (e is Map && '${e['state']}' == 'available' && (DateTime.tryParse('${e['expires_at'] ?? ''}')?.isAfter(n) ?? true)) Map<String, dynamic>.from(e),
      ];
      if (mounted) setState(() => _remises = l);
    } catch (_) {
      // Sans remises lisibles, le paiement reste possible au prix plein.
      if (mounted) setState(() => _remises = const []);
    }
  }

  Map<String, dynamic>? get _remiseChoisie => _remises?.where((r) => '${r['id']}' == _remise).firstOrNull;

  Future<void> _payer() async {
    final s = SessionScope.of(context);
    setState(() => (_envoi = true, _erreur = null));
    try {
      final r = _carte(await s.api.post('/api/member/badge/checkout', {'offerCode': widget.offre['code'], if (_remise != null) 'rewardId': _remise}));
      final url = r['checkoutUrl'] as String?;
      final sub = _carte(r['subscription']);
      if (url == null || sub['id'] == null) throw const FormatException();
      final ouvert = await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
      if (!mounted) return;
      setState(() => _envoi = false);
      if (!ouvert) {
        setState(() => _erreur = 'La page du prestataire n’a pas pu s’ouvrir.');
        return;
      }
      await Navigator.of(context).pushReplacement(MaterialPageRoute<void>(
        builder: (context) => Scaffold(
          backgroundColor: BrainetColors.of(context).fond,
          body: ResultatPaiementEnDirect(abonnementId: '${sub['id']}', offre: widget.offre, montant: (r['amount'] as num?) ?? widget.offre['amount'] as num, remise: _remiseChoisie != null),
        ),
      ));
    } on ApiException catch (e) {
      if (mounted) setState(() => (_envoi = false, _erreur = e.message));
    } catch (_) {
      if (mounted) setState(() => (_envoi = false, _erreur = 'Le paiement n’a pas pu être lancé.'));
    }
  }

  @override
  Widget build(BuildContext context) {
    final o = widget.offre;
    final prix = o['amount'] as num;
    final remise = _remiseChoisie;
    final pourcent = (remise?['discount_percent'] as num?) ?? 10;
    final total = remise == null ? prix : (prix * (100 - pourcent) / 100).round();
    final remises = _remises;
    return PageParametre(
      titre: 'Récapitulatif et paiement',
      hautCorps: 8,
      pied: piedBadge(context, _envoi ? 'Ouverture du paiement…' : 'Payer ${montantXof(total)}', actif: !_envoi && remises != null, onTap: _payer),
      corps: [
        const SectionParametres('Votre offre'),
        LigneParametre('Badge Brainet · ${_offreNom(o)}', precision: _periode(o) == 'par an' ? 'Par an' : 'Par mois'),
        LigneOfficielle(['Prix officiel', montantXof(prix)]),
        const SectionParametres('Remise de parrainage'),
        if (remises == null)
          ...squeletteParametres(context, 1, court: 240, rayon: 0)
        else if (remises.isEmpty)
          const LigneParametre('Aucune remise disponible', precision: 'Vos remises de parrainage apparaîtront ici.')
        else ...[
          for (final r in remises)
            LigneParametre(
              'Remise de ${(r['discount_percent'] as num?) ?? 10} %',
              precision: r['expires_at'] != null ? 'Expire le ${_date(r['expires_at'])}' : 'Sans date d’expiration',
              fin: _remise == '${r['id']}' ? BrainetIcons.cercleCoche : BrainetIcons.cercle,
              onTap: () => setState(() => _remise = _remise == '${r['id']}' ? null : '${r['id']}'),
            ),
          LigneParametre('Sans remise', fin: _remise == null ? BrainetIcons.cercleCoche : BrainetIcons.cercle, onTap: () => setState(() => _remise = null)),
        ],
        const SectionParametres('Total du paiement'),
        LigneOfficielle(['Sous-total', montantXof(prix)]),
        if (remise != null) LigneOfficielle(['Remise', '−$pourcent %']),
        const LigneOfficielle(['Taxes applicables', 'Toutes taxes comprises']),
        LigneOfficielle(['Total maintenant', montantXof(total)]),
        LigneParametre('Prochain renouvellement', precision: _echeance(o)),
        const LigneParametre('Renouvellement', precision: 'Automatique, annulable à tout moment'),
        const SectionParametres('Méthode de paiement'),
        const LigneParametre('Prestataire sécurisé', icone: BrainetIcons.bouclierCoche, precision: 'Le paiement se fait sur la page du prestataire.'),
        if (remise != null) const InfoParametre('La remise est réservée pendant le paiement, puis utilisée dès sa confirmation.'),
        if (_erreur != null) texteParametre(context, _erreur!, erreur: true),
        texteParametre(context, 'En confirmant, vous acceptez les conditions du badge et le renouvellement indiqué.'),
      ],
    );
  }
}

// --- 115 · Résultat du paiement --------------------------------------------------

class ResultatPaiementEnDirect extends StatefulWidget {
  const ResultatPaiementEnDirect({super.key, required this.abonnementId, required this.offre, required this.montant, this.remise = false});
  final String abonnementId;
  final Map<String, dynamic> offre;
  final num montant;
  final bool remise;
  @override
  State<ResultatPaiementEnDirect> createState() => _ResultatPaiementEnDirectState();
}

class _ResultatPaiementEnDirectState extends State<ResultatPaiementEnDirect> with WidgetsBindingObserver {
  Map<String, dynamic>? _abonnement;
  bool _lecture = false, _erreur = false;
  Timer? _minuterie;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_minuterie == null) {
      _actualiser();
      _minuterie = Timer.periodic(const Duration(seconds: 6), (_) => _actualiser());
    }
  }

  // Retour depuis le navigateur du prestataire : relecture immédiate.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _actualiser();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _minuterie?.cancel();
    super.dispose();
  }

  Future<void> _actualiser() async {
    if (_lecture) return;
    _lecture = true;
    try {
      final r = _carte(await SessionScope.of(context).api.get('/api/member/badge/subscriptions/${widget.abonnementId}/receipt'));
      final sub = _carte(r['subscription']);
      if (!mounted) return;
      setState(() => (_abonnement = sub, _erreur = false));
      if ('${sub['status']}' != 'pending') _minuterie?.cancel();
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    } finally {
      _lecture = false;
    }
  }

  Future<void> _abandonner() async {
    try {
      await SessionScope.of(context).api.post('/api/member/badge/subscriptions/${widget.abonnementId}/cancel', {});
    } catch (_) {}
    if (mounted) Navigator.maybePop(context);
  }

  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    final sub = _abonnement;
    final statut = '${sub?['status'] ?? 'pending'}';
    final reference = LigneParametre('Référence du paiement', precision: widget.abonnementId.split('-').first.toUpperCase());
    if (statut == 'active') {
      return PageParametre(titre: 'Résultat du paiement', hautCorps: 8, pied: piedBadge(context, 'Gérer mon abonnement', onTap: () {
        Navigator.of(context).pushReplacement(MaterialPageRoute<void>(
          builder: (context) => Scaffold(backgroundColor: BrainetColors.of(context).fond, body: const GestionBadgeEnDirect()),
        ));
      }), corps: [
        _entete(context, BrainetIcons.badgeCoche, 'Votre badge Brainet est actif', texte: 'Le paiement a été confirmé.'),
        BlocCompte(nom: s.name, pseudo: s.username),
        LigneParametre('Offre', precision: '${_offreNom(widget.offre)} · ${_periode(widget.offre)}'),
        LigneOfficielle(['Montant payé', montantXof((sub?['amount'] as num?) ?? widget.montant)]),
        if (widget.remise) LigneParametre('Remise utilisée', precision: '${(sub?['discount_percent'] as num?) ?? 10} %'),
        if (sub?['starts_at'] != null || sub?['updated_at'] != null) LigneParametre('Date de paiement', precision: _date(sub?['starts_at'] ?? sub?['updated_at'])),
        if (sub?['ends_at'] != null) LigneParametre('Prochain renouvellement', precision: _date(sub?['ends_at'])),
        reference,
      ]);
    }
    if (statut == 'cancelled') {
      return PageParametre(titre: 'Résultat du paiement', corps: [
        titreParametre(context, 'Paiement annulé'),
        texteParametre(context, widget.remise ? 'La remise n’a pas été utilisée.' : 'Aucun montant n’a été prélevé.'),
        BoutonParametre('Retour aux offres', onTap: () => Navigator.maybePop(context)),
      ]);
    }
    if (statut == 'past_due' || statut == 'failed') {
      return PageParametre(titre: 'Résultat du paiement', corps: [
        titreParametre(context, 'Le paiement n’a pas abouti'),
        texteParametre(context, 'Le paiement a été refusé ou n’a pas pu être confirmé.', erreur: true),
        reference,
        if (widget.remise) texteParametre(context, 'La remise n’est pas utilisée.'),
        BoutonParametre('Retour aux offres', onTap: () => Navigator.maybePop(context)),
      ]);
    }
    final c = BrainetColors.of(context);
    return PageParametre(titre: 'Résultat du paiement', corps: [
      Container(
        height: 152,
        padding: const EdgeInsets.fromLTRB(16, 32, 0, 16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          BrainetIcon(BrainetIcons.horloge, taille: 24, couleur: c.texte),
          const SizedBox(height: 12),
          texteParametre(context, 'Paiement en cours de confirmation', secondaire: false),
          const SizedBox(height: 12),
          texteParametre(context, 'Terminez le paiement auprès du prestataire. Cette page se met à jour dès la confirmation.', secondaire: false),
        ]),
      ),
      reference,
      if (widget.remise) texteParametre(context, 'Remise réservée · pas encore utilisée'),
      if (_erreur) texteParametre(context, 'Le statut du paiement n’a pas pu être lu.', erreur: true),
      BoutonParametre('Actualiser', onTap: _actualiser),
      BoutonParametre('Annuler le paiement', plein: false, onTap: _abandonner),
    ]);
  }
}

// --- 116 · Gestion du badge --------------------------------------------------------

class GestionBadgeEnDirect extends StatefulWidget {
  const GestionBadgeEnDirect({super.key, this.statut});
  final Map<String, dynamic>? statut;
  @override
  State<GestionBadgeEnDirect> createState() => _GestionBadgeEnDirectState();
}

class _GestionBadgeEnDirectState extends State<GestionBadgeEnDirect> {
  Map<String, dynamic>? _statut, _recu;
  bool _erreur = false, _envoi = false, _confirmer = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_statut == null && !_erreur) _charger();
  }

  Future<void> _charger() async {
    final s = SessionScope.of(context);
    setState(() => _erreur = false);
    try {
      final st = _carte(await s.api.get('/api/member/badge/status'));
      final sub = _carte(st['subscription']);
      final recu = sub['id'] == null ? null : _carte(await s.api.get('/api/member/badge/subscriptions/${sub['id']}/receipt'));
      if (mounted) setState(() => (_statut = st, _recu = recu));
    } catch (_) {
      if (mounted) setState(() => _erreur = true);
    }
  }

  Future<void> _renouvellement(bool reactiver) async {
    final s = SessionScope.of(context);
    final sub = _carte(_statut?['subscription']);
    setState(() => (_envoi = true, _confirmer = false));
    try {
      await s.api.post('/api/member/badge/subscriptions/${sub['id']}/${reactiver ? 'reactivate' : 'cancel'}', {});
      if (!mounted) return;
      _avis(context, reactiver ? 'Le renouvellement a été réactivé.' : 'Le renouvellement a été annulé. Le badge reste actif jusqu’à la fin de la période.');
      await _charger();
    } catch (e) {
      if (mounted) _avis(context, e is ApiException ? e.message : 'L’opération n’a pas pu aboutir.');
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_erreur) {
      return PageParametre(titre: 'Gestion du badge', corps: [titreParametre(context, 'Votre abonnement n’a pas pu être chargé'), BoutonParametre('Réessayer', onTap: _charger)]);
    }
    final st = _statut;
    if (st == null) return PageParametre(titre: 'Gestion du badge', corps: [titreParametre(context, 'Votre abonnement'), ...squeletteParametres(context, 11, court: 240, rayon: 0)]);
    final s = SessionScope.of(context);
    final c = BrainetColors.of(context);
    final sub = _carte(st['subscription']);
    final offre = _carte(_recu?['offer']);
    final actif = st['active'] == true;
    final abonnement = actif && st['source'] == 'subscription';
    final renouvele = st['autoRenew'] == true;
    final fin = _date(st['endsAt']);
    final paiements = [for (final p in (_recu?['payments'] as List? ?? const [])) _carte(p)];
    final String etat;
    if (!actif) {
      etat = sub.isEmpty ? 'Aucun badge' : (sub['status'] == 'pending' ? 'En attente de confirmation' : 'Expiré');
    } else {
      etat = 'Actif';
    }
    final page = PageParametre(
      titre: 'Gestion du badge',
      hautCorps: 8,
      dialogue: _confirmer
          ? Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12)),
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                titreParametre(context, 'Annuler le renouvellement du badge ?'),
                const SizedBox(height: 8),
                texteParametre(context, 'Votre badge restera actif jusqu’au $fin, puis il sera retiré de votre profil.'),
                const SizedBox(height: 8),
                BoutonParametre('Conserver mon abonnement', onTap: () => setState(() => _confirmer = false)),
                const SizedBox(height: 8),
                BoutonParametre('Confirmer l’annulation', confirmeDanger: true, onTap: () => _renouvellement(false)),
              ]),
            )
          : null,
      hautDialogue: 302,
      corps: [
        BlocCompte(nom: s.name, pseudo: s.username),
        _entete(context, BrainetIcons.badgeCoche, etat,
            texte: actif && fin.isNotEmpty ? (renouvele ? 'Renouvellement le $fin' : 'Actif jusqu’au $fin') : (st['source'] == 'grant' ? 'Badge attribué par l’équipe Brainet.' : null)),
        if (offre.isNotEmpty) ...[
          LigneParametre('Offre', precision: '${_offreNom(offre)} · Badge Brainet'),
          LigneOfficielle(['Prix et périodicité', '${montantXof(offre['amount'] as num)}  · ${_periode(offre)}']),
        ],
        if (sub['starts_at'] != null || sub['created_at'] != null) LigneParametre('Début', precision: _date(sub['starts_at'] ?? sub['created_at'])),
        if (abonnement && fin.isNotEmpty) LigneParametre(renouvele ? 'Prochain renouvellement' : 'Fin du badge', precision: fin),
        if (abonnement)
          renouvele
              ? LigneParametre(_envoi ? 'Annulation…' : 'Annuler le renouvellement', icone: BrainetIcons.cercleCroix, danger: true, onTap: _envoi ? null : () => setState(() => _confirmer = true))
              : LigneParametre(_envoi ? 'Réactivation…' : 'Réactiver le renouvellement', icone: BrainetIcons.recu, onTap: _envoi ? null : () => _renouvellement(true)),
        if (!actif) LigneParametre('Voir les offres', onTap: () => Navigator.maybePop(context)),
        const SectionParametres('Justificatifs'),
        if (paiements.isEmpty)
          texteParametre(context, 'Aucun justificatif disponible.')
        else
          for (final p in paiements)
            LigneOfficielle([
              p['status'] == 'paid' || p['status'] == 'succeeded' || p['status'] == null ? 'Paiement confirmé' : 'Paiement ${p['status']}',
              '${_date(p['created_at'])} · ${montantXof((p['amount'] as num?) ?? sub['amount'] as num? ?? 0)}',
              (sub['discount_percent'] as num? ?? 0) > 0 ? 'Remise : ${sub['discount_percent']} %' : 'Sans remise',
            ], icone: BrainetIcons.recu),
      ],
    );
    return page;
  }
}
