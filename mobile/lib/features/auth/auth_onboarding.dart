// Figma 02 — Authentification : 06 Conditions, 07 Pseudo, 08 Bienvenue,
// 09 Parrainage (+ états), enchaînés par [ParcoursAccueil].
import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/tokens.dart';
import 'auth_common.dart';
import 'auth_entree.dart';
import 'auth_ui.dart';
import 'auth_verification.dart';

/// Étapes après la création du compte (écran d'accueil tant que le profil
/// n'est pas terminé). La session n'est rafraîchie qu'à la toute fin, pour que
/// l'application ne bascule pas sur le fil au milieu du parcours.
class ParcoursAccueil extends StatefulWidget {
  const ParcoursAccueil({super.key});
  @override
  State<ParcoursAccueil> createState() => _ParcoursAccueilState();
}

enum _Etape { profil, conditions, pseudo, bienvenue, parrainage, verification }

class _ParcoursAccueilState extends State<ParcoursAccueil> {
  // Compte créé par Google (pas de profil saisi à l'inscription) : on commence par nom, prénom, naissance.
  _Etape etape = InvitationEnAttente.profil.isEmpty ? _Etape.profil : _Etape.conditions;
  String pseudo = '';

  Future<void> terminer() async {
    final s = SessionScope.of(context);
    InvitationEnAttente.code = null;
    InvitationEnAttente.profil = {};
    await s.refreshUser();
  }

  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    final ecran = switch (etape) {
      _Etape.profil => ProfilEtapeScreen(
          onRetour: () => s.signOut(),
          onSuivant: () => setState(() => etape = _Etape.conditions),
        ),
      _Etape.conditions => ConditionsScreen(
          onRetour: () => InvitationEnAttente.profil.isEmpty ? s.signOut() : setState(() => etape = _Etape.profil),
          onAccepte: () => setState(() => etape = _Etape.pseudo),
        ),
      _Etape.pseudo => PseudoScreen(
          onRetour: () => setState(() => etape = _Etape.conditions),
          onValide: (p) => setState(() {
            pseudo = p;
            etape = _Etape.bienvenue;
          }),
        ),
      _Etape.bienvenue => BienvenueFinaleScreen(
          prenom: '${s.user?['firstName'] ?? s.user?['first_name'] ?? InvitationEnAttente.profil['firstName'] ?? ''}',
          nom: '${s.user?['lastName'] ?? s.user?['last_name'] ?? InvitationEnAttente.profil['lastName'] ?? ''}',
          pseudo: pseudo,
          onContinuer: () => setState(() => etape = _Etape.parrainage),
        ),
      _Etape.parrainage => ParrainageScreen(
          code: InvitationEnAttente.code,
          depuisLien: InvitationEnAttente.depuisLien,
          onRetour: () => setState(() => etape = _Etape.bienvenue),
          onSuivant: () => setState(() => etape = _Etape.verification),
        ),
      _Etape.verification => VerificationEmailScreen(
          email: '${s.user?['email'] ?? ''}',
          onRetour: () => setState(() => etape = _Etape.parrainage),
          onTermine: terminer,
        ),
    };
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) return;
        if (etape.index > 0) setState(() => etape = _Etape.values[etape.index - 1]);
      },
      child: AnimatedSwitcher(duration: const Duration(milliseconds: 200), child: KeyedSubtree(key: ValueKey(etape), child: ecran)),
    );
  }
}

/// 06 — Conditions.
class ConditionsScreen extends StatefulWidget {
  const ConditionsScreen({super.key, this.accepte = false, this.onRetour, this.onAccepte});
  final bool accepte;
  final VoidCallback? onRetour, onAccepte;
  @override
  State<ConditionsScreen> createState() => _ConditionsScreenState();
}

class _ConditionsScreenState extends State<ConditionsScreen> {
  late bool accepte = widget.accepte;

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    Widget regle(YannIconData icone, String texte) => SizedBox(
          height: 36,
          child: Row(
            children: [
              YannIcon(icone, taille: 22, couleur: c.texte),
              const SizedBox(width: 12),
              Expanded(child: Text(texte, style: YannText.medium13.copyWith(color: c.texte))),
            ],
          ),
        );
    Widget document(String titre, String chemin) => Semantics(
          link: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () => ouvrirDocument(chemin),
            child: SizedBox(
              height: 44,
              child: Row(
                children: [
                  Expanded(child: Text(titre, style: YannText.medium13.copyWith(color: c.texte))),
                  YannIcon(YannIcons.chevronDroite, taille: 18, epaisseur: 1.31, couleur: c.texteSecondaire),
                ],
              ),
            ),
          ),
        );
    final fort = YannText.regular13.copyWith(color: c.texte);
    return AuthPage(
      onRetour: widget.onRetour,
      contenu: [
        const Introduction('Quelques règles avant de commencer', description: 'Pour partager et échanger dans un espace respectueux.'),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: espaces(8, [
            regle(YannIcons.personnes, 'Respecter les autres.'),
            regle(YannIcons.bouclierCoche, 'Garder le contrôle de ses données.'),
            regle(YannIcons.documentCoche, 'Partager du contenu conforme aux règles.'),
          ]),
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            document('Conditions d’utilisation', '/terms'),
            document('Politique de confidentialité', '/terms'),
            document('Règles de la communauté', '/terms'),
            document('Politique de cookies', '/cookies'),
          ],
        ),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            CaseYann(coche: accepte, onChanged: (v) => setState(() => accepte = v)),
            const SizedBox(width: 8),
            Expanded(
              child: GestureDetector(
                onTap: () => setState(() => accepte = !accepte),
                child: Text.rich(
                  TextSpan(children: [
                    const TextSpan(text: 'J’accepte les '),
                    TextSpan(text: 'Conditions d’utilisation', style: fort),
                    const TextSpan(text: ', la '),
                    TextSpan(text: 'Politique de confidentialité', style: fort),
                    const TextSpan(text: ' et l’utilisation des '),
                    TextSpan(text: 'cookies.', style: fort),
                  ]),
                  style: YannText.regular13.copyWith(color: c.texteSecondaire),
                ),
              ),
            ),
          ],
        ),
      ],
      actions: [BoutonYann('Accepter et continuer', actif: accepte, onPressed: widget.onAccepte)],
    );
  }
}

enum EtatPseudo { vide, saisie, verification, disponible, pris, invalide, indisponible }

/// 07 — Pseudo (vérification, disponible, déjà utilisé, format invalide).
class PseudoScreen extends StatefulWidget {
  const PseudoScreen({super.key, this.pseudo = '', this.etat, this.onRetour, this.onValide});
  final String pseudo;
  /// Pour les captures : état imposé (sinon calculé).
  final EtatPseudo? etat;
  final VoidCallback? onRetour;
  final ValueChanged<String>? onValide;
  @override
  State<PseudoScreen> createState() => _PseudoScreenState();
}

class _PseudoScreenState extends State<PseudoScreen> {
  late final champ = TextEditingController(text: widget.pseudo);
  late EtatPseudo etat = widget.etat ?? EtatPseudo.vide;
  Timer? attente;
  bool envoi = false;
  String? erreur;
  int requete = 0;

  @override
  void dispose() {
    attente?.cancel();
    champ.dispose();
    super.dispose();
  }

  void modifie(String brut) {
    final v = brut.replaceAll(RegExp(r'\s'), '').toLowerCase();
    attente?.cancel();
    if (v.isEmpty) return setState(() => etat = EtatPseudo.vide);
    if (brut.contains(' ') || !pseudoValide(v)) return setState(() => etat = EtatPseudo.invalide);
    setState(() => etat = EtatPseudo.verification);
    attente = Timer(const Duration(milliseconds: 450), () => verifier(v));
  }

  Future<void> verifier(String v) async {
    final n = ++requete;
    try {
      final r = await SessionScope.of(context).api.get('/api/students/check-username/${Uri.encodeComponent(v)}');
      if (!mounted || n != requete) return;
      setState(() => etat = r['available'] == true ? EtatPseudo.disponible : EtatPseudo.pris);
    } catch (_) {
      if (mounted && n == requete) setState(() => etat = EtatPseudo.indisponible);
    }
  }

  List<String> get suggestions {
    final s = context.dependOnInheritedWidgetOfExactType<SessionScope>()?.notifier;
    String nettoie(Object? v) => '${v ?? ''}'.toLowerCase().replaceAll(RegExp(r'[^a-z0-9]'), '');
    final p = nettoie(s?.user?['firstName'] ?? s?.user?['first_name'] ?? InvitationEnAttente.profil['firstName']);
    final n = nettoie(s?.user?['lastName'] ?? s?.user?['last_name'] ?? InvitationEnAttente.profil['lastName']);
    final base = champ.text.replaceAll(RegExp(r'[^a-z0-9._]'), '');
    final list = <String>[
      if (p.isNotEmpty && n.isNotEmpty) ...['${p}_${n[0]}', '${p[0]}.$n', '$p.${n[0]}${n[n.length - 1]}'],
      if (base.isNotEmpty) ...['${base}_1', '$base.officiel', '${base}_${DateTime.now().year % 100}'],
    ];
    return list.where(pseudoValide).where((x) => x != champ.text).take(3).toList();
  }

  Future<void> continuer() async {
    final v = champ.text.trim().toLowerCase();
    setState(() {
      envoi = true;
      erreur = null;
    });
    final s = SessionScope.of(context);
    try {
      await s.api.put('/api/students/${s.id}/onboarding', {...InvitationEnAttente.profil, 'username': v});
      widget.onValide?.call(v);
    } catch (e) {
      if (!mounted) return;
      if ('$e'.contains('pris') || '$e'.contains('existe')) {
        setState(() => etat = EtatPseudo.pris);
      } else {
        setState(() => erreur = messageErreur(e));
      }
    } finally {
      if (mounted) setState(() => envoi = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final suggestions = etat == EtatPseudo.pris ? this.suggestions : const <String>[];
    return AuthPage(
      onRetour: widget.onRetour,
      contenu: [
        const Introduction('Comment vous retrouver ?', description: 'Choisissez un pseudo unique pour votre profil Yann.'),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: espaces(12, [
            ChampYann(
              libelle: 'Pseudo',
              controller: champ,
              prefixe: '@',
              onChanged: modifie,
              autofill: const [AutofillHints.newUsername],
              erreur: switch (etat) {
                EtatPseudo.pris => 'Ce pseudo est déjà pris. Essayez-en un autre.',
                EtatPseudo.invalide => '3 à 30 caractères : lettres, chiffres, points et tirets bas, sans espace.',
                EtatPseudo.indisponible => 'Impossible de vérifier ce pseudo pour le moment. Réessayez.',
                _ => null,
              },
            ),
            if (etat == EtatPseudo.verification) const LigneEtat(icone: YannIcons.chargement, texte: 'Vérification de la disponibilité…'),
            if (etat == EtatPseudo.disponible) const LigneEtat(icone: YannIcons.coche, texte: 'Ce pseudo est disponible.', blanc: true),
            const Aide('Vous pourrez le modifier plus tard dans les paramètres.'),
            if (erreur != null) AlerteYann(erreur!, erreur: true),
          ]),
        ),
        if (suggestions.isNotEmpty)
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Essayez plutôt', style: YannText.medium13.copyWith(color: c.texteSecondaire)),
              const SizedBox(height: 12),
              Row(
                children: [
                  for (var i = 0; i < suggestions.length; i++) ...[
                    if (i > 0) const SizedBox(width: 8),
                    SizedBox(
                      width: 108,
                      child: Semantics(
                        button: true,
                        child: GestureDetector(
                          onTap: () {
                            champ.text = suggestions[i];
                            modifie(suggestions[i]);
                          },
                          child: Container(
                            height: 44,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: c.fond,
                              border: Border.all(color: c.bordure),
                              borderRadius: BorderRadius.circular(YannSize.rayonChamp),
                            ),
                            child: Text('@${suggestions[i]}', maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi11.copyWith(color: c.texte)),
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ],
          ),
      ],
      actions: [
        BoutonYann('Continuer', actif: etat == EtatPseudo.disponible, onPressed: continuer, enCours: envoi ? 'Enregistrement…' : null),
      ],
    );
  }
}

/// 08 — Bienvenue finale.
class BienvenueFinaleScreen extends StatelessWidget {
  const BienvenueFinaleScreen({super.key, required this.prenom, required this.nom, required this.pseudo, this.onContinuer});
  final String prenom, nom, pseudo;
  final VoidCallback? onContinuer;

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    final initiales = [prenom, nom].where((e) => e.trim().isNotEmpty).map((e) => e.trim()[0].toUpperCase()).join();
    return AuthPage(
      enTete: EnTete.identite,
      hautContenu: 130,
      contenu: [
        Center(
          child: Container(
            width: 96,
            height: 96,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: c.surface, shape: BoxShape.circle, border: Border.all(color: c.bordure)),
            child: Text(initiales, style: YannText.titre30.copyWith(color: c.texte)),
          ),
        ),
        Introduction(prenom.isEmpty ? 'Bienvenue sur Yann' : 'Bienvenue sur Yann, $prenom', description: 'Votre profil est prêt. Place aux rencontres et aux découvertes.', centre: true),
        Text('@$pseudo', textAlign: TextAlign.center, style: YannText.medium13.copyWith(color: c.texte)),
      ],
      actions: [BoutonYann('Continuer', onPressed: onContinuer)],
    );
  }
}

enum EtatParrainage { saisie, validation, succes, inconnu, personnel, dejaAssocie }

const _texteRemise =
    'Une fois votre e-mail vérifié et votre profil complété, votre parrain reçoit une réduction de 10 % sur le badge payant. Cette réduction est non cumulable.';

/// 09 — Parrainage (saisie, lien d'invitation, validation, succès, erreurs).
class ParrainageScreen extends StatefulWidget {
  const ParrainageScreen({super.key, this.code, this.depuisLien = false, this.etat = EtatParrainage.saisie, this.onRetour, this.onSuivant});
  final String? code;
  final bool depuisLien;
  final EtatParrainage etat;
  final VoidCallback? onRetour, onSuivant;
  @override
  State<ParrainageScreen> createState() => _ParrainageScreenState();
}

class _ParrainageScreenState extends State<ParrainageScreen> {
  late final champ = TextEditingController(text: widget.code ?? '');
  late EtatParrainage etat = widget.etat;
  late bool depuisLien = widget.depuisLien && (widget.code?.isNotEmpty ?? false);

  @override
  void dispose() {
    champ.dispose();
    super.dispose();
  }

  Future<void> valider() async {
    setState(() => etat = EtatParrainage.validation);
    try {
      await SessionScope.of(context).api.post('/api/referrals/attribute', {'code': champ.text.trim().toUpperCase()});
      if (mounted) setState(() => etat = EtatParrainage.succes);
    } catch (e) {
      final m = '$e';
      if (!mounted) return;
      setState(() => etat = m.contains('SELF')
          ? EtatParrainage.personnel
          : m.contains('ALREADY')
              ? EtatParrainage.dejaAssocie
              : EtatParrainage.inconnu);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (etat == EtatParrainage.succes) {
      return AuthPage(
        onRetour: widget.onRetour,
        contenu: const [
          SymboleEtat(icone: YannIcons.coche),
          Introduction('Invitation enregistrée', description: 'Votre invitation a bien été enregistrée.'),
          AlerteYann(_texteRemise),
        ],
        actions: [BoutonYann('Continuer', onPressed: widget.onSuivant)],
      );
    }
    final erreur = switch (etat) {
      EtatParrainage.inconnu => 'Ce code est inconnu. Vérifiez-le auprès de la personne qui vous a invité.',
      EtatParrainage.personnel => 'Vous ne pouvez pas utiliser votre propre code de parrainage. Saisissez le code d’une autre personne.',
      EtatParrainage.dejaAssocie => 'Un parrain est déjà associé à votre compte. Vous ne pouvez pas en attribuer un autre.',
      _ => null,
    };
    final enCours = etat == EtatParrainage.validation;
    return AuthPage(
      onRetour: widget.onRetour,
      contenu: [
        const Introduction('Vous avez été invité ?', description: 'Ajoutez le code de la personne qui vous a fait découvrir Yann.'),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: espaces(12, [
            ChampYann(
              libelle: 'Code de parrainage',
              controller: champ,
              majuscules: true,
              erreur: erreur,
              onChanged: (_) => setState(() {
                depuisLien = false;
                if (etat != EtatParrainage.validation) etat = EtatParrainage.saisie;
              }),
            ),
            // Emplacement de la note « Code d'exemple pour cette maquette » du Figma.
            if (champ.text.trim().isNotEmpty) const Aide('Le code figure dans votre lien ou message d’invitation.'),
          ]),
        ),
        if (depuisLien && etat == EtatParrainage.saisie) const AlerteYann('Un code a été trouvé dans votre lien d’invitation.'),
        if (depuisLien && etat == EtatParrainage.saisie) const Aide('Confirmez ce code pour enregistrer votre invitation. Aucun parrain n’est attribué avant votre validation.'),
        if (enCours) const Aide('Vérification du code… L’invitation n’est pas encore enregistrée.'),
        const AlerteYann(_texteRemise),
      ],
      actions: [
        BoutonYann(
          'Valider le code',
          actif: champ.text.trim().isNotEmpty && etat != EtatParrainage.dejaAssocie,
          onPressed: valider,
          enCours: enCours ? 'Validation en cours…' : null,
        ),
        LienAction('Passer pour le moment', onTap: enCours ? null : widget.onSuivant),
      ],
    );
  }
}

/// Raccourci pour les écrans qui ouvrent l'inscription.
void ouvrirInscription(BuildContext context) => Navigator.push(context, versEcran(const InscriptionScreen()));
