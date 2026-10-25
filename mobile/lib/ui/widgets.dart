import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import '../core/api.dart';

class FigmaIcon extends StatelessWidget {
  final String name;
  final double size;
  final Color? color;
  const FigmaIcon(this.name, {super.key, this.size = 22, this.color});
  @override
  Widget build(BuildContext context) => SvgPicture.asset(
    'assets/figma/$name.svg',
    width: size,
    height: size,
    colorFilter: name == 'imgIdentiteGoogle'
        ? null
        : ColorFilter.mode(
            color ?? Theme.of(context).colorScheme.onSurface,
            BlendMode.srcIn,
          ),
  );
}

class Brand extends StatelessWidget {
  final double width;
  const Brand({super.key, this.width = 52});
  @override
  Widget build(BuildContext context) => Image.asset(
    Theme.of(context).brightness == Brightness.dark
        ? 'assets/Logo abstrait blanc sur fond transparent.png'
        : 'assets/Emblème abstrait noir sur fond transparent.png',
    width: width,
    height: width * .75,
    fit: BoxFit.contain,
    semanticLabel: 'Brainet',
  );
}

class Avatar extends StatelessWidget {
  final String name;
  final String? url;
  final double radius;
  const Avatar({super.key, required this.name, this.url, this.radius = 20});
  @override
  Widget build(BuildContext context) => CircleAvatar(
    radius: radius,
    backgroundColor: Theme.of(context).colorScheme.surface,
    foregroundColor: Theme.of(context).colorScheme.onSurface,
    child: url != null && url!.startsWith('http')
        ? ClipOval(
            child: Image.network(
              url!,
              width: radius * 2,
              height: radius * 2,
              fit: BoxFit.cover,
              errorBuilder: (_, e, s) => initials(),
            ),
          )
        : initials(),
  );
  Widget initials() => Text(
    name
        .trim()
        .split(RegExp(r'\s+'))
        .where((e) => e.isNotEmpty)
        .take(2)
        .map((e) => e.characters.first.toUpperCase())
        .join(),
    style: TextStyle(fontSize: radius * .6),
  );
}

class FormFieldBox extends StatefulWidget {
  final String label;
  final String? hint;
  final TextEditingController controller;
  final bool password;
  final int lines;
  final TextInputType? keyboard;
  final String? Function(String?)? validator;
  final void Function(String)? onChanged;
  final TextStyle? labelStyle;
  const FormFieldBox({
    super.key,
    required this.label,
    required this.controller,
    this.hint,
    this.password = false,
    this.lines = 1,
    this.keyboard,
    this.validator,
    this.onChanged,
    this.labelStyle,
  });
  @override
  State<FormFieldBox> createState() => _FormFieldBoxState();
}

class _FormFieldBoxState extends State<FormFieldBox> {
  bool visible = false;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 16),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          widget.label,
          style:
              widget.labelStyle ??
              const TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
        ),
        const SizedBox(height: 8),
        TextFormField(
          controller: widget.controller,
          obscureText: widget.password && !visible,
          maxLines: widget.lines,
          keyboardType: widget.keyboard,
          autocorrect: !widget.password,
          enableSuggestions: !widget.password,
          validator: widget.validator,
          onChanged: widget.onChanged,
          decoration: InputDecoration(
            hintText: widget.hint,
            suffixIcon: widget.password
                ? IconButton(
                    tooltip: visible
                        ? 'Masquer le mot de passe'
                        : 'Afficher le mot de passe',
                    onPressed: () => setState(() => visible = !visible),
                    icon: const FigmaIcon('imgEye', size: 20),
                  )
                : null,
          ),
        ),
      ],
    ),
  );
}

class AsyncPanel<T> extends StatelessWidget {
  final Future<T> future;
  final Widget Function(T) builder;
  final VoidCallback retry;
  const AsyncPanel({
    super.key,
    required this.future,
    required this.builder,
    required this.retry,
  });
  @override
  Widget build(BuildContext context) => FutureBuilder<T>(
    future: future,
    builder: (context, state) {
      if (state.connectionState != ConnectionState.done) {
        return const Center(child: CircularProgressIndicator(strokeWidth: 2));
      }
      if (state.hasError) {
        return EmptyState(
          title: 'Chargement impossible',
          message: state.error is ApiException
              ? '${state.error}'
              : 'Une erreur est survenue.',
          action: 'Réessayer',
          onAction: retry,
        );
      }
      return builder(state.data as T);
    },
  );
}

class EmptyState extends StatelessWidget {
  final String title, message;
  final String? action;
  final VoidCallback? onAction;
  const EmptyState({
    super.key,
    required this.title,
    required this.message,
    this.action,
    this.onAction,
  });
  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 12),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(color: Color(0xffa3a3a3), height: 1.5),
          ),
          if (action != null) ...[
            const SizedBox(height: 24),
            OutlinedButton(onPressed: onAction, child: Text(action!)),
          ],
        ],
      ),
    ),
  );
}

void showError(BuildContext context, Object error) {
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(
        error is ApiException ? error.message : 'Action impossible. Réessayez.',
      ),
    ),
  );
}

void showMessage(BuildContext context, String message) {
  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
}

Future<bool> confirm(
  BuildContext context,
  String title,
  String message,
) async =>
    await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(title),
        content: Text(message),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Annuler'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Confirmer'),
          ),
        ],
      ),
    ) ??
    false;
Future<T?> openScreen<T>(BuildContext context, Widget screen) =>
    Navigator.of(context).push<T>(MaterialPageRoute(builder: (_) => screen));
