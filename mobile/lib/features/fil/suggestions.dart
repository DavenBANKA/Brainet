// Fil — encarts de recommandation : comptes à suivre et communautés à rejoindre,
// glissés entre les publications (et sous l'état vide). Données : moteur
// GET /api/social/search/suggestions et /suggestions/communities.
import 'package:flutter/material.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../ui/icons.dart';
import '../../ui/social_kit.dart';
import '../../ui/tokens.dart';

class CompteSuggere {
  CompteSuggere({required this.id, required this.nom, required this.pseudo, required this.raison, this.avatar, this.certifie = false, this.suivi = false});
  final String id, nom, pseudo, raison;
  final ImageProvider? avatar;
  final bool certifie;
  bool suivi;
  String get initiales => nom.split(RegExp(r'\s+')).where((w) => w.isNotEmpty).take(2).map((w) => w[0].toUpperCase()).join();

  factory CompteSuggere.depuisApi(Map<String, dynamic> m, String Function(String) absolue) {
    final nom = '${m['name'] ?? [m['first_name'], m['last_name']].where((x) => x != null).join(' ')}'.trim();
    final url = '${m['avatar_url'] ?? ''}';
    return CompteSuggere(
      id: '${m['id']}',
      nom: nom.isEmpty ? 'Membre' : nom,
      pseudo: '${m['username'] ?? ''}',
      raison: '${m['reason'] ?? 'Suggestion pour vous'}',
      avatar: url.isEmpty ? null : NetworkImage(absolue(url)),
      certifie: m['is_verified'] == true,
    );
  }
}

class CommunauteSuggeree {
  CommunauteSuggeree({required this.id, required this.nom, required this.raison, required this.membres, this.categorie, this.avatar, this.couverture, this.surDemande = false, this.etat = 0});
  final String id, nom, raison;
  final int membres;
  final String? categorie;
  final ImageProvider? avatar, couverture;
  final bool surDemande;
  /// 0 : à rejoindre · 1 : rejointe · 2 : demande envoyée.
  int etat;

  factory CommunauteSuggeree.depuisApi(Map<String, dynamic> m, String Function(String) absolue) {
    ImageProvider? img(dynamic u) => '${u ?? ''}'.isEmpty ? null : NetworkImage(absolue('$u'));
    return CommunauteSuggeree(
      id: '${m['id']}',
      nom: '${m['name'] ?? 'Communauté'}',
      raison: '${m['reason'] ?? ''}',
      membres: int.tryParse('${m['member_count'] ?? 0}') ?? 0,
      categorie: m['category'] as String?,
      avatar: img(m['avatar_url']),
      couverture: img(m['cover_url'] ?? m['avatar_url']),
      surDemande: m['join_policy'] == 'approval',
    );
  }
}

String _membres(int n) => n >= 1000 ? '${(n / 1000).toStringAsFixed(n >= 10000 ? 0 : 1).replaceAll('.', ',')} k membres' : '$n membre${n > 1 ? 's' : ''}';

/// En-tête d'un encart : titre, sous-titre, « Voir tout ».
class _EnTeteEncart extends StatelessWidget {
  const _EnTeteEncart(this.titre, this.sousTitre, {this.onVoirTout});
  final String titre, sousTitre;
  final VoidCallback? onVoirTout;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 8, 12),
      child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Semantics(header: true, child: Text(titre, style: BrainetText.semi16.copyWith(color: c.texte))),
            const SizedBox(height: 2),
            Text(sousTitre, style: BrainetText.regular13.copyWith(color: c.texteSecondaire)),
          ]),
        ),
        if (onVoirTout != null)
          TextButton(
            onPressed: onVoirTout,
            style: TextButton.styleFrom(foregroundColor: c.texte, minimumSize: const Size(44, 44)),
            child: Text('Voir tout', style: BrainetText.semi13.copyWith(color: c.texte)),
          ),
      ]),
    );
  }
}

/// Bouton compact plein (action) ou contour (état acquis).
class _BoutonEncart extends StatelessWidget {
  const _BoutonEncart(this.libelle, {required this.plein, this.onTap});
  final String libelle;
  final bool plein;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Semantics(
      button: true,
      child: Material(
        color: plein ? c.actionFond : Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10), side: plein ? BorderSide.none : BorderSide(color: c.bordure)),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: SizedBox(
            height: 36,
            child: Center(child: Text(libelle, maxLines: 1, style: BrainetText.semi13.copyWith(color: plein ? c.actionTexte : c.texte))),
          ),
        ),
      ),
    );
  }
}

/// Encart « Suggestions pour vous » : cartes de comptes défilant horizontalement.
class CarrouselComptes extends StatelessWidget {
  const CarrouselComptes({super.key, required this.comptes, this.onSuivre, this.onRetirer, this.onProfil, this.onVoirTout, this.titre = 'Suggestions pour vous'});
  final List<CompteSuggere> comptes;
  final String titre;
  final ValueChanged<CompteSuggere>? onSuivre, onRetirer, onProfil;
  final VoidCallback? onVoirTout;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    if (comptes.isEmpty) return const SizedBox.shrink();
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 16),
      decoration: BoxDecoration(border: Border.symmetric(horizontal: BorderSide(color: c.bordure))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _EnTeteEncart(titre, 'Des personnes que vous pourriez connaître', onVoirTout: onVoirTout),
        SizedBox(
          height: 228,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: comptes.length,
            separatorBuilder: (_, _) => const SizedBox(width: 10),
            itemBuilder: (context, i) => _CarteCompte(comptes[i], onSuivre: onSuivre, onRetirer: onRetirer, onProfil: onProfil),
          ),
        ),
      ]),
    );
  }
}

class _CarteCompte extends StatelessWidget {
  const _CarteCompte(this.p, {this.onSuivre, this.onRetirer, this.onProfil});
  final CompteSuggere p;
  final ValueChanged<CompteSuggere>? onSuivre, onRetirer, onProfil;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return Container(
      width: 164,
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(14), border: Border.all(color: c.bordure)),
      child: Stack(children: [
        Material(
          type: MaterialType.transparency,
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: onProfil == null ? null : () => onProfil!(p),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 20, 12, 12),
              child: Column(children: [
                AvatarBrainet(taille: 76, image: p.avatar, initiales: p.initiales, styleInitiales: BrainetText.titre20.copyWith(color: c.texte)),
                const SizedBox(height: 12),
                Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Flexible(child: Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.semi14.copyWith(color: c.texte))),
                  if (p.certifie) ...[const SizedBox(width: 4), BrainetIcon(BrainetIcons.badgeCoche, taille: 14, couleur: c.texte)],
                ]),
                const SizedBox(height: 4),
                SizedBox(
                  height: 32,
                  child: Text(p.raison, maxLines: 2, textAlign: TextAlign.center, overflow: TextOverflow.ellipsis, style: BrainetText.meta12.copyWith(height: 1.33, color: c.texteSecondaire)),
                ),
                const Spacer(),
                _BoutonEncart(p.suivi ? 'Abonné' : 'Suivre', plein: !p.suivi, onTap: onSuivre == null ? null : () => onSuivre!(p)),
              ]),
            ),
          ),
        ),
        if (onRetirer != null)
          Positioned(
            right: 0,
            top: 0,
            child: Touche(libelle: 'Masquer la suggestion ${p.nom}', taille: 36, onTap: () => onRetirer!(p), child: BrainetIcon(BrainetIcons.fermer, taille: 16, couleur: c.texteSecondaire)),
          ),
      ]),
    );
  }
}

/// Encart « Communautés pour vous » : cartes avec couverture, avatar, raison et adhésion.
class CarrouselCommunautes extends StatelessWidget {
  const CarrouselCommunautes({super.key, required this.communautes, this.onRejoindre, this.onOuvrir, this.onVoirTout});
  final List<CommunauteSuggeree> communautes;
  final ValueChanged<CommunauteSuggeree>? onRejoindre, onOuvrir;
  final VoidCallback? onVoirTout;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    if (communautes.isEmpty) return const SizedBox.shrink();
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 16),
      decoration: BoxDecoration(border: Border.symmetric(horizontal: BorderSide(color: c.bordure))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _EnTeteEncart('Communautés pour vous', 'Rejoignez des espaces autour de vos centres d’intérêt', onVoirTout: onVoirTout),
        SizedBox(
          height: 244,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: communautes.length,
            separatorBuilder: (_, _) => const SizedBox(width: 10),
            itemBuilder: (context, i) => _CarteCommunaute(communautes[i], onRejoindre: onRejoindre, onOuvrir: onOuvrir),
          ),
        ),
      ]),
    );
  }
}

class _CarteCommunaute extends StatelessWidget {
  const _CarteCommunaute(this.g, {this.onRejoindre, this.onOuvrir});
  final CommunauteSuggeree g;
  final ValueChanged<CommunauteSuggeree>? onRejoindre, onOuvrir;
  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    final libelle = switch (g.etat) {
      1 => 'Membre',
      2 => 'Demande envoyée',
      _ => g.surDemande ? 'Demander à rejoindre' : 'Rejoindre',
    };
    return Container(
      width: 252,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(14), border: Border.all(color: c.bordure)),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: onOuvrir == null ? null : () => onOuvrir!(g),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(
              height: 92,
              child: Stack(clipBehavior: Clip.none, children: [
                Positioned.fill(
                  child: g.couverture == null
                      ? DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [c.bordure, c.surface], begin: Alignment.topLeft, end: Alignment.bottomRight)))
                      : Image(image: g.couverture!, fit: BoxFit.cover, errorBuilder: (_, _, _) => ColoredBox(color: c.bordure)),
                ),
                Positioned(
                  left: 12,
                  bottom: -22,
                  child: Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12), border: Border.all(color: c.surface, width: 3)),
                    clipBehavior: Clip.antiAlias,
                    child: g.avatar == null
                        ? Center(child: BrainetIcon(BrainetIcons.personnes, taille: 20, couleur: c.texteSecondaire))
                        : Image(image: g.avatar!, fit: BoxFit.cover, errorBuilder: (_, _, _) => const SizedBox()),
                  ),
                ),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 28, 12, 12),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(g.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.semi14.copyWith(color: c.texte)),
                const SizedBox(height: 3),
                Text(
                  [if (g.categorie != null && g.categorie!.isNotEmpty) g.categorie!, _membres(g.membres)].join(' · '),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BrainetText.meta12.copyWith(color: c.texteSecondaire),
                ),
                const SizedBox(height: 3),
                Text(g.raison, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.meta12.copyWith(color: c.texte)),
                const SizedBox(height: 10),
                _BoutonEncart(libelle, plein: g.etat == 0, onTap: g.etat == 0 && onRejoindre != null ? () => onRejoindre!(g) : null),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

/// Chargement et actions des recommandations (suivre, masquer, rejoindre).
class RecommandationsFil extends ChangeNotifier {
  RecommandationsFil(this._s);
  final Session _s;
  List<CompteSuggere> comptes = [];
  List<CommunauteSuggeree> communautes = [];
  final _masques = <String>{};

  Future<void> charger() async {
    final r = await Future.wait([
      _s.api.get('/api/social/search/suggestions', {'limit': 15}).catchError((_) => const []),
      _s.api.get('/api/social/search/suggestions/communities', {'limit': 8}).catchError((_) => const []),
    ]);
    comptes = [for (final m in rows(r[0])) CompteSuggere.depuisApi(m, _s.api.mediaUrl)].where((p) => !_masques.contains(p.id)).toList();
    communautes = [for (final m in rows(r[1])) CommunauteSuggeree.depuisApi(m, _s.api.mediaUrl)];
    notifyListeners();
  }

  Future<void> suivre(CompteSuggere p) async {
    final avant = p.suivi;
    p.suivi = !avant;
    notifyListeners();
    try {
      await _s.api.post('/api/social/follow', {'followerId': _s.id, 'followerType': _s.identity['userType'] ?? 'student', 'followingId': p.id, 'followingType': 'student'});
    } catch (_) {
      p.suivi = avant;
      notifyListeners();
    }
  }

  void retirer(CompteSuggere p) {
    _masques.add(p.id);
    comptes = comptes.where((x) => x.id != p.id).toList();
    notifyListeners();
  }

  Future<void> rejoindre(CommunauteSuggeree g) async {
    g.etat = g.surDemande ? 2 : 1;
    notifyListeners();
    try {
      await _s.api.post('/api/groups/${g.id}/join', _s.identity);
    } catch (_) {
      g.etat = 0;
      notifyListeners();
    }
  }
}

/// « Voir tout » : liste verticale des comptes suggérés, avec raison et action.
class ToutesLesSuggestions extends StatelessWidget {
  const ToutesLesSuggestions({super.key, required this.reco, this.onProfil});
  final RecommandationsFil reco;
  final ValueChanged<String>? onProfil;

  @override
  Widget build(BuildContext context) {
    final c = BrainetColors.of(context);
    return ColoredBox(
      color: c.fond,
      child: Column(children: [
        SizedBox(height: MediaQuery.paddingOf(context).top),
        SizedBox(
          height: 56,
          child: Row(children: [
            const SizedBox(width: 4),
            Touche(libelle: 'Retour', onTap: () => Navigator.maybePop(context), child: BrainetIcon(BrainetIcons.retour, taille: 22, couleur: c.texte)),
            Expanded(child: Semantics(header: true, child: Text('Suggestions pour vous', style: BrainetText.titre17.copyWith(color: c.texte)))),
          ]),
        ),
        Expanded(
          child: ListenableBuilder(
            listenable: reco,
            builder: (context, _) => reco.comptes.isEmpty
                ? Center(child: Text('Aucune suggestion pour le moment.', style: BrainetText.regular13.copyWith(color: c.texteSecondaire)))
                : ListView.separated(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    itemCount: reco.comptes.length,
                    separatorBuilder: (_, _) => Divider(height: 1, indent: 76, color: c.bordure),
                    itemBuilder: (context, i) {
                      final p = reco.comptes[i];
                      return InkWell(
                        onTap: onProfil == null ? null : () => onProfil!(p.id),
                        child: Padding(
                          padding: const EdgeInsets.fromLTRB(16, 12, 8, 12),
                          child: Row(children: [
                            AvatarBrainet(taille: 48, image: p.avatar, initiales: p.initiales, styleInitiales: BrainetText.medium13.copyWith(color: c.texte)),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                Row(children: [
                                  Flexible(child: Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.semi14.copyWith(color: c.texte))),
                                  if (p.certifie) ...[const SizedBox(width: 4), BrainetIcon(BrainetIcons.badgeCoche, taille: 14, couleur: c.texte)],
                                ]),
                                if (p.pseudo.isNotEmpty) Text('@${p.pseudo}', maxLines: 1, style: BrainetText.meta12.copyWith(color: c.texteSecondaire)),
                                Text(p.raison, maxLines: 1, overflow: TextOverflow.ellipsis, style: BrainetText.meta12.copyWith(color: c.texteSecondaire)),
                              ]),
                            ),
                            const SizedBox(width: 8),
                            SizedBox(width: 96, child: _BoutonEncart(p.suivi ? 'Abonné' : 'Suivre', plein: !p.suivi, onTap: () => reco.suivre(p))),
                            Touche(libelle: 'Masquer ${p.nom}', taille: 40, onTap: () => reco.retirer(p), child: BrainetIcon(BrainetIcons.fermer, taille: 16, couleur: c.texteSecondaire)),
                          ]),
                        ),
                      );
                    },
                  ),
          ),
        ),
      ]),
    );
  }
}
