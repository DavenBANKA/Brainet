// Figma 02 — Authentification : 10 Vérification e-mail (demande, envoi en
// cours, envoyé, échec) et 11 Résultat (lien ouvert depuis l'e-mail).
import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import 'auth_common.dart';
import 'auth_entree.dart';
import 'auth_ui.dart';

enum EtatVerification { demande, envoi, envoye, echec }

/// Lance la messagerie de l'appareil.
Future<void> ouvrirMessagerie() async {
  try {
    await launchUrl(Uri.parse('mailto:'), mode: LaunchMode.externalApplication);
  } catch (_) {}
}

/// Compte à rebours « Renvoyer le lien · 60 secondes ».
mixin CompteARebours<T extends StatefulWidget> on State<T> {
  Timer? _minuteur;
  int secondes = 0;
  void demarrerCompte([int depuis = 60]) {
    _minuteur?.cancel();
    setState(() => secondes = depuis);
    _minuteur = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      setState(() => secondes = secondes > 0 ? secondes - 1 : 0);
      if (secondes == 0) t.cancel();
    });
  }

  String get libelleRenvoi => secondes > 0 ? 'Renvoyer le lien · $secondes secondes' : 'Renvoyer le lien';

  @override
  void dispose() {
    _minuteur?.cancel();
    super.dispose();
  }
}

/// 10 — Vérifiez votre adresse e-mail.
class VerificationEmailScreen extends StatefulWidget {
  const VerificationEmailScreen({super.key, required this.email, this.etat = EtatVerification.demande, this.onRetour, this.onTermine});
  final String email;
  final EtatVerification etat;
  final VoidCallback? onRetour;
  /// Fin du parcours (adresse déjà vérifiée ou messagerie ouverte).
  final Future<void> Function()? onTermine;
  @override
  State<VerificationEmailScreen> createState() => _VerificationEmailScreenState();
}

class _VerificationEmailScreenState extends State<VerificationEmailScreen> with CompteARebours<VerificationEmailScreen> {
  late EtatVerification etat = widget.etat;
  late String email = widget.email;
  String? message;

  @override
  void initState() {
    super.initState();
    if (etat == EtatVerification.envoye) secondes = 60;
  }

  Future<void> envoyer() async {
    setState(() => etat = EtatVerification.envoi);
    try {
      final r = await SessionScope.of(context).api.post('/api/auth/email/verify/send', {});
      if (!mounted) return;
      if (r is Map && r['alreadyVerified'] == true) {
        await widget.onTermine?.call();
        return;
      }
      setState(() => etat = EtatVerification.envoye);
      demarrerCompte();
    } catch (e) {
      if (!mounted) return;
      setState(() {
        message = messageErreur(e);
        etat = EtatVerification.echec;
      });
    }
  }

  Future<void> modifierEmail() async {
    final nouvelle = await Navigator.push<String>(context, versEcran(const ModifierEmailScreen()));
    if (nouvelle != null && mounted) {
      setState(() {
        email = nouvelle;
        etat = EtatVerification.envoye;
      });
      demarrerCompte();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (etat == EtatVerification.envoye) {
      return AuthPage(
        onRetour: widget.onRetour,
        contenu: [
          const SymboleEtat(icone: YannIcons.courrier),
          Introduction('Consultez votre boîte mail', description: 'Un lien de vérification a été envoyé à $email.'),
          const Aide('Vous ne voyez pas le message ? Pensez à vérifier vos courriers indésirables.'),
        ],
        actions: [
          BoutonYann('Ouvrir ma messagerie', onPressed: () async {
            unawaited(ouvrirMessagerie());
            await widget.onTermine?.call();
          }),
          LienAction(libelleRenvoi, attenue: secondes > 0, onTap: secondes > 0 ? null : envoyer),
        ],
      );
    }
    return AuthPage(
      onRetour: widget.onRetour,
      contenu: [
        const Introduction('Vérifiez votre adresse e-mail', description: 'Nous vous enverrons un lien pour confirmer votre adresse.'),
        CadreValeur(libelle: 'Adresse du compte', valeur: email),
        if (etat == EtatVerification.envoi) const Aide('Envoi de votre lien de vérification…'),
        if (etat == EtatVerification.echec)
          AlerteYann(
            message == null || message!.startsWith('Une erreur') ? 'Le lien n’a pas pu être envoyé. Vérifiez votre connexion et réessayez.' : message!,
            erreur: true,
          ),
      ],
      actions: [
        BoutonYann(
          etat == EtatVerification.echec ? 'Réessayer' : 'Envoyer le lien de vérification',
          onPressed: envoyer,
          enCours: etat == EtatVerification.envoi ? 'Envoi en cours…' : null,
        ),
        LienAction('Modifier mon adresse e-mail', onTap: etat == EtatVerification.envoi ? null : modifierEmail),
      ],
    );
  }
}

/// Changement d'adresse avant vérification (POST /api/me/email).
class ModifierEmailScreen extends StatefulWidget {
  const ModifierEmailScreen({super.key});
  @override
  State<ModifierEmailScreen> createState() => _ModifierEmailScreenState();
}

class _ModifierEmailScreenState extends State<ModifierEmailScreen> {
  final email = TextEditingController();
  final motDePasse = TextEditingController();
  bool masque = true, occupe = false;
  String? erreurEmail, erreur;

  @override
  void dispose() {
    email.dispose();
    motDePasse.dispose();
    super.dispose();
  }

  Future<void> enregistrer() async {
    if (!emailValide(email.text)) {
      setState(() => erreurEmail = 'Saisissez une adresse e-mail valide, par exemple nom@exemple.fr.');
      return;
    }
    setState(() {
      erreurEmail = null;
      erreur = null;
      occupe = true;
    });
    try {
      await SessionScope.of(context).api.post('/api/me/email', {'email': email.text.trim(), 'password': motDePasse.text});
      if (mounted) Navigator.pop(context, email.text.trim());
    } catch (e) {
      if (mounted) setState(() => erreur = messageErreur(e));
    } finally {
      if (mounted) setState(() => occupe = false);
    }
  }

  @override
  Widget build(BuildContext context) => AuthPage(
        contenu: [
          const Introduction('Modifier mon adresse e-mail', description: 'Nous enverrons un lien de confirmation à la nouvelle adresse.'),
          ChampYann(libelle: 'Nouvelle adresse e-mail', controller: email, indication: 'vous@exemple.fr', clavier: TextInputType.emailAddress, erreur: erreurEmail),
          ChampYann(
            libelle: 'Mot de passe',
            controller: motDePasse,
            indication: 'Votre mot de passe',
            masque: masque,
            accessoire: masque ? YannIcons.oeil : YannIcons.oeilBarre,
            onAccessoire: () => setState(() => masque = !masque),
          ),
          if (erreur != null) AlerteYann(erreur!, erreur: true),
        ],
        actions: [BoutonYann('Enregistrer', onPressed: enregistrer, enCours: occupe ? 'Enregistrement…' : null)],
      );
}

enum EtatResultatEmail { verification, verifiee, invalide, dejaConfirmee, inconnu }

/// 11 — Résultat de la vérification (lien `/verify-email/result?token=…`).
class ResultatEmailScreen extends StatefulWidget {
  const ResultatEmailScreen({super.key, this.token, this.etat});
  final String? token;
  /// Pour les captures : état imposé.
  final EtatResultatEmail? etat;
  @override
  State<ResultatEmailScreen> createState() => _ResultatEmailScreenState();
}

class _ResultatEmailScreenState extends State<ResultatEmailScreen> {
  late EtatResultatEmail etat = widget.etat ?? EtatResultatEmail.verification;
  bool envoi = false;

  @override
  void initState() {
    super.initState();
    if (widget.etat == null) WidgetsBinding.instance.addPostFrameCallback((_) => verifier());
  }

  Future<void> verifier() async {
    final s = SessionScope.of(context);
    try {
      await s.api.post('/api/auth/email/verify', {'token': widget.token ?? ''});
      if (mounted) setState(() => etat = EtatResultatEmail.verifiee);
    } catch (_) {
      if (mounted) setState(() => etat = s.user == null ? EtatResultatEmail.inconnu : EtatResultatEmail.invalide);
    }
  }

  void accueil() => Navigator.of(context).popUntil((r) => r.isFirst);
  void connexion() => Navigator.of(context).pushAndRemoveUntil(versEcran(const ConnexionScreen()), (r) => r.isFirst);

  Future<void> nouveauLien() async {
    final s = SessionScope.of(context);
    if (s.user == null) return connexion();
    setState(() => envoi = true);
    try {
      final r = await s.api.post('/api/auth/email/verify/send', {});
      if (!mounted) return;
      if (r is Map && r['alreadyVerified'] == true) {
        setState(() => etat = EtatResultatEmail.dejaConfirmee);
      } else {
        Navigator.of(context).pushReplacement(versEcran(
          VerificationEmailScreen(email: '${s.user?['email'] ?? ''}', etat: EtatVerification.envoye, onTermine: () async => accueil()),
        ));
      }
    } catch (_) {
      if (mounted) setState(() => envoi = false);
    }
  }

  @override
  Widget build(BuildContext context) => switch (etat) {
        EtatResultatEmail.verification => const AuthPage(
            enTete: EnTete.identite,
            hautContenu: 130,
            contenu: [
              SymboleEtat(progression: true),
              Introduction('Vérification de votre adresse…', description: 'Nous vérifions la validité du lien. Patientez un instant.'),
            ],
          ),
        EtatResultatEmail.verifiee => AuthPage(
            enTete: EnTete.identite,
            hautContenu: 130,
            contenu: const [
              SymboleEtat(icone: YannIcons.coche),
              Introduction('Adresse e-mail vérifiée', description: 'Votre adresse a été confirmée. Vous pouvez continuer sur Yann.'),
            ],
            actions: [BoutonYann('Découvrir Yann', onPressed: accueil)],
          ),
        EtatResultatEmail.invalide => AuthPage(
            enTete: EnTete.identite,
            hautContenu: 130,
            contenu: const [
              SymboleEtat(icone: YannIcons.lienRompu),
              Introduction('Ce lien n’est plus valide', description: 'Demandez un nouveau lien pour vérifier votre adresse.'),
            ],
            actions: [
              BoutonYann('Envoyer un nouveau lien', onPressed: nouveauLien, enCours: envoi ? 'Envoi en cours…' : null),
              LienAction('Retour à la connexion', onTap: connexion),
            ],
          ),
        EtatResultatEmail.dejaConfirmee => AuthPage(
            enTete: EnTete.identite,
            hautContenu: 130,
            contenu: const [
              SymboleEtat(icone: YannIcons.coche),
              Introduction('Ce lien a déjà été utilisé', description: 'Votre adresse e-mail est déjà vérifiée.'),
            ],
            actions: [BoutonYann('Continuer', onPressed: accueil)],
          ),
        EtatResultatEmail.inconnu => AuthPage(
            enTete: EnTete.identite,
            hautContenu: 130,
            contenu: const [
              SymboleEtat(icone: YannIcons.aide),
              Introduction(
                'Ce lien a déjà été utilisé',
                description: 'Nous ne pouvons pas confirmer si votre adresse e-mail est vérifiée. Connectez-vous pour vérifier son état ou demandez un nouveau lien.',
              ),
            ],
            actions: [
              BoutonYann('Retour à la connexion', onPressed: connexion),
              LienAction('Demander un nouveau lien', onTap: nouveauLien),
            ],
          ),
      };
}


/// Attente de la confirmation de l'adresse (lien envoyé par Firebase) après
/// l'inscription ou une connexion avec une adresse non confirmée.
/// L'écran détecte seul la confirmation, puis ouvre la session Yann.
class AttenteConfirmationScreen extends StatefulWidget {
  const AttenteConfirmationScreen({super.key, required this.email, this.prenom, this.nom, this.apresConnexion});
  final String email;
  final String? prenom;
  final String? nom;
  /// Après l'ouverture de la session (ex. date de naissance de l'inscription).
  final Future<void> Function()? apresConnexion;
  @override
  State<AttenteConfirmationScreen> createState() => _AttenteConfirmationScreenState();
}

class _AttenteConfirmationScreenState extends State<AttenteConfirmationScreen> with CompteARebours<AttenteConfirmationScreen> {
  Timer? _veille;
  bool occupe = false;
  String? erreur;
  String? info;

  @override
  void initState() {
    super.initState();
    secondes = 60;
    demarrerCompte();
    _veille = Timer.periodic(const Duration(seconds: 4), (_) => verifier(false));
  }

  @override
  void dispose() {
    _veille?.cancel();
    super.dispose();
  }

  Future<void> verifier(bool manuel) async {
    final u = FirebaseAuth.instance.currentUser;
    if (u == null || occupe) {
      if (manuel && u == null) setState(() => erreur = 'Session expirée. Reconnectez-vous avec votre e-mail et votre mot de passe.');
      return;
    }
    try {
      await u.reload();
      final frais = FirebaseAuth.instance.currentUser;
      if (frais != null && frais.emailVerified) {
        await terminer(frais);
      } else if (manuel && mounted) {
        setState(() => erreur = 'Votre adresse n’est pas encore confirmée. Ouvrez le lien reçu par e-mail, puis réessayez.');
      }
    } catch (e) {
      if (manuel && mounted) setState(() => erreur = messageErreur(e));
    }
  }

  Future<void> terminer(User u) async {
    _veille?.cancel();
    setState(() {
      occupe = true;
      erreur = null;
    });
    final s = SessionScope.of(context);
    try {
      await s.connexionFirebase(u, prenom: widget.prenom, nom: widget.nom);
      await widget.apresConnexion?.call();
      if (mounted) Navigator.of(context).popUntil((r) => r.isFirst);
    } catch (e) {
      if (mounted) {
        setState(() {
          occupe = false;
          erreur = messageErreur(e);
        });
      }
    }
  }

  Future<void> renvoyer() async {
    final u = FirebaseAuth.instance.currentUser;
    if (u == null) return;
    try {
      await u.sendEmailVerification();
      if (!mounted) return;
      setState(() {
        info = 'Un nouveau lien vient d’être envoyé.';
        erreur = null;
        secondes = 60;
      });
      demarrerCompte();
    } on FirebaseAuthException catch (e) {
      if (mounted) setState(() => erreur = messageFirebase(e));
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuthPage(
      contenu: [
        const SymboleEtat(icone: YannIcons.courrier),
        Introduction('Confirmez votre adresse e-mail', description: 'Un lien de confirmation a été envoyé à ${widget.email}. Ouvrez-le : cet écran se mettra à jour tout seul.'),
        const Aide('Vous ne voyez pas le message ? Pensez à vérifier vos courriers indésirables.'),
        if (info != null) AlerteYann(info!),
        if (erreur != null) AlerteYann(erreur!, erreur: true),
      ],
      actions: [
        BoutonYann('J’ai confirmé mon adresse', onPressed: occupe ? null : () => verifier(true), enCours: occupe ? 'Connexion…' : null),
        BoutonYann('Ouvrir ma messagerie', secondaire: true, onPressed: () => unawaited(ouvrirMessagerie())),
        LienAction(libelleRenvoi, attenue: secondes > 0, onTap: secondes > 0 ? null : renvoyer),
      ],
    );
  }
}
