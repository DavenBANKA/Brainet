// 08B — parcours des paramètres : liste (97) et ouverture de chaque section.
import 'package:flutter/material.dart';

import '../../core/session.dart';
import '../../ui/tokens.dart';
import 'aide.dart';
import 'apparence.dart';
import 'assistance.dart';
import 'badge.dart';
import 'compte.dart';
import 'comptes_bloques.dart';
import 'confidentialite.dart';
import 'deconnexion.dart';
import 'documents.dart';
import 'favoris.dart';
import 'feedback.dart';
import 'langue.dart';
import 'notifications.dart';
import 'parametres_screen.dart';
import 'parrainage.dart';
import 'securite.dart';
import 'suppression_compte.dart';

/// Écran des paramètres branché : chaque entrée ouvre sa section.
class ParcoursParametres extends StatelessWidget {
  const ParcoursParametres({super.key, this.onVoirProfil});
  final VoidCallback? onVoirProfil;

  /// Écran d'une entrée de la liste (null : entrée gérée à part).
  static Widget? ecranDe(String entree, Session s) => switch (entree) {
        'Informations personnelles' => InfosPersonnellesScreen(nom: s.name, pseudo: s.username, email: '${s.user?['email'] ?? ''}'),
        'Sécurité' => const SecuriteScreen(),
        'Confidentialité' => const ConfidentialiteScreen(),
        'Comptes bloqués' => const ComptesBloquesScreen(),
        'Notifications' => const NotificationsScreen(),
        'Apparence' => const _Apparence(),
        'Langue' => const LangueScreen(),
        'Favoris' => const FavorisScreen(),
        'Parrainage' => const ParrainageScreen(),
        'Badge Brainet' => const BadgeScreen(),
        'Centre d’aide' => const AideScreen(),
        'Envoyer un feedback' => const FeedbackScreen(),
        'Contacter l’assistance' => const AssistanceScreen(),
        'À propos' => const AProposScreen(),
        'Conditions d’utilisation' => const DocumentScreen(conditionsUtilisation),
        'Politique de confidentialité' => const DocumentScreen(politiqueConfidentialite),
        'Déconnexion' => const _Deconnexion(),
        'Supprimer le compte' => const SuppressionCompteScreen(),
        _ => null,
      };

  static void ouvrir(BuildContext context, Widget ecran) => Navigator.of(context).push(
        MaterialPageRoute<void>(builder: (context) => Scaffold(backgroundColor: BrainetColors.of(context).fond, body: ecran)),
      );

  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    return Scaffold(
      backgroundColor: BrainetColors.of(context).fond,
      body: ParametresScreen(
        nom: s.name,
        pseudo: s.username,
        onEntree: (entree) {
          if (entree == 'Voir le profil') {
            onVoirProfil?.call();
            return;
          }
          final ecran = ecranDe(entree, s);
          if (ecran != null) ouvrir(context, ecran);
        },
      ),
    );
  }
}

/// Apparence : choix du thème, enregistré dans la session.
class _Apparence extends StatefulWidget {
  const _Apparence();
  @override
  State<_Apparence> createState() => _ApparenceState();
}

class _ApparenceState extends State<_Apparence> {
  ThemeChoisi? _choix;

  static ThemeChoisi _depuis(ThemeMode m) => switch (m) {
        ThemeMode.light => ThemeChoisi.clair,
        ThemeMode.dark => ThemeChoisi.sombre,
        ThemeMode.system => ThemeChoisi.systeme,
      };

  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    final choix = _choix ?? _depuis(s.themeMode);
    return ApparenceScreen(
      theme: choix,
      onChoisir: (t) => setState(() => _choix = t),
      onEnregistrer: () async {
        await s.setTheme(switch (choix) {
          ThemeChoisi.clair => ThemeMode.light,
          ThemeChoisi.sombre => ThemeMode.dark,
          ThemeChoisi.systeme => ThemeMode.system,
        });
        if (context.mounted) Navigator.maybePop(context);
      },
    );
  }
}

/// Déconnexion : confirmation, puis fermeture de la session.
class _Deconnexion extends StatefulWidget {
  const _Deconnexion();
  @override
  State<_Deconnexion> createState() => _DeconnexionState();
}

class _DeconnexionState extends State<_Deconnexion> {
  VueDeconnexion _vue = VueDeconnexion.principale;

  Future<void> _confirmer() async {
    final s = SessionScope.of(context);
    final navigateur = Navigator.of(context);
    setState(() => _vue = VueDeconnexion.enCours);
    try {
      await s.signOut();
      navigateur.popUntil((r) => r.isFirst);
    } catch (_) {
      if (mounted) setState(() => _vue = VueDeconnexion.echec);
    }
  }

  @override
  Widget build(BuildContext context) => DeconnexionScreen(
        vue: _vue,
        onAnnuler: () => Navigator.maybePop(context),
        onConfirmer: _confirmer,
      );
}
