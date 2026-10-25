import 'package:flutter/material.dart';
import '../core/session.dart';
import '../ui/widgets.dart';

class VerifyEmailScreen extends StatefulWidget {
  final String token;
  const VerifyEmailScreen({super.key, required this.token});
  @override
  State<VerifyEmailScreen> createState() => _VerifyEmailScreenState();
}

class _VerifyEmailScreenState extends State<VerifyEmailScreen> {
  bool busy = false, done = false;
  String? error;
  Future<void> confirmEmail() async {
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await SessionScope.of(context).api.post(
        '/api/referrals/email-verification/confirm',
        {'token': widget.token},
      );
      if (mounted) setState(() => done = true);
    } catch (e) {
      if (mounted) setState(() => error = '$e');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Vérifier mon e-mail')),
    body: EmptyState(
      title: done ? 'Adresse vérifiée' : 'Confirmez votre adresse',
      message: done
          ? 'Votre adresse e-mail a été vérifiée.'
          : error ?? 'Appuyez sur Confirmer pour valider votre adresse.',
      action: done
          ? 'Continuer'
          : busy
          ? 'Vérification…'
          : 'Confirmer',
      onAction: done
          ? () => Navigator.popUntil(context, (r) => r.isFirst)
          : busy
          ? null
          : confirmEmail,
    ),
  );
}
