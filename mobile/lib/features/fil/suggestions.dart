// Fil — encarts de recommandation : comptes à suivre et communautés à rejoindre,
// glissés entre les publications (et sous l'état vide). Données : moteur
// GET /api/social/search/suggestions et /suggestions/communities.
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../core/suivis.dart';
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
      avatar: url.isEmpty ? null : CachedNetworkImageProvider(absolue(url)),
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
    ImageProvider? img(dynamic u) => '${u ?? ''}'.isEmpty ? null : CachedNetworkImageProvider(absolue('$u'));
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

const _bleu = Color(0xFF0095F6);

/// En-tête d'un encart, façon Instagram : titre à gauche, « Voir tout » bleu à droite.
class _EnTeteEncart extends StatelessWidget {
  const _EnTeteEncart(this.titre, {this.onVoirTout});
  final String titre;
  final VoidCallback? onVoirTout;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 4, 6),
      child: Row(children: [
        Expanded(child: Semantics(header: true, child: Text(titre, style: YannText.semi14.copyWith(color: c.texte, fontSize: 15)))),
        if (onVoirTout != null)
          TextButton(
            onPressed: onVoirTout,
            style: TextButton.styleFrom(foregroundColor: _bleu, minimumSize: const Size(44, 40), padding: const EdgeInsets.symmetric(horizontal: 12)),
            child: Text('Voir tout', style: YannText.semi14.copyWith(color: _bleu)),
          ),
      ]),
    );
  }
}

/// Bouton Instagram : bleu plein (action) ou gris (acquis), 32 px, rayon 8.
class _BoutonEncart extends StatelessWidget {
  const _BoutonEncart(this.libelle, {required this.plein, this.onTap});
  final String libelle;
  final bool plein;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    return Semantics(
      button: true,
      child: Material(
        color: plein ? _bleu : c.surfaceSecondaire,
        borderRadius: BorderRadius.circular(8),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: SizedBox(
            height: 32,
            child: Center(child: Text(libelle, maxLines: 1, style: YannText.semi14.copyWith(color: plein ? Colors.white : c.texte))),
          ),
        ),
      ),
    );
  }
}

/// Encart « Suggestions pour vous » (Instagram) : cartes de comptes défilant horizontalement.
class CarrouselComptes extends StatelessWidget {
  const CarrouselComptes({super.key, required this.comptes, this.onSuivre, this.onRetirer, this.onProfil, this.onVoirTout, this.titre = 'Suggestions pour vous'});
  final List<CompteSuggere> comptes;
  final String titre;
  final ValueChanged<CompteSuggere>? onSuivre, onRetirer, onProfil;
  final VoidCallback? onVoirTout;

  @override
  Widget build(BuildContext context) {
    if (comptes.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _EnTeteEncart(titre, onVoirTout: onVoirTout),
        SizedBox(
          height: 236,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            itemCount: comptes.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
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
    final c = YannColors.of(context);
    return Container(
      width: 156,
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(6), border: Border.all(color: c.bordure, width: .6)),
      child: Stack(children: [
        Material(
          type: MaterialType.transparency,
          child: InkWell(
            borderRadius: BorderRadius.circular(6),
            onTap: onProfil == null ? null : () => onProfil!(p),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(10, 18, 10, 12),
              child: Column(children: [
                AvatarYann(taille: 88, image: p.avatar, initiales: p.initiales, styleInitiales: YannText.titre20.copyWith(color: c.texte)),
                const SizedBox(height: 12),
                Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Flexible(child: Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi14.copyWith(color: c.texte))),
                  if (p.certifie) ...[const SizedBox(width: 3), YannIcon(YannIcons.badgeCoche, taille: 13, couleur: c.texte)],
                ]),
                const SizedBox(height: 2),
                Text(p.raison, maxLines: 1, textAlign: TextAlign.center, overflow: TextOverflow.ellipsis, style: YannText.meta12.copyWith(color: c.texteSecondaire)),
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
            child: Touche(libelle: 'Masquer la suggestion ${p.nom}', taille: 34, onTap: () => onRetirer!(p), child: YannIcon(YannIcons.fermer, taille: 14, couleur: c.texteSecondaire)),
          ),
      ]),
    );
  }
}

/// Encart « Lives en cours » : cartes verticales (animateur, LIVE, spectateurs).
class CarrouselLives extends StatelessWidget {
  const CarrouselLives({super.key, required this.lives, required this.session, this.onOuvrir});
  final List<Map<String, dynamic>> lives;
  final Session session;
  final ValueChanged<String>? onOuvrir;
  @override
  Widget build(BuildContext context) {
    final c = YannColors.of(context);
    if (lives.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const _EnTeteEncart('En direct maintenant'),
        SizedBox(
          height: 200,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            itemCount: lives.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
            itemBuilder: (context, i) {
              final l = lives[i];
              final h = Map<String, dynamic>.from(l['host'] as Map? ?? {});
              final av = '${h['avatar_url'] ?? ''}';
              return Semantics(
                button: true,
                label: 'Live de ${h['name'] ?? ''}',
                excludeSemantics: true,
                child: GestureDetector(
                  onTap: () => onOuvrir?.call('${l['id']}'),
                  child: Container(
                    width: 124,
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(10), color: c.surface),
                    child: Stack(fit: StackFit.expand, children: [
                      if (av.isNotEmpty) Image.network(session.api.mediaUrl(av), fit: BoxFit.cover, errorBuilder: (_, _, _) => const SizedBox()),
                      const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x33000000), Color(0x00000000), Color(0xB3000000)]))),
                      Positioned(
                        left: 8,
                        top: 8,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(color: const Color(0xFFFE2C55), borderRadius: BorderRadius.circular(4)),
                          child: const Text('LIVE', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800, letterSpacing: .6)),
                        ),
                      ),
                      Positioned(
                        right: 8,
                        top: 8,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(color: const Color(0x80000000), borderRadius: BorderRadius.circular(4)),
                          child: Row(mainAxisSize: MainAxisSize.min, children: [
                            const Icon(Icons.visibility_outlined, size: 11, color: Colors.white),
                            const SizedBox(width: 3),
                            Text('${l['viewers'] ?? 0}', style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w600)),
                          ]),
                        ),
                      ),
                      Positioned(
                        left: 8,
                        right: 8,
                        bottom: 8,
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                          Text('${h['name'] ?? ''}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w600)),
                          if ('${l['title'] ?? ''}'.isNotEmpty)
                            Text('${l['title']}', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xCCFFFFFF), fontSize: 11.5)),
                        ]),
                      ),
                    ]),
                  ),
                ),
              );
            },
          ),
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
    if (communautes.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _EnTeteEncart('Communautés pour vous', onVoirTout: onVoirTout),
        SizedBox(
          height: 244,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            itemCount: communautes.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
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
    final c = YannColors.of(context);
    final libelle = switch (g.etat) {
      1 => 'Membre',
      2 => 'Demande envoyée',
      _ => g.surDemande ? 'Demander à rejoindre' : 'Rejoindre',
    };
    return Container(
      width: 252,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(6), border: Border.all(color: c.bordure, width: .6)),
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
                        ? Center(child: YannIcon(YannIcons.personnes, taille: 20, couleur: c.texteSecondaire))
                        : Image(image: g.avatar!, fit: BoxFit.cover, errorBuilder: (_, _, _) => const SizedBox()),
                  ),
                ),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 28, 12, 12),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(g.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi14.copyWith(color: c.texte)),
                const SizedBox(height: 3),
                Text(
                  [if (g.categorie != null && g.categorie!.isNotEmpty) g.categorie!, _membres(g.membres)].join(' · '),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: YannText.meta12.copyWith(color: c.texteSecondaire),
                ),
                const SizedBox(height: 3),
                Text(g.raison, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.meta12.copyWith(color: c.texte)),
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
  List<Map<String, dynamic>> lives = [];
  final _masques = <String>{};

  Future<void> charger() async {
    final r = await Future.wait([
      _s.api.get('/api/social/search/suggestions', {'limit': 15}).catchError((_) => const []),
      _s.api.get('/api/social/search/suggestions/communities', {'limit': 8}).catchError((_) => const []),
      _s.api.get('/api/rtc/lives').catchError((_) => const []),
    ]);
    lives = [for (final m in rows(r[2])) Map<String, dynamic>.from(m)];
    comptes = [for (final m in rows(r[0])) CompteSuggere.depuisApi(m, _s.api.mediaUrl)].where((p) => !_masques.contains(p.id) && !Suivis.estMoi(_s, p.id) && !Suivis.instance.suit(p.id)).toList();
    communautes = [for (final m in rows(r[1])) CommunauteSuggeree.depuisApi(m, _s.api.mediaUrl)];
    notifyListeners();
  }

  Future<void> suivre(CompteSuggere p) async {
    final avant = p.suivi;
    p.suivi = !avant;
    notifyListeners();
    try {
      final suivi = await Suivis.instance.basculer(_s, p.id);
      if (suivi != p.suivi) {
        p.suivi = suivi;
        notifyListeners();
      }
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
    final c = YannColors.of(context);
    return ColoredBox(
      color: c.fond,
      child: Column(children: [
        SizedBox(height: MediaQuery.paddingOf(context).top),
        SizedBox(
          height: 56,
          child: Row(children: [
            const SizedBox(width: 4),
            Touche(libelle: 'Retour', onTap: () => Navigator.maybePop(context), child: YannIcon(YannIcons.retour, taille: 22, couleur: c.texte)),
            Expanded(child: Semantics(header: true, child: Text('Suggestions pour vous', style: YannText.titre17.copyWith(color: c.texte)))),
          ]),
        ),
        Expanded(
          child: ListenableBuilder(
            listenable: reco,
            builder: (context, _) => reco.comptes.isEmpty
                ? Center(child: Text('Aucune suggestion pour le moment.', style: YannText.regular13.copyWith(color: c.texteSecondaire)))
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
                            AvatarYann(taille: 48, image: p.avatar, initiales: p.initiales, styleInitiales: YannText.medium13.copyWith(color: c.texte)),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                Row(children: [
                                  Flexible(child: Text(p.nom, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.semi14.copyWith(color: c.texte))),
                                  if (p.certifie) ...[const SizedBox(width: 4), YannIcon(YannIcons.badgeCoche, taille: 14, couleur: c.texte)],
                                ]),
                                if (p.pseudo.isNotEmpty) Text('@${p.pseudo}', maxLines: 1, style: YannText.meta12.copyWith(color: c.texteSecondaire)),
                                Text(p.raison, maxLines: 1, overflow: TextOverflow.ellipsis, style: YannText.meta12.copyWith(color: c.texteSecondaire)),
                              ]),
                            ),
                            const SizedBox(width: 8),
                            SizedBox(width: 96, child: _BoutonEncart(p.suivi ? 'Abonné' : 'Suivre', plein: !p.suivi, onTap: () => reco.suivre(p))),
                            Touche(libelle: 'Masquer ${p.nom}', taille: 40, onTap: () => reco.retirer(p), child: YannIcon(YannIcons.fermer, taille: 16, couleur: c.texteSecondaire)),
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
