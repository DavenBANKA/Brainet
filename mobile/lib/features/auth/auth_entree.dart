// Figma 02 — Authentification : 01 Lancement, 02 Bienvenue, 03 Connexion,
// 04 Inscription, 05 Première étape du profil.
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'auth_common.dart';
import 'auth_verification.dart';
import 'auth_recuperation.dart';
import 'auth_ui.dart';

Route<T> versEcran<T>(Widget ecran) => MaterialPageRoute<T>(builder: (_) => ecran);

/// 01 — Lancement : symbole centré (116 × 87) sur fond noir.
class LancementScreen extends StatelessWidget {
  const LancementScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: YannColors.of(context).fond,
        body: const Center(child: SymboleYann(largeur: 116, hauteur: 87)),
      );
}

/// 02 — Bienvenue.
class BienvenueScreen extends StatelessWidget {
  const BienvenueScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final safe = MediaQuery.paddingOf(context);
    final lien = YannText.legal11.copyWith(color: c.texte, decoration: TextDecoration.underline, decorationColor: c.texte);
    return Scaffold(
      backgroundColor: c.fond,
      body: Padding(
        padding: EdgeInsets.fromLTRB(24, safe.top + 60, 24, safe.bottom + 20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(children: [
              const SymboleYann(),
              const Spacer(),
              // Comme TikTok : parcourir les publications publiques sans compte.
              Semantics(
                button: true,
                label: 'Découvrir Yann sans compte',
                excludeSemantics: true,
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: () {
                    final nav = Navigator.of(context);
                    if (nav.canPop()) {
                      nav.pop();
                    } else {
                      SessionScope.of(context).setInvite(true);
                    }
                  },
                  child: SizedBox(height: 44, child: Center(child: Text('Découvrir', style: YannText.nom14.copyWith(color: c.texteSecondaire)))),
                ),
              ),
            ]),
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Votre monde.\nVos connexions.', style: YannText.titre40.copyWith(color: c.texte)),
                const SizedBox(height: 20),
                Text(
                  'Partagez vos moments, découvrez de nouvelles idées et échangez avec votre communauté.',
                  style: YannText.texte16.copyWith(color: c.texteSecondaire),
                ),
              ],
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                BoutonYann('Créer un compte', onPressed: () => Navigator.push(context, versEcran(const InscriptionScreen()))),
                const SizedBox(height: 12),
                BoutonYann('Se connecter', secondaire: true, onPressed: () => Navigator.push(context, versEcran(const ConnexionScreen()))),
                const SizedBox(height: 24),
                Text.rich(
                  TextSpan(children: [
                    const TextSpan(text: 'En continuant, vous acceptez nos '),
                    TextSpan(text: 'Conditions d’utilisation', style: lien, recognizer: TapGestureRecognizer()..onTap = () => ouvrirDocument('/terms')),
                    const TextSpan(text: ', notre '),
                    TextSpan(text: 'Politique de confidentialité', style: lien, recognizer: TapGestureRecognizer()..onTap = () => ouvrirDocument('/terms')),
                    const TextSpan(text: ' et l’utilisation des '),
                    TextSpan(text: 'cookies', style: lien, recognizer: TapGestureRecognizer()..onTap = () => ouvrirDocument('/cookies')),
                    const TextSpan(text: '.'),
                  ]),
                  textAlign: TextAlign.center,
                  style: YannText.legal11.copyWith(color: c.texteSecondaire),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// 03 — Connexion.
class ConnexionScreen extends StatefulWidget {
  const ConnexionScreen({super.key, this.email = '', this.erreur});
  final String email;
  final String? erreur;
  @override
  State<ConnexionScreen> createState() => _ConnexionScreenState();
}

class _ConnexionScreenState extends State<ConnexionScreen> {
  late final email = TextEditingController(text: widget.email);
  final motDePasse = TextEditingController();
  bool masque = true;
  bool occupe = false, google = false;
  late String? erreur = widget.erreur;

  @override
  void dispose() {
    email.dispose();
    motDePasse.dispose();
    super.dispose();
  }

  Future<void> connecter() async {
    if (!emailValide(email.text) || motDePasse.text.isEmpty) {
      setState(() => erreur = 'Saisissez votre adresse e-mail et votre mot de passe.');
      return;
    }
    setState(() {
      occupe = true;
      erreur = null;
    });
    final s = SessionScope.of(context);
    try {
      await s.authenticate(email.text, motDePasse.text);
      if (mounted) Navigator.of(context).popUntil((r) => r.isFirst);
    } on EmailNonVerifie catch (e) {
      if (mounted) Navigator.push(context, versEcran(AttenteConfirmationScreen(email: e.email)));
    } catch (e) {
      if (mounted) setState(() => erreur = messageErreur(e));
    } finally {
      if (mounted) setState(() => occupe = false);
    }
  }

  Future<void> viaGoogle() async {
    setState(() {
      google = true;
      erreur = null;
    });
    try {
      if (await connexionGoogle(context) && mounted) Navigator.of(context).popUntil((r) => r.isFirst);
    } catch (e) {
      if (mounted) setState(() => erreur = messageErreur(e));
    } finally {
      if (mounted) setState(() => google = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return AutofillGroup(
      child: AuthPage(
        epaisseurRetour: 1.7,
        contenu: [
          const Introduction('Heureux de vous retrouver', description: 'Connectez-vous à Yann.'),
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              ChampYann(
                libelle: 'Adresse e-mail',
                controller: email,
                indication: 'vous@exemple.fr',
                clavier: TextInputType.emailAddress,
                autofill: const [AutofillHints.email],
                actionClavier: TextInputAction.next,
              ),
              const SizedBox(height: 16),
              ChampYann(
                libelle: 'Mot de passe',
                controller: motDePasse,
                indication: 'Votre mot de passe',
                masque: masque,
                accessoire: masque ? YannIcons.oeil : YannIcons.oeilBarre,
                onAccessoire: () => setState(() => masque = !masque),
                autofill: const [AutofillHints.password],
                erreur: erreur,
                actionClavier: TextInputAction.done,
                onSubmitted: (_) => connecter(),
              ),
              const SizedBox(height: 8),
              LienAction(
                'Mot de passe oublié ?',
                alignement: Alignment.centerRight,
                onTap: () => Navigator.push(context, versEcran(RecuperationScreen(email: email.text))),
              ),
              const SizedBox(height: 8),
              BoutonYann('Se connecter', onPressed: connecter, enCours: occupe ? 'Connexion en cours…' : null),
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SizedBox(
                height: 16,
                child: Row(
                  children: [
                    Expanded(child: Container(height: 1, color: c.bordure)),
                    const SizedBox(width: 16),
                    Text('ou', style: YannText.regular13.copyWith(color: c.texteSecondaire)),
                    const SizedBox(width: 16),
                    Expanded(child: Container(height: 1, color: c.bordure)),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              BoutonGoogle(onPressed: viaGoogle, enCours: google ? 'Connexion en cours…' : null),
            ],
          ),
        ],
        margeActions: const EdgeInsets.fromLTRB(24, 0, 24, 20),
        actions: [
          LienCompte(
            'Nouveau sur Yann ? ',
            'Créer un compte',
            onTap: () => Navigator.pushReplacement(context, versEcran(const InscriptionScreen())),
          ),
        ],
      ),
    );
  }
}

/// 04 — Inscription.
class InscriptionScreen extends StatefulWidget {
  const InscriptionScreen({super.key, this.parrainageOuvert = false});
  final bool parrainageOuvert;
  @override
  State<InscriptionScreen> createState() => _InscriptionScreenState();
}

class _InscriptionScreenState extends State<InscriptionScreen> {
  final email = TextEditingController();
  final motDePasse = TextEditingController();
  final confirmation = TextEditingController();
  late final code = TextEditingController(text: InvitationEnAttente.code ?? '');
  bool masque1 = true, masque2 = true, accepte = false, google = false;
  late bool parrainage = widget.parrainageOuvert || (InvitationEnAttente.code?.isNotEmpty ?? false);
  String? erreurEmail, erreurMotDePasse, erreurConfirmation, erreur;

  @override
  void dispose() {
    for (final c in [email, motDePasse, confirmation, code]) {
      c.dispose();
    }
    super.dispose();
  }

  void continuer() {
    final criteres = CriteresMotDePasse(motDePasse.text);
    setState(() {
      erreurEmail = emailValide(email.text) ? null : 'Saisissez une adresse e-mail valide, par exemple nom@exemple.fr.';
      erreurMotDePasse = criteres.ok
          ? null
          : criteres.tropLong
              ? 'Mot de passe trop long (72 octets maximum).'
              : 'Au moins 8 caractères, dont une majuscule, une minuscule et un chiffre.';
      erreurConfirmation = confirmation.text == motDePasse.text ? null : 'Les mots de passe ne correspondent pas.';
      erreur = accepte ? null : 'Acceptez les Conditions d’utilisation pour continuer.';
    });
    if (erreurEmail != null || erreurMotDePasse != null || erreurConfirmation != null || erreur != null) return;
    final saisi = code.text.trim().toUpperCase();
    if (saisi.isNotEmpty && saisi != InvitationEnAttente.code) {
      InvitationEnAttente.code = saisi;
      InvitationEnAttente.depuisLien = false;
    }
    Navigator.push(context, versEcran(ProfilEtapeScreen(email: email.text.trim(), motDePasse: motDePasse.text)));
  }

  Future<void> viaGoogle() async {
    setState(() {
      google = true;
      erreur = null;
    });
    try {
      if (await connexionGoogle(context) && mounted) Navigator.of(context).popUntil((r) => r.isFirst);
    } catch (e) {
      if (mounted) setState(() => erreur = messageErreur(e));
    } finally {
      if (mounted) setState(() => google = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final lien = YannText.legal11.copyWith(color: c.texte, decoration: TextDecoration.underline, decorationColor: c.texte);
    return AutofillGroup(
      child: AuthPage(
        epaisseurRetour: 1.7,
        contenu: [
          const Introduction('Rejoignez Yann', description: 'Vos premières connexions commencent ici.'),
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: espaces(14, [
              ChampYann(
                libelle: 'Adresse e-mail',
                controller: email,
                indication: 'vous@exemple.fr',
                clavier: TextInputType.emailAddress,
                autofill: const [AutofillHints.email],
                erreur: erreurEmail,
              ),
              ChampYann(
                libelle: 'Mot de passe',
                controller: motDePasse,
                indication: 'Créez un mot de passe',
                masque: masque1,
                accessoire: masque1 ? YannIcons.oeil : YannIcons.oeilBarre,
                onAccessoire: () => setState(() => masque1 = !masque1),
                autofill: const [AutofillHints.newPassword],
                erreur: erreurMotDePasse,
              ),
              ChampYann(
                libelle: 'Confirmation du mot de passe',
                controller: confirmation,
                indication: 'Confirmez votre mot de passe',
                masque: masque2,
                accessoire: masque2 ? YannIcons.oeil : YannIcons.oeilBarre,
                onAccessoire: () => setState(() => masque2 = !masque2),
                autofill: const [AutofillHints.newPassword],
                erreur: erreurConfirmation,
              ),
            ]),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: espaces(12, [
              if (!parrainage)
                Semantics(
                  button: true,
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () => setState(() => parrainage = true),
                    child: const SizedBox(height: 44, child: Align(alignment: Alignment.centerLeft, child: Aide('Vous avez un code de parrainage ?'))),
                  ),
                )
              else
                ChampYann(
                  libelle: 'Code de parrainage',
                  controller: code,
                  indication: 'Saisissez votre code',
                  majuscules: true,
                ),
              Row(
                children: [
                  CaseYann(coche: accepte, onChanged: (v) => setState(() => accepte = v)),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text.rich(
                      TextSpan(children: [
                        const TextSpan(text: 'J’accepte les '),
                        TextSpan(text: 'Conditions d’utilisation', style: lien, recognizer: TapGestureRecognizer()..onTap = () => ouvrirDocument('/terms')),
                        const TextSpan(text: ', la '),
                        TextSpan(text: 'Politique de confidentialité', style: lien, recognizer: TapGestureRecognizer()..onTap = () => ouvrirDocument('/terms')),
                        const TextSpan(text: ' et l’utilisation des '),
                        TextSpan(text: 'cookies', style: lien, recognizer: TapGestureRecognizer()..onTap = () => ouvrirDocument('/cookies')),
                        const TextSpan(text: '.'),
                      ]),
                      style: YannText.legal11.copyWith(color: c.texteSecondaire),
                    ),
                  ),
                ],
              ),
            ]),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: espaces(12, [
              if (erreur != null) AlerteYann(erreur!, erreur: true),
              BoutonYann('Créer mon compte', onPressed: continuer),
              BoutonGoogle(onPressed: viaGoogle, enCours: google ? 'Connexion en cours…' : null),
              LienCompte(
                'Déjà inscrit ? ',
                'Se connecter',
                onTap: () => Navigator.pushReplacement(context, versEcran(const ConnexionScreen())),
              ),
            ]),
          ),
        ],
      ),
    );
  }
}

const genres = ['Femme', 'Homme', 'Non binaire', 'Je préfère ne pas le dire'];
const _valeursGenre = {'Femme': 'female', 'Homme': 'male', 'Non binaire': 'non_binary', 'Je préfère ne pas le dire': 'undisclosed'};

/// 05 — Première étape du profil (étape 1 sur 4) : crée le compte.
class ProfilEtapeScreen extends StatefulWidget {
  const ProfilEtapeScreen({super.key, this.email = '', this.motDePasse = '', this.onSuivant, this.onRetour});
  final String email, motDePasse;

  /// Compte déjà créé (Google…) : on complète le profil sans inscription, puis on passe à l'étape suivante.
  final VoidCallback? onSuivant, onRetour;
  @override
  State<ProfilEtapeScreen> createState() => _ProfilEtapeScreenState();
}

class _ProfilEtapeScreenState extends State<ProfilEtapeScreen> {
  final prenom = TextEditingController();
  final nom = TextEditingController();
  bool _prerempli = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_prerempli || widget.onSuivant == null) return;
    _prerempli = true;
    final u = SessionScope.of(context).user;
    prenom.text = '${u?['firstName'] ?? u?['first_name'] ?? ''}'.trim();
    nom.text = '${u?['lastName'] ?? u?['last_name'] ?? ''}'.trim();
  }
  DateTime? naissance;
  String? genre;
  bool occupe = false;
  String? erreurPrenom, erreurNom, erreurDate, erreur;

  @override
  void dispose() {
    prenom.dispose();
    nom.dispose();
    super.dispose();
  }

  String get dateAffichee {
    final d = naissance;
    if (d == null) return '';
    String two(int v) => v.toString().padLeft(2, '0');
    return '${two(d.day)} / ${two(d.month)} / ${d.year}';
  }

  Future<void> choisirDate() async {
    final now = DateTime.now();
    final d = await showDatePicker(
      context: context,
      initialDate: naissance ?? DateTime(now.year - 20, now.month, now.day),
      firstDate: DateTime(now.year - 120),
      lastDate: now,
      helpText: 'Date de naissance',
      initialEntryMode: DatePickerEntryMode.calendarOnly,
    );
    if (d != null) setState(() => naissance = d);
  }

  Future<void> choisirGenre() async {
    final c = YannColors.of(context);
    final g = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: c.fond,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final g in genres)
              ListTile(
                title: Text(g, style: YannText.regular15.copyWith(color: c.texte)),
                trailing: g == genre ? YannIcon(YannIcons.coche, couleur: c.texte) : null,
                onTap: () => Navigator.pop(context, g),
              ),
          ],
        ),
      ),
    );
    if (g != null) setState(() => genre = g);
  }

  Future<void> continuer() async {
    final now = DateTime.now();
    final d = naissance;
    final age = d == null ? 0 : now.year - d.year - ((now.month < d.month || (now.month == d.month && now.day < d.day)) ? 1 : 0);
    setState(() {
      erreurPrenom = prenom.text.trim().isEmpty ? 'Saisissez votre prénom.' : null;
      erreurNom = nom.text.trim().isEmpty ? 'Saisissez votre nom.' : null;
      erreurDate = d == null ? 'Indiquez votre date de naissance.' : age < 13 ? 'Yann est réservé aux personnes de 13 ans et plus.' : null;
      erreur = null;
    });
    if (erreurPrenom != null || erreurNom != null || erreurDate != null) return;
    setState(() => occupe = true);
    final s = SessionScope.of(context);
    final iso = '${d!.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
    try {
      InvitationEnAttente.profil = {
        'firstName': prenom.text.trim(),
        'lastName': nom.text.trim(),
        'dateOfBirth': iso,
        if (genre != null) 'gender': _valeursGenre[genre],
      };
      if (widget.onSuivant == null) {
        try {
          await s.register({
            'firstName': prenom.text.trim(),
            'lastName': nom.text.trim(),
            'email': widget.email,
            'password': widget.motDePasse,
          });
        } on EmailNonVerifie catch (e) {
          // Compte Firebase créé : la session s'ouvre une fois l'adresse confirmée.
          if (!mounted) return;
          await Navigator.push(context, versEcran(AttenteConfirmationScreen(
            email: e.email,
            prenom: prenom.text.trim(),
            nom: nom.text.trim(),
            apresConnexion: () async {
              try {
                await s.api.patch('/api/me/personal', {'birthDate': iso});
              } catch (_) {}
            },
          )));
          return;
        }
      }
      try {
        await s.api.patch('/api/me/personal', {'birthDate': iso});
      } catch (_) {
        // La date est aussi envoyée avec le pseudo (étape suivante).
      }
      if (!mounted) return;
      if (widget.onSuivant != null) {
        widget.onSuivant!();
      } else {
        Navigator.of(context).popUntil((r) => r.isFirst);
      }
    } catch (e) {
      if (mounted) setState(() => erreur = messageErreur(e));
    } finally {
      if (mounted) setState(() => occupe = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return AuthPage(
      onRetour: widget.onRetour,
      epaisseurRetour: 1.7,
      hautContenu: 16,
      contenu: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Étape 1 sur 4', style: YannText.medium12.copyWith(color: c.texteSecondaire)),
            const SizedBox(height: 12),
            Row(
              children: [
                for (var i = 0; i < 4; i++) ...[
                  if (i > 0) const SizedBox(width: 6),
                  Expanded(child: Container(height: 2, color: i == 0 ? c.texte : c.bordure)),
                ],
              ],
            ),
          ],
        ),
        const Introduction('Faisons connaissance', description: 'Complétez votre profil pour commencer.'),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: espaces(18, [
            ChampYann(libelle: 'Prénom', controller: prenom, indication: 'Votre prénom', autofill: const [AutofillHints.givenName], erreur: erreurPrenom),
            ChampYann(libelle: 'Nom', controller: nom, indication: 'Votre nom', autofill: const [AutofillHints.familyName], erreur: erreurNom),
            ChampYann(
              libelle: 'Date de naissance',
              indication: 'JJ / MM / AAAA',
              valeur: dateAffichee,
              accessoire: YannIcons.calendrier,
              onTap: choisirDate,
              erreur: erreurDate,
            ),
            ChampYann(libelle: 'Genre', indication: 'Sélectionner', valeur: genre, accessoire: YannIcons.chevronBas, onTap: choisirGenre),
            if (erreur != null) AlerteYann(erreur!, erreur: true),
          ]),
        ),
      ],
      actions: [BoutonYann('Continuer', onPressed: continuer, enCours: occupe ? 'Création du compte…' : null)],
    );
  }
}
