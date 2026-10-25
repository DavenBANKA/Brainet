import 'package:flutter/material.dart';
import '../core/api.dart';
import '../core/session.dart';
import '../ui/widgets.dart';
import 'auth.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});
  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  int step = 0;
  bool busy = false, terms = false;
  DateTime? birthday;
  String? gender;
  final first = TextEditingController(),
      last = TextEditingController(),
      username = TextEditingController();
  final form = GlobalKey<FormState>();
  @override
  void dispose() {
    first.dispose();
    last.dispose();
    username.dispose();
    super.dispose();
  }

  Future<void> next() async {
    if (busy) return;
    if (step == 0 && !form.currentState!.validate()) return;
    if (step == 1 && !terms) {
      showMessage(context, 'Acceptez les conditions pour continuer.');
      return;
    }
    if (step == 2) {
      if (!form.currentState!.validate()) return;
      setState(() => busy = true);
      try {
        final r = await SessionScope.of(context).api.get(
          '/api/students/check-username/${Uri.encodeComponent(username.text.trim())}',
        );
        if (r['available'] != true) {
          throw const ApiException('Ce pseudo est déjà pris.');
        }
        if (mounted) setState(() => step++);
      } catch (e) {
        if (mounted) showError(context, e);
      } finally {
        if (mounted) setState(() => busy = false);
      }
      return;
    }
    if (step < 3) {
      setState(() => step++);
      return;
    }
    setState(() => busy = true);
    final s = SessionScope.of(context);
    try {
      await s.api.put('/api/students/${s.id}/onboarding', {
        'firstName': first.text.trim(),
        'lastName': last.text.trim(),
        'username': username.text.trim().toLowerCase(),
        'dateOfBirth': birthday?.toIso8601String().split('T').first,
        'gender': gender,
        'termsAccepted': terms,
      });
      await s.refreshUser();
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      leading: IconButton(
        tooltip: 'Retour',
        icon: const Icon(Icons.arrow_back),
        onPressed: busy
            ? null
            : () {
                if (step > 0) {
                  setState(() => step--);
                } else {
                  SessionScope.of(context).signOut();
                }
              },
      ),
    ),
    body: SafeArea(
      child: LayoutBuilder(
        builder: (c, box) => SingleChildScrollView(
          child: ConstrainedBox(
            constraints: BoxConstraints(minHeight: box.maxHeight),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 16, 24, 24),
              child: Form(
                key: form,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Étape ${step + 1} sur 4',
                      style: const TextStyle(
                        fontSize: 12,
                        color: Color(0xffa3a3a3),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: List.generate(
                        4,
                        (i) => Expanded(
                          child: Container(
                            height: 2,
                            margin: EdgeInsets.only(right: i == 3 ? 0 : 6),
                            color: i <= step
                                ? Theme.of(context).colorScheme.onSurface
                                : Theme.of(context).dividerColor,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 24),
                    Text(
                      [
                        'Faisons connaissance',
                        'Quelques règles pour bien vivre ensemble',
                        'Choisissez votre pseudo',
                        'Bienvenue sur Brainet',
                      ][step],
                      style: const TextStyle(
                        fontSize: 30,
                        fontWeight: FontWeight.w600,
                        height: 1.16,
                        letterSpacing: -.8,
                      ),
                    ),
                    const SizedBox(height: 16),
                    if (step == 0) ...[
                      const Text(
                        'Complétez votre profil pour commencer.',
                        style: TextStyle(
                          color: Color(0xffa3a3a3),
                          fontSize: 15,
                        ),
                      ),
                      const SizedBox(height: 24),
                      FormFieldBox(
                        label: 'Prénom',
                        hint: 'Votre prénom',
                        controller: first,
                        validator: requiredValue,
                      ),
                      FormFieldBox(
                        label: 'Nom',
                        hint: 'Votre nom',
                        controller: last,
                        validator: requiredValue,
                      ),
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text(
                          'Date de naissance (facultatif)',
                          style: TextStyle(fontSize: 13),
                        ),
                        subtitle: Text(
                          birthday == null
                              ? 'JJ / MM / AAAA'
                              : '${birthday!.day.toString().padLeft(2, '0')} / ${birthday!.month.toString().padLeft(2, '0')} / ${birthday!.year}',
                        ),
                        trailing: const Icon(Icons.calendar_today_outlined),
                        onTap: () async {
                          final value = await showDatePicker(
                            context: context,
                            firstDate: DateTime(1900),
                            lastDate: DateTime.now(),
                            initialDate: birthday ?? DateTime(2000),
                          );
                          if (value != null && mounted) {
                            setState(() => birthday = value);
                          }
                        },
                      ),
                      const SizedBox(height: 16),
                      DropdownButtonFormField<String>(
                        initialValue: gender,
                        decoration: const InputDecoration(
                          labelText: 'Genre (facultatif)',
                          hintText: 'Sélectionner',
                        ),
                        items:
                            [
                                  'Femme',
                                  'Homme',
                                  'Non binaire',
                                  'Préfère ne pas préciser',
                                ]
                                .map(
                                  (v) => DropdownMenuItem(
                                    value: v,
                                    child: Text(v),
                                  ),
                                )
                                .toList(),
                        onChanged: (v) => setState(() => gender = v),
                      ),
                    ],
                    if (step == 1) ...[
                      const Text(
                        'Respectez les autres personnes, protégez leurs informations privées et partagez uniquement les contenus que vous êtes autorisé à publier.',
                        style: TextStyle(fontSize: 15, height: 1.6),
                      ),
                      const SizedBox(height: 24),
                      TextButton(
                        onPressed: () =>
                            openScreen(context, const LegalScreen()),
                        child: const Text(
                          'Consulter les conditions et la confidentialité',
                        ),
                      ),
                      CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        controlAffinity: ListTileControlAffinity.leading,
                        value: terms,
                        onChanged: (v) => setState(() => terms = v!),
                        title: const Text(
                          'J’ai lu et j’accepte les conditions.',
                        ),
                      ),
                    ],
                    if (step == 2) ...[
                      const Text(
                        'Ce nom permettra aux autres de vous retrouver et de vous mentionner.',
                        style: TextStyle(color: Color(0xffa3a3a3), height: 1.5),
                      ),
                      const SizedBox(height: 24),
                      FormFieldBox(
                        label: 'Votre pseudo',
                        hint: 'votre.pseudo',
                        controller: username,
                        validator: (v) =>
                            RegExp(r'^[a-zA-Z0-9._]{3,30}$').hasMatch(v ?? '')
                            ? null
                            : '3 à 30 lettres, chiffres, points ou underscores.',
                      ),
                    ],
                    if (step == 3) ...[
                      const SizedBox(height: 32),
                      const Center(child: Brand(width: 72)),
                      const SizedBox(height: 32),
                      Text(
                        'Ravi de vous accueillir, ${first.text}.',
                        style: const TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        'Découvrez des idées, partagez vos moments et trouvez votre communauté.',
                        style: TextStyle(color: Color(0xffa3a3a3), height: 1.6),
                      ),
                    ],
                    const SizedBox(height: 48),
                    FilledButton(
                      onPressed: busy ? null : next,
                      child: Text(
                        busy
                            ? 'Enregistrement…'
                            : step == 3
                            ? 'Découvrir Brainet'
                            : 'Continuer',
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
