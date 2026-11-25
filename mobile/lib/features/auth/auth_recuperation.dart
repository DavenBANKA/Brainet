// Figma 02 — Authentification : 12 Récupération du mot de passe
// (12 demande, 12A adresse invalide / envoi, 12B demande confirmée,
// 12C nouveau mot de passe et ses états, 12D terminé, 12E lien indisponible).
import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'auth_common.dart';
import 'auth_entree.dart';
import 'auth_ui.dart';
import 'auth_verification.dart';

enum EtatRecuperation { demande, invalide, envoi, envoyee }

/// 12 — Mot de passe oublié ?
class RecuperationScreen extends StatefulWidget {
  const RecuperationScreen({super.key, this.email = '', this.etat});
  final String email;
  final EtatRecuperation? etat;
  @override
  State<RecuperationScreen> createState() => _RecuperationScreenState();
}

class _RecuperationScreenState extends State<RecuperationScreen> with CompteARebours<RecuperationScreen> {
  late final champ = TextEditingController(text: widget.email);
  final focus = FocusNode();
  late EtatRecuperation etat = widget.etat ?? EtatRecuperation.demande;
  String? erreur;

  @override
  void initState() {
    super.initState();
    if (etat == EtatRecuperation.envoyee) secondes = 60;
    focus.addListener(() {
      if (!focus.hasFocus && champ.text.trim().isNotEmpty && !emailValide(champ.text)) {
        setState(() => etat = EtatRecuperation.invalide);
      }
    });
  }

  @override
  void dispose() {
    champ.dispose();
    focus.dispose();
    super.dispose();
  }

  Future<void> envoyer() async {
    if (!emailValide(champ.text)) {
      setState(() => etat = EtatRecuperation.invalide);
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      etat = EtatRecuperation.envoi;
      erreur = null;
    });
    try {
      await SessionScope.of(context).api.post('/api/auth/password/forgot', {'email': champ.text.trim()});
      if (!mounted) return;
      setState(() => etat = EtatRecuperation.envoyee);
      demarrerCompte();
    } catch (e) {
      if (mounted) {
        setState(() {
          etat = EtatRecuperation.demande;
          erreur = messageErreur(e);
        });
      }
    }
  }

  void connexion() => Navigator.of(context).pushAndRemoveUntil(versEcran(ConnexionScreen(email: champ.text.trim())), (r) => r.isFirst);

  @override
  Widget build(BuildContext context) {
    if (etat == EtatRecuperation.envoyee) {
      return AuthPage(
        contenu: const [
          SymboleEtat(icone: BrainetIcons.courrier),
          Introduction(
            'Consultez votre boîte mail',
            description: 'Si un compte correspond à cette adresse, vous recevrez un lien pour réinitialiser votre mot de passe.',
          ),
          Aide('Pensez à vérifier vos courriers indésirables. Vous pourrez demander un nouveau lien dans 60 secondes.'),
        ],
        actions: [
          BoutonBrainet('Ouvrir ma messagerie', onPressed: ouvrirMessagerie),
          LienAction(libelleRenvoi, attenue: secondes > 0, onTap: secondes > 0 ? null : envoyer),
          LienAction('Retour à la connexion', onTap: connexion),
        ],
      );
    }
    final envoi = etat == EtatRecuperation.envoi;
    return AuthPage(
      contenu: [
        const Introduction('Mot de passe oublié ?', description: 'Saisissez votre adresse e-mail pour recevoir un lien de récupération.'),
        ChampBrainet(
          libelle: 'Adresse e-mail',
          controller: champ,
          focusNode: focus,
          indication: 'vous@exemple.fr',
          clavier: TextInputType.emailAddress,
          autofill: const [AutofillHints.email],
          actionClavier: TextInputAction.send,
          onSubmitted: (_) => envoyer(),
          onChanged: (_) => setState(() {
            if (etat == EtatRecuperation.invalide && emailValide(champ.text)) etat = EtatRecuperation.demande;
          }),
          erreur: etat == EtatRecuperation.invalide ? 'Saisissez une adresse e-mail valide, par exemple nom@exemple.fr.' : null,
        ),
        if (envoi) const Aide('Envoi de la demande…'),
        if (erreur != null) AlerteBrainet(erreur!, erreur: true),
      ],
      actions: [
        BoutonBrainet(
          'Envoyer le lien',
          actif: emailValide(champ.text) && etat != EtatRecuperation.invalide,
          onPressed: envoyer,
          enCours: envoi ? 'Envoi en cours…' : null,
        ),
        LienAction('Retour à la connexion', onTap: connexion),
      ],
    );
  }
}

enum EtatNouveauMotDePasse { chargement, saisie, enregistrement, termine, indisponible }

/// 12C — Choisissez un nouveau mot de passe (lien `/reset-password?token=…`).
class NouveauMotDePasseScreen extends StatefulWidget {
  const NouveauMotDePasseScreen({
    super.key,
    this.token,
    this.etat,
    this.motDePasse = '',
    this.confirmation = '',
    this.erreurCriteres = false,
  });
  final String? token;
  final EtatNouveauMotDePasse? etat;
  final String motDePasse, confirmation;
  /// Pour les captures : erreur « critères » affichée.
  final bool erreurCriteres;
  @override
  State<NouveauMotDePasseScreen> createState() => _NouveauMotDePasseScreenState();
}

class _NouveauMotDePasseScreenState extends State<NouveauMotDePasseScreen> {
  late final mdp = TextEditingController(text: widget.motDePasse);
  late final confirmation = TextEditingController(text: widget.confirmation);
  final focusMdp = FocusNode();
  bool masque1 = true, masque2 = true;
  late bool montrerCriteres = widget.erreurCriteres;
  late EtatNouveauMotDePasse etat = widget.etat ?? EtatNouveauMotDePasse.chargement;
  String? erreur;

  @override
  void initState() {
    super.initState();
    focusMdp.addListener(() {
      if (!focusMdp.hasFocus && mdp.text.isNotEmpty) setState(() => montrerCriteres = true);
    });
    if (widget.etat == null) WidgetsBinding.instance.addPostFrameCallback((_) => controler());
  }

  @override
  void dispose() {
    mdp.dispose();
    confirmation.dispose();
    focusMdp.dispose();
    super.dispose();
  }

  Future<void> controler() async {
    final token = widget.token ?? '';
    try {
      final r = await SessionScope.of(context).api.get('/api/auth/password/reset/${Uri.encodeComponent(token)}');
      if (mounted) setState(() => etat = r['valid'] == true ? EtatNouveauMotDePasse.saisie : EtatNouveauMotDePasse.indisponible);
    } catch (_) {
      if (mounted) setState(() => etat = token.isEmpty ? EtatNouveauMotDePasse.indisponible : EtatNouveauMotDePasse.saisie);
    }
  }

  Future<void> enregistrer() async {
    setState(() {
      etat = EtatNouveauMotDePasse.enregistrement;
      erreur = null;
    });
    try {
      await SessionScope.of(context).api.post('/api/auth/password/reset', {'token': widget.token ?? '', 'password': mdp.text});
      if (mounted) setState(() => etat = EtatNouveauMotDePasse.termine);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        if ('$e'.contains('expiré') || '$e'.contains('utilisé')) {
          etat = EtatNouveauMotDePasse.indisponible;
        } else {
          etat = EtatNouveauMotDePasse.saisie;
          erreur = messageErreur(e);
        }
      });
    }
  }

  void connexion() => Navigator.of(context).pushAndRemoveUntil(versEcran(const ConnexionScreen()), (r) => r.isFirst);

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    switch (etat) {
      case EtatNouveauMotDePasse.chargement:
        return AuthPage(contenu: const [SymboleEtat(progression: true)]);
      case EtatNouveauMotDePasse.termine:
        return AuthPage(
          enTete: EnTete.identite,
          hautContenu: 130,
          contenu: const [
            SymboleEtat(icone: BrainetIcons.coche),
            Introduction('Mot de passe mis à jour', description: 'Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.'),
          ],
          actions: [BoutonBrainet('Se connecter', onPressed: connexion)],
        );
      case EtatNouveauMotDePasse.indisponible:
        return AuthPage(
          hautContenu: 130,
          contenu: const [
            SymboleEtat(icone: BrainetIcons.lienRompu),
            Introduction('Ce lien n’est plus disponible', description: 'Demandez un nouveau lien pour réinitialiser votre mot de passe.'),
          ],
          actions: [
            BoutonBrainet('Demander un nouveau lien', onPressed: () => Navigator.of(context).pushReplacement(versEcran(const RecuperationScreen()))),
            LienAction('Retour à la connexion', onTap: connexion),
          ],
        );
      case EtatNouveauMotDePasse.saisie:
      case EtatNouveauMotDePasse.enregistrement:
        break;
    }
    final k = CriteresMotDePasse(mdp.text);
    final differents = k.ok && confirmation.text.isNotEmpty && confirmation.text.length >= mdp.text.length && confirmation.text != mdp.text;
    final enCours = etat == EtatNouveauMotDePasse.enregistrement;
    Widget critere(bool ok, String texte) => Text(
          '${ok ? '✓' : '○'}  $texte',
          style: BrainetText.regular13.copyWith(color: ok ? c.texte : c.texteSecondaire),
        );
    return AuthPage(
      contenu: [
        const Introduction('Choisissez un nouveau mot de passe'),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ChampBrainet(
              libelle: 'Nouveau mot de passe',
              controller: mdp,
              focusNode: focusMdp,
              indication: 'Votre nouveau mot de passe',
              masque: masque1,
              accessoire: masque1 ? BrainetIcons.oeil : BrainetIcons.oeilBarre,
              onAccessoire: () => setState(() => masque1 = !masque1),
              autofill: const [AutofillHints.newPassword],
              onChanged: (_) => setState(() {}),
              erreur: montrerCriteres && !k.ok ? 'Votre mot de passe ne remplit pas encore tous les critères.' : null,
            ),
            const SizedBox(height: 12),
            Text('Votre mot de passe doit contenir :', style: BrainetText.medium13.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 8),
            ...espaces(8, [
              critere(k.longueur, 'Au moins 8 caractères'),
              critere(k.majuscule, 'Une majuscule'),
              critere(k.minuscule, 'Une minuscule'),
              critere(k.chiffre, 'Un chiffre'),
            ]),
          ],
        ),
        ChampBrainet(
          libelle: 'Confirmer le mot de passe',
          controller: confirmation,
          indication: 'Confirmez votre mot de passe',
          masque: masque2,
          accessoire: masque2 ? BrainetIcons.oeil : BrainetIcons.oeilBarre,
          onAccessoire: () => setState(() => masque2 = !masque2),
          autofill: const [AutofillHints.newPassword],
          onChanged: (_) => setState(() {}),
          erreur: differents ? 'Les mots de passe ne correspondent pas.' : null,
        ),
        if (erreur != null) AlerteBrainet(erreur!, erreur: true),
      ],
      actions: [
        BoutonBrainet(
          'Enregistrer le mot de passe',
          actif: k.ok && confirmation.text == mdp.text,
          onPressed: enregistrer,
          enCours: enCours ? 'Enregistrement en cours…' : null,
        ),
      ],
    );
  }
}
