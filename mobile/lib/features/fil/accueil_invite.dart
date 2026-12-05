// Fil public sans compte (comme TikTok) : on parcourt les publications
// publiques ; aimer, commenter, suivre, publier ou écrire ouvre la connexion.
import 'package:flutter/material.dart';

import '../../ui/tokens.dart';
import '../auth/auth_common.dart' show ouvrirDocument;
import '../auth/auth_entree.dart' show BienvenueScreen;
import 'detail.dart';
import 'fil_screen.dart';

class AccueilInvite extends StatelessWidget {
  const AccueilInvite({super.key});

  static void connexion(BuildContext context) {
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const BienvenueScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    void cx() => connexion(context);
    return Scaffold(
      backgroundColor: c.fond,
      body: Column(children: [
        Expanded(
          child: FilScreen(
            navigation: NavigationFil(
              connexion: cx,
              creer: (_) => cx(),
              notifications: cx,
              parametres: cx,
              favoris: cx,
              badge: cx,
              aide: cx,
              regles: () => ouvrirDocument('/terms'),
              conditions: () => ouvrirDocument('/terms'),
              moment: null,
              publication: (p) => DetailPublication.ouvrir(context, p),
              commentaires: (_) => cx(),
              partager: (_) => cx(),
              profil: (_) => cx(),
              signaler: (_) => cx(),
            ),
          ),
        ),
        // Bandeau d'invitation, toujours visible.
        Container(
          decoration: BoxDecoration(color: c.surface, border: Border(top: BorderSide(color: c.bordure))),
          padding: EdgeInsets.fromLTRB(16, 12, 16, 12 + MediaQuery.paddingOf(context).bottom),
          child: Row(children: [
            Expanded(
              child: Text('Rejoignez Yann pour aimer, commenter et publier.', style: YannText.meta12.copyWith(color: c.texte), maxLines: 2),
            ),
            const SizedBox(width: 12),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: c.texte, foregroundColor: c.fond, minimumSize: const Size(0, 40), shape: const StadiumBorder()),
              onPressed: cx,
              child: const Text('Se connecter', style: TextStyle(fontWeight: FontWeight.w600)),
            ),
          ]),
        ),
      ]),
    );
  }
}
