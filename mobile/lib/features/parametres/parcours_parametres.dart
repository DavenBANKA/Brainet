// 08B — parcours des paramètres : liste (97) et ouverture de chaque section.
import 'package:flutter/material.dart';

import 'partage_hors_ligne.dart';
import '../../ui/lecteur_fil.dart' show economieDonnees;
import 'package:shared_preferences/shared_preferences.dart';

import '../../core/session.dart';
import '../../ui/tokens.dart';
import '../../ui/icons.dart';
import '../profil/parametres_apercu.dart';
import 'aide.dart';
import 'apparence.dart';
import 'deconnexion.dart';
import '../auth/auth_common.dart' show ouvrirDocument, siteYann;
import 'documents.dart';
import 'parametres_donnees.dart';
import 'licences.dart';
import 'parametres_screen.dart';

/// Écran des paramètres branché : chaque entrée ouvre sa section.
class ParcoursParametres extends StatelessWidget {
  const ParcoursParametres({super.key, this.onVoirProfil});
  final VoidCallback? onVoirProfil;

  /// Écran d'une entrée de la liste (null : entrée gérée à part).
  static Widget? ecranDe(String entree, Session s) => switch (entree) {
        'Informations personnelles' => const InfosEnDirect(),
        'Sécurité' => const SecuriteEnDirect(),
        'Confidentialité' => const ConfidentialiteEnDirect(),
        'Comptes bloqués' => const BloquesEnDirect(),
        'Notifications' => const NotificationsEnDirect(),
        'Apparence' => const _Apparence(),
        'Langue' => const LangueEnDirect(),
        'Économie de données' => const _EconomieDonnees(),
        'Favoris' => const FavorisEnDirect(),
        'Parrainage' => const ParrainageEnDirect(),
        'Badge Yann' => const BadgeEnDirect(),
        'Centre d’aide' => const _Aide(),
        'Envoyer un feedback' => const FeedbackEnDirect(),
        'Contacter l’assistance' => const AssistanceEnDirect(),
        'À propos' => const _APropos(),
        'Déconnexion' => const _Deconnexion(),
        'Supprimer le compte' => const SuppressionEnDirect(),
        _ => null,
      };

  static void ouvrir(BuildContext context, Widget ecran) => Navigator.of(context).push(
        MaterialPageRoute<void>(builder: (context) => Scaffold(backgroundColor: YannColors.of(context).fond, body: ecran)),
      );

  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    return Scaffold(
      backgroundColor: YannColors.of(context).fond,
      body: ParametresScreen(
        nom: s.name,
        pseudo: s.username,
        onEntree: (entree) {
          if (entree == 'Voir le profil') {
            onVoirProfil?.call();
            return;
          }
          if (documentsWeb.containsKey(entree)) {
            ouvrirDocument(documentsWeb[entree]!);
            return;
          }
          final ecran = ecranDe(entree, s);
          if (ecran != null) ouvrir(context, ecran);
        },
      ),
    );
  }
}

/// 08A — section 95 : aperçu des paramètres ouvert depuis le profil ; chaque
/// entrée ouvre la section branchée, « Tous les paramètres » la liste complète.
class ApercuParametresEnDirect extends StatelessWidget {
  const ApercuParametresEnDirect({super.key, this.onVoirProfil});
  final VoidCallback? onVoirProfil;

  static const _sections = {
    'compte': 'Informations personnelles',
    'confidentialite': 'Confidentialité',
    'securite': 'Sécurité',
    'notifications': 'Notifications',
    'apparence': 'Apparence',
    'langue': 'Langue',
    'bloques': 'Comptes bloqués',
    'favoris': 'Favoris',
    'badge': 'Badge Yann',
    'parrainage': 'Parrainage',
    'aide': 'Centre d’aide',
    'a-propos': 'À propos',
  };

  @override
  Widget build(BuildContext context) {
    final s = SessionScope.of(context);
    void ouvrir(String cle) {
      final ecran = ParcoursParametres.ecranDe(_sections[cle] ?? '', s);
      if (ecran != null) ParcoursParametres.ouvrir(context, ecran);
    }

    return ApercuParametres(
      version: versionApplication,
      groupes: [
        ...ApercuParametres.groupesParDefaut(ouvrir: ouvrir, onDeconnexion: () => ParcoursParametres.ouvrir(context, const _Deconnexion())),
        [
          EntreeParametres(
            YannIcons.reglages,
            'Tous les paramètres',
            onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => ParcoursParametres(onVoirProfil: onVoirProfil))),
          ),
        ],
      ],
    );
  }
}

/// Textes officiels publiés sur le site (le Figma ne contient que des gabarits).
const documentsWeb = {
  'Conditions d’utilisation': '/terms',
  'Politique de confidentialité': '/terms',
  'Règles de la communauté': '/terms',
};

const versionApplication = String.fromEnvironment('YANN_VERSION', defaultValue: '1.0.0');

/// Centre d'aide : catégories et articles ouverts sur le site, assistance dans l'app.
class _Aide extends StatelessWidget {
  const _Aide();
  @override
  Widget build(BuildContext context) => AideScreen(
        vue: VueAide.complete,
        onLigne: (l) => l == 'Contacter l’assistance' ? ParcoursParametres.ouvrir(context, const AssistanceEnDirect()) : ouvrirDocument('/help'),
      );
}

class _APropos extends StatelessWidget {
  const _APropos();
  @override
  Widget build(BuildContext context) => AProposScreen(
        version: versionApplication,
        numero: 'Yann $versionApplication',
        site: Uri.parse(siteYann).host,
        onLigne: (l) => switch (l) {
          'Site officiel' => ouvrirDocument('/'),
          'Centre d’aide' => ParcoursParametres.ouvrir(context, const _Aide()),
          'Licences' => ParcoursParametres.ouvrir(context, const LicencesScreen(version: versionApplication)),
          _ => documentsWeb[l] == null ? null : ouvrirDocument(documentsWeb[l]!),
        },
      );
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
        // Synchronisé avec le compte (web, autres appareils) ; le choix local reste appliqué hors ligne.
        try {
          await s.api.patch('/api/me/settings', {
            'theme': switch (choix) {
              ThemeChoisi.clair => 'light',
              ThemeChoisi.sombre => 'dark',
              ThemeChoisi.systeme => 'system',
            },
          });
        } catch (_) {}
        if (context.mounted) Navigator.maybePop(context);
      },
    );
  }
}

/// Économie de données : vidéos du fil lancées seulement après un appui.
class _EconomieDonnees extends StatefulWidget {
  const _EconomieDonnees();
  @override
  State<_EconomieDonnees> createState() => _EconomieDonneesState();
}

class _EconomieDonneesState extends State<_EconomieDonnees> {
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Scaffold(
      backgroundColor: c.fond,
      appBar: AppBar(backgroundColor: c.fond, foregroundColor: c.texte, title: const Text('Économie de données')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        SwitchListTile.adaptive(
          contentPadding: EdgeInsets.zero,
          value: economieDonnees.value,
          title: Text('Économiseur de données', style: YannText.semi15.copyWith(color: c.texte)),
          subtitle: Text('Les vidéos du fil ne se chargent que lorsque vous appuyez dessus.', style: YannText.meta12.copyWith(color: c.texteSecondaire)),
          onChanged: (v) async {
            setState(() => economieDonnees.value = v);
            (await SharedPreferences.getInstance()).setBool('economie.donnees', v);
          },
        ),
        const SizedBox(height: 16),
        Text(
          'Toujours actif : les images sont compressées par Yann et gardées sur le téléphone après le premier affichage, pour ne pas les retélécharger.',
          style: YannText.meta12.copyWith(color: c.texteSecondaire),
        ),
        const SizedBox(height: 16),
        ListTile(
          contentPadding: EdgeInsets.zero,
          title: Text('Partager sans Internet', style: YannText.semi15.copyWith(color: c.texte)),
          subtitle: Text('Échangez les publications avec les téléphones proches, sans données mobiles.', style: YannText.meta12.copyWith(color: c.texteSecondaire)),
          trailing: Icon(Icons.chevron_right, color: c.texteSecondaire),
          onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const PartageHorsLigneScreen())),
        ),
      ]),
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
