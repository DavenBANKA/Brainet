import 'package:flutter/material.dart';

import 'icons.dart';
import 'tokens.dart';
import 'widgets.dart';

enum SocialDestination {
  accueil('Accueil'),
  explorer('Explorer'),
  reels('Reels'),
  messages('Messages'),
  profil('Profil');

  const SocialDestination(this.libelle);

  final String libelle;
}

class FeedHeader extends StatelessWidget implements PreferredSizeWidget {
  const FeedHeader({
    super.key,
    required this.onCreate,
    required this.onBrainet,
    required this.onNotifications,
    required this.onSettings,
    required this.onInformation,
  });

  final VoidCallback onCreate;
  final VoidCallback onBrainet;
  final VoidCallback onNotifications;
  final VoidCallback onSettings;
  final VoidCallback onInformation;

  @override
  Size get preferredSize => const Size.fromHeight(BrainetSize.enTete);

  @override
  Widget build(BuildContext context) {
    final colors = BrainetColors.of(context);
    return Material(
      color: colors.fond,
      child: SafeArea(
        bottom: false,
        child: SizedBox(
          height: BrainetSize.enTete,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Align(
                alignment: Alignment.centerLeft,
                child: _HeaderAction('Créer', _plus, onCreate),
              ),
              SizedBox(
                width: 100,
                height: 44,
                child: Tooltip(
                  message: 'Menu Brainet',
                  child: InkWell(
                    onTap: onBrainet,
                    child: const Center(child: Brand(width: 54)),
                  ),
                ),
              ),
              Align(
                alignment: Alignment.centerRight,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _HeaderAction('Notifications', _bell, onNotifications),
                    _HeaderAction('Paramètres', _settings, onSettings),
                    _HeaderAction('Informations', BrainetIcons.info, onInformation),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class SocialNavigationBar extends StatelessWidget {
  const SocialNavigationBar({
    super.key,
    required this.selected,
    required this.onSelected,
    required this.profileAvatar,
  });

  final SocialDestination selected;
  final ValueChanged<SocialDestination> onSelected;
  final Widget profileAvatar;

  @override
  Widget build(BuildContext context) {
    final colors = BrainetColors.of(context);
    return Material(
      color: colors.fond,
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 52,
          child: Row(
            children: [
              for (final destination in SocialDestination.values)
                Expanded(
                  child: Semantics(
                    button: true,
                    selected: destination == selected,
                    child: InkWell(
                      onTap: () => onSelected(destination),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          SizedBox.square(
                            dimension: 24,
                            child: Center(
                              child: switch (destination) {
                                SocialDestination.accueil when destination == selected =>
                                  BrainetPicto(_homeSelected, couleur: colors.texte),
                                SocialDestination.accueil => _NavigationIcon(_home, colors.texte),
                                SocialDestination.explorer => _NavigationIcon(_search, colors.texte),
                                SocialDestination.reels => _NavigationIcon(_reels, colors.texte),
                                SocialDestination.messages => _NavigationIcon(_message, colors.texte),
                                SocialDestination.profil => profileAvatar,
                              },
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            destination.libelle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: (destination == selected ? BrainetText.semi11 : BrainetText.legal11)
                                .copyWith(color: colors.texte, height: BrainetText.auto),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HeaderAction extends StatelessWidget {
  const _HeaderAction(this.label, this.icon, this.onTap);

  final String label;
  final BrainetIconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => SizedBox.square(
    dimension: 44,
    child: IconButton(
      padding: EdgeInsets.zero,
      tooltip: label,
      onPressed: onTap,
      icon: BrainetIcon(icon, taille: 22, couleur: BrainetColors.of(context).texte),
    ),
  );
}

class _NavigationIcon extends StatelessWidget {
  const _NavigationIcon(this.icon, this.color);

  final BrainetIconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) => BrainetIcon(icon, taille: 22, couleur: color);
}

const _plus = BrainetIconData(['M12 0v24M0 12h24']);
const _bell = BrainetIconData([
  'M10.3 21a2 2 0 0 0 3.4 0',
  'M6 8a6 6 0 0 1 12 0c0 4.5 1.4 6 2.6 7.4a1 1 0 0 1-.7 1.6H4.1a1 1 0 0 1-.7-1.6C4.6 14 6 12.5 6 8Z',
]);
const _settings = BrainetIconData([
  'M10.3 4.1a1.7 1.7 0 0 1 3.4 0 2 2 0 0 0 3.2 1.9 1.7 1.7 0 0 1 1.7 2.9 2 2 0 0 0 0 3.7 1.7 1.7 0 0 1-1.7 2.9 2 2 0 0 0-3.2 1.9 1.7 1.7 0 0 1-3.4 0 2 2 0 0 0-3.2-1.9 1.7 1.7 0 0 1-1.7-2.9 2 2 0 0 0 0-3.7 1.7 1.7 0 0 1 1.7-2.9 2 2 0 0 0 3.2-1.9Z',
  'M15 10.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
]);
const _home = BrainetIconData(['M2 10 12 2l10 8v12h-7v-8H9v8H2Z']);
const _homeSelected = BrainetVector(Size(22, 22), Offset.zero, [
  BrainetShape(
    'M0 8.55556 11 0l11 8.55556V22h-7.3333v-8.5556H7.3333V22H0Z',
    fill: BrainetColors.mediaBlanc,
  ),
]);
const _search = BrainetIconData([
  'M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  'm21 21-4.35-4.35',
]);
const _reels = BrainetIconData([
  'm3 11-1-3a2 2 0 0 1 1.4-2.5l13.8-4a2 2 0 0 1 2.4 1.3L20.5 6 3 11Z',
  'm7 4.5 3 4M13 2.8l3 4M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
]);
const _message = BrainetIconData([
  'M7 21 3.2 22a1 1 0 0 1-1.2-1.2L3 17a10 10 0 1 1 4 4Z',
]);
