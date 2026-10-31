import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import '../core/session.dart';
import '../core/firebase.dart';
import '../ui/widgets.dart';

String? requiredValue(String? v) =>
    v == null || v.trim().isEmpty ? 'Ce champ est requis.' : null;
bool _authDestination(Route<dynamic> route) =>
    route.isFirst ||
    (route.settings.name?.startsWith('/post/') ?? false) ||
    (route.settings.name?.startsWith('/profile/') ?? false) ||
    route.settings.name == '/notifications';
String? emailValidator(String? v) =>
    RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(v?.trim() ?? '')
    ? null
    : 'Adresse e-mail invalide.';
String? passwordValidator(String? v) => (v?.length ?? 0) < 8
    ? 'Au moins 8 caractères.'
    : utf8.encode(v!).length > 72
    ? 'Mot de passe trop long (72 octets maximum).'
    : null;

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: LayoutBuilder(
        builder: (context, box) => SingleChildScrollView(
          child: ConstrainedBox(
            constraints: BoxConstraints(minHeight: box.maxHeight),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 60, 24, 24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Brand(width: 72),
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 70),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Votre monde.\nVos connexions.',
                          style: TextStyle(
                            fontSize: 40,
                            fontWeight: FontWeight.w600,
                            height: 1.12,
                            letterSpacing: -1.4,
                          ),
                        ),
                        SizedBox(height: 20),
                        Text(
                          'Partagez vos moments, découvrez de nouvelles idées et échangez avec votre communauté.',
                          style: TextStyle(
                            fontSize: 16,
                            color: Color(0xffa3a3a3),
                            height: 1.6,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Column(
                    children: [
                      FilledButton(
                        onPressed: () => openScreen(
                          context,
                          const AuthScreen(register: true),
                        ),
                        child: const Text('Créer un compte'),
                      ),
                      const SizedBox(height: 12),
                      OutlinedButton(
                        onPressed: () =>
                            openScreen(context, const AuthScreen()),
                        child: const Text('Se connecter'),
                      ),
                      const SizedBox(height: 24),
                      TextButton(
                        onPressed: () =>
                            openScreen(context, const LegalScreen()),
                        child: const Text(
                          'En continuant, vous acceptez nos Conditions d’utilisation et notre Politique de confidentialité.',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 11, height: 1.6),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

class AuthScreen extends StatefulWidget {
  final bool register;
  final String? referralCode;
  const AuthScreen({super.key, this.register = false, this.referralCode});
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  @override
  void initState() {
    super.initState();
    if (widget.referralCode != null) {
      referral.text = widget.referralCode!;
      showReferral = true;
    }
  }

  final form = GlobalKey<FormState>();
  final email = TextEditingController(),
      password = TextEditingController(),
      confirmation = TextEditingController(),
      referral = TextEditingController();
  bool accepted = false, busy = false, showReferral = false;
  String? error;
  @override
  void dispose() {
    for (final c in [email, password, confirmation, referral]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> submit() async {
    if (!form.currentState!.validate()) return;
    if (widget.register && !accepted) {
      setState(() => error = 'Acceptez les conditions pour continuer.');
      return;
    }
    final s = SessionScope.of(context);
    setState(() {
      busy = true;
      error = null;
    });
    try {
      if (widget.register) {
        await s.register({
          'email': email.text.trim(),
          'password': password.text,
          'termsAccepted': accepted,
        });
        if (referral.text.trim().isNotEmpty) {
          try {
            await s.api.post('/api/referrals/attribute', {
              'code': referral.text.trim(),
            });
          } catch (e) {
            if (mounted) showError(context, e);
          }
        }
      } else {
        await s.authenticate(email.text, password.text);
      }
      if (mounted) Navigator.of(context).popUntil(_authDestination);
    } catch (e) {
      if (mounted) setState(() => error = '$e');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> google() async {
    final s = SessionScope.of(context);
    setState(() {
      busy = true;
      error = null;
    });
    try {
      if (!await configureFirebase()) {
        throw Exception(
          'La connexion Google nécessite la configuration Firebase de l’équipe. Utilisez votre e-mail.',
        );
      }
      final result = await FirebaseAuth.instance.signInWithProvider(
        GoogleAuthProvider(),
      );
      final u = result.user!;
      final token = await u.getIdToken();
      s.api.token = token;
      await s.api.post('/api/students/create-from-firebase', {
        'uid': u.uid,
        'email': u.email,
        'displayName': u.displayName,
        'photoURL': u.photoURL,
        'provider': 'google',
      });
      final session = await s.api.post('/api/auth/firebase-session', {});
      await s.accept(session['token'], {
        'id': u.uid,
        'name': u.displayName,
      }, 'student');
      await s.refreshUser();
      if (mounted) Navigator.of(context).popUntil(_authDestination);
    } catch (e) {
      s.api.token = null;
      if (mounted) setState(() => error = '$e');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(),
    body: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 12, 24, 24),
        child: Form(
          key: form,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                widget.register
                    ? 'Rejoignez Brainet'
                    : 'Heureux de vous retrouver',
                style: const TextStyle(
                  fontSize: 30,
                  fontWeight: FontWeight.w600,
                  height: 1.16,
                  letterSpacing: -.8,
                ),
              ),
              const SizedBox(height: 12),
              Text(
                widget.register
                    ? 'Vos premières connexions commencent ici.'
                    : 'Connectez-vous à Brainet.',
                style: const TextStyle(
                  fontSize: 15,
                  color: Color(0xffa3a3a3),
                  height: 1.5,
                ),
              ),
              const SizedBox(height: 24),
              FormFieldBox(
                label: 'Adresse e-mail',
                hint: 'vous@exemple.fr',
                controller: email,
                keyboard: TextInputType.emailAddress,
                validator: emailValidator,
              ),
              FormFieldBox(
                label: 'Mot de passe',
                hint: widget.register
                    ? 'Créez un mot de passe'
                    : 'Votre mot de passe',
                controller: password,
                password: true,
                validator: widget.register ? passwordValidator : requiredValue,
              ),
              if (widget.register) ...[
                FormFieldBox(
                  label: 'Confirmation du mot de passe',
                  hint: 'Confirmez votre mot de passe',
                  controller: confirmation,
                  password: true,
                  validator: (v) => v == password.text
                      ? null
                      : 'Les mots de passe ne correspondent pas.',
                ),
                TextButton(
                  onPressed: () => setState(() => showReferral = !showReferral),
                  child: const Text('Vous avez un code de parrainage ?'),
                ),
                if (showReferral)
                  FormFieldBox(
                    label: 'Code de parrainage',
                    controller: referral,
                  ),
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  value: accepted,
                  onChanged: busy ? null : (v) => setState(() => accepted = v!),
                  title: const Text(
                    'J’accepte les Conditions d’utilisation et la Politique de confidentialité.',
                    style: TextStyle(fontSize: 11),
                  ),
                ),
              ] else
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(
                    onPressed: () =>
                        openScreen(context, const RecoveryScreen()),
                    child: const Text('Mot de passe oublié ?'),
                  ),
                ),
              if (error != null)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  child: Text(
                    error!,
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.error,
                    ),
                  ),
                ),
              FilledButton(
                onPressed: busy ? null : submit,
                child: busy
                    ? const SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : Text(
                        widget.register ? 'Créer mon compte' : 'Se connecter',
                      ),
              ),
              const SizedBox(height: 24),
              if (!widget.register)
                const Row(
                  children: [
                    Expanded(child: Divider()),
                    Padding(
                      padding: EdgeInsets.symmetric(horizontal: 16),
                      child: Text('ou'),
                    ),
                    Expanded(child: Divider()),
                  ],
                ),
              const SizedBox(height: 20),
              OutlinedButton(
                onPressed: busy ? null : google,
                child: const Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    FigmaIcon('imgIdentiteGoogle', size: 20),
                    SizedBox(width: 12),
                    Text('Continuer avec Google'),
                  ],
                ),
              ),
              const SizedBox(height: 32),
              Center(
                child: TextButton(
                  onPressed: busy
                      ? null
                      : () => Navigator.of(context).pushReplacement(
                          MaterialPageRoute(
                            builder: (_) =>
                                AuthScreen(register: !widget.register),
                          ),
                        ),
                  child: Text(
                    widget.register
                        ? 'Déjà inscrit ? Se connecter'
                        : 'Nouveau sur Brainet ? Créer un compte',
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class RecoveryScreen extends StatefulWidget {
  final String? token;
  const RecoveryScreen({super.key, this.token});
  @override
  State<RecoveryScreen> createState() => _RecoveryScreenState();
}

class _RecoveryScreenState extends State<RecoveryScreen> {
  final field = TextEditingController();
  final form = GlobalKey<FormState>();
  bool busy = false, sent = false;
  @override
  void dispose() {
    field.dispose();
    super.dispose();
  }

  Future<void> submit() async {
    if (!form.currentState!.validate()) return;
    final s = SessionScope.of(context);
    setState(() => busy = true);
    try {
      await s.api.post(
        widget.token == null
            ? '/api/auth/password-reset/request'
            : '/api/auth/password-reset/confirm',
        widget.token == null
            ? {'email': field.text.trim()}
            : {'token': widget.token, 'password': field.text},
      );
      if (mounted) {
        if (widget.token != null) {
          showMessage(context, 'Mot de passe modifié. Connectez-vous.');
          Navigator.pop(context);
        } else {
          setState(() => sent = true);
        }
      }
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(),
    body: SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Form(
        key: form,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              sent
                  ? 'Demande confirmée'
                  : widget.token == null
                  ? 'Mot de passe oublié ?'
                  : 'Nouveau mot de passe',
              style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 24),
            if (sent)
              const Text(
                'Si un compte correspond à cette adresse, vous recevrez un lien de récupération.',
              )
            else ...[
              FormFieldBox(
                label: widget.token == null
                    ? 'Adresse e-mail'
                    : 'Nouveau mot de passe',
                controller: field,
                password: widget.token != null,
                validator: widget.token == null
                    ? emailValidator
                    : passwordValidator,
              ),
              FilledButton(
                onPressed: busy ? null : submit,
                child: Text(
                  busy
                      ? 'Envoi…'
                      : widget.token == null
                      ? 'Envoyer le lien'
                      : 'Enregistrer',
                ),
              ),
            ],
          ],
        ),
      ),
    ),
  );
}

class LegalScreen extends StatelessWidget {
  const LegalScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Conditions et confidentialité')),
    body: const Padding(
      padding: EdgeInsets.all(24),
      child: Text(
        'Les documents applicables à votre compte doivent être publiés par l’équipe Brainet avant l’ouverture du service.\n\nCette version est un environnement de développement. Utilisez uniquement des données de test.',
        style: TextStyle(height: 1.6),
      ),
    ),
  );
}
