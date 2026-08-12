import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const NAVY = '#073b79';
const INK = '#091429';
const MUTED = '#687588';
const FIELD = '#dce3ec';
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? (Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api');

function BrainetMark() {
  return <View style={styles.mark}><Text style={styles.markLetter}>B</Text><View style={styles.nodeOne} /><View style={styles.nodeTwo} /><View style={styles.nodeThree} /><View style={styles.linkOne} /><View style={styles.linkTwo} /></View>;
}

function PasswordField({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  return <View style={styles.fieldGroup}><Text style={styles.label}>{label}</Text><View style={styles.field}><Text style={styles.fieldIcon}>♙</Text><TextInput style={styles.input} value={value} onChangeText={onChangeText} placeholder="••••••••" placeholderTextColor="#a1adbd" secureTextEntry={!visible} textContentType="newPassword" autoCapitalize="none" /><Pressable onPress={() => setVisible((current) => !current)} hitSlop={12} accessibilityRole="button"><Text style={styles.eye}>{visible ? '◉' : '◎'}</Text></Pressable></View></View>;
}

export default function RegisterScreen() {
  const [accountType, setAccountType] = useState<'personal' | 'business'>('personal');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = firstName.trim() && lastName.trim() && email.trim() && password && confirmation && accepted && !loading;
  const clearError = () => { if (error) setError(''); };

  async function handleRegister() {
    const normalizedEmail = email.trim().toLowerCase();
    if (!firstName.trim() || !lastName.trim()) return setError('Complétez tous les champs obligatoires.');
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) return setError('Saisissez une adresse email valide.');
    if (password.length < 6) return setError('Le mot de passe doit contenir au moins 6 caractères.');
    if (password !== confirmation) return setError('Les mots de passe ne correspondent pas.');
    if (!accepted) return setError('Vous devez accepter les conditions d’utilisation.');

    setError(''); setLoading(true);
    try {
      const endpoint = accountType === 'personal' ? '/auth/register' : '/organizations/register';
      const payload = accountType === 'personal'
        ? { firstName: firstName.trim(), lastName: lastName.trim(), email: normalizedEmail, password }
        : { name: firstName.trim(), contactName: lastName.trim(), email: normalizedEmail, password };
      const response = await fetch(`${API_URL}${endpoint}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Impossible de créer le compte.');
      if (accountType === 'personal' && data.student?.id) {
        router.replace({
          pathname: '/complete-profile',
          params: { studentId: String(data.student.id), firstName: firstName.trim(), lastName: lastName.trim() },
        });
      } else {
        Alert.alert('Demande envoyée', data.message || 'Votre compte entreprise a bien été créé.', [{ text: 'Se connecter', onPress: () => router.replace('/login') }]);
      }
    } catch (registerError) {
      setError(registerError instanceof Error ? registerError.message : 'Inscription impossible. Réessayez.');
    } finally { setLoading(false); }
  }

  return <View style={styles.screen}><StatusBar style="dark" /><SafeAreaView style={styles.safeArea}><KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
    <View style={styles.hero}><BrainetMark /><Text style={styles.title}>Créer un compte</Text><Text style={styles.subtitle}>Rejoignez votre réseau professionnel{`\n`}en quelques étapes</Text></View>

    <View style={styles.segment}><Pressable style={[styles.segmentButton, accountType === 'personal' && styles.segmentActive]} onPress={() => { setAccountType('personal'); clearError(); }}><Text style={[styles.segmentText, accountType === 'personal' && styles.segmentTextActive]}>Personnel</Text></Pressable><Pressable style={[styles.segmentButton, accountType === 'business' && styles.segmentActive]} onPress={() => { setAccountType('business'); clearError(); }}><Text style={[styles.segmentText, accountType === 'business' && styles.segmentTextActive]}>Entreprise</Text></Pressable></View>

    <View style={styles.nameRow}><View style={styles.nameColumn}><Text style={styles.label}>{accountType === 'personal' ? 'Prénom' : 'Entreprise'}</Text><View style={styles.compactField}><TextInput style={styles.compactInput} value={firstName} onChangeText={(value) => { setFirstName(value); clearError(); }} placeholder={accountType === 'personal' ? 'Prénom' : 'Nom'} placeholderTextColor="#a1adbd" textContentType="givenName" /></View></View><View style={styles.nameColumn}><Text style={styles.label}>{accountType === 'personal' ? 'Nom' : 'Contact'}</Text><View style={styles.compactField}><TextInput style={styles.compactInput} value={lastName} onChangeText={(value) => { setLastName(value); clearError(); }} placeholder={accountType === 'personal' ? 'Nom' : 'Responsable'} placeholderTextColor="#a1adbd" textContentType="familyName" /></View></View></View>

    <View style={styles.fieldGroup}><Text style={styles.label}>Email</Text><View style={styles.field}><Text style={styles.fieldIcon}>✉</Text><TextInput style={styles.input} value={email} onChangeText={(value) => { setEmail(value); clearError(); }} placeholder="nom@exemple.com" placeholderTextColor="#a1adbd" keyboardType="email-address" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} /></View></View>
    <PasswordField label="Mot de passe" value={password} onChangeText={(value) => { setPassword(value); clearError(); }} />
    <PasswordField label="Confirmer le mot de passe" value={confirmation} onChangeText={(value) => { setConfirmation(value); clearError(); }} />

    <Pressable style={styles.termsRow} onPress={() => { setAccepted((current) => !current); clearError(); }} accessibilityRole="checkbox" accessibilityState={{ checked: accepted }}><View style={[styles.checkbox, accepted && styles.checkboxChecked]}>{accepted && <Text style={styles.check}>✓</Text>}</View><Text style={styles.termsText}>J’accepte les <Text style={styles.termsLink}>Conditions d’utilisation</Text> et{`\n`}la <Text style={styles.termsLink}>Politique de confidentialité</Text></Text></Pressable>
    {Boolean(error) && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}

    <Pressable style={({ pressed }) => [styles.submit, !canSubmit && styles.submitDisabled, pressed && Boolean(canSubmit) && styles.pressed]} disabled={!canSubmit} onPress={() => void handleRegister()}>{loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitLabel}>Créer mon compte</Text>}</Pressable>
    <View style={styles.separator}><View style={styles.separatorLine} /><Text style={styles.separatorText}>ou</Text><View style={styles.separatorLine} /></View>
    <Pressable style={({ pressed }) => [styles.googleButton, pressed && styles.pressed]} onPress={() => Alert.alert('Connexion Google', 'Le fournisseur Google natif doit encore être configuré.')}><Text style={styles.googleG}>G</Text><Text style={styles.googleLabel}>Continuer avec Google</Text></Pressable>
    <View style={styles.loginRow}><Text style={styles.loginPrompt}>Déjà un compte ? </Text><Pressable onPress={() => router.replace('/login')}><Text style={styles.loginLink}>Se connecter</Text></Pressable></View>
    <View style={styles.footer}><Text style={styles.footerMark}>ℬ</Text><Text style={styles.footerText}>Brainet — Réseau social professionnel</Text></View>
  </ScrollView></KeyboardAvoidingView></SafeAreaView></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fbfe' }, flex: { flex: 1 }, safeArea: { flex: 1 }, content: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 26, paddingBottom: 23 },
  hero: { alignItems: 'center', paddingTop: 49, paddingBottom: 27 }, mark: { width: 55, height: 59, alignItems: 'center', justifyContent: 'center', marginBottom: 25 }, markLetter: { color: NAVY, fontSize: 61, lineHeight: 65, fontWeight: '900', fontFamily: 'serif' }, nodeOne: { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff', left: 15, top: 17 }, nodeTwo: { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff', right: 13, top: 27 }, nodeThree: { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff', left: 21, bottom: 11 }, linkOne: { position: 'absolute', width: 24, height: 2, backgroundColor: '#fff', top: 25, left: 19, transform: [{ rotate: '20deg' }] }, linkTwo: { position: 'absolute', width: 22, height: 2, backgroundColor: '#fff', top: 38, left: 20, transform: [{ rotate: '-62deg' }] },
  title: { color: INK, fontSize: 34, lineHeight: 41, fontWeight: '900', letterSpacing: -0.7 }, subtitle: { color: MUTED, fontSize: 16, lineHeight: 22, textAlign: 'center', marginTop: 7 },
  segment: { height: 58, borderRadius: 29, backgroundColor: '#f0f3f8', padding: 5, flexDirection: 'row', marginHorizontal: 47, marginBottom: 31 }, segmentButton: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 24 }, segmentActive: { backgroundColor: '#fff', shadowColor: '#718096', shadowOpacity: 0.1, shadowRadius: 6, elevation: 2 }, segmentText: { color: MUTED, fontSize: 15, fontWeight: '700' }, segmentTextActive: { color: INK },
  nameRow: { flexDirection: 'row', gap: 17, marginBottom: 22 }, nameColumn: { flex: 1 }, label: { color: INK, fontSize: 14, fontWeight: '800', marginBottom: 9 }, compactField: { height: 59, borderWidth: 1.4, borderColor: FIELD, borderRadius: 13, backgroundColor: '#fff', justifyContent: 'center' }, compactInput: { height: '100%', color: INK, fontSize: 16, paddingHorizontal: 15 }, fieldGroup: { marginBottom: 21 },
  field: { height: 66, borderWidth: 1.4, borderColor: FIELD, borderRadius: 14, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18 }, fieldIcon: { width: 35, color: '#91a0b3', fontSize: 22 }, input: { flex: 1, height: '100%', color: INK, fontSize: 16 }, eye: { color: '#91a0b3', fontSize: 27, paddingLeft: 12 },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 1, marginBottom: 25 }, checkbox: { width: 23, height: 23, borderWidth: 1.5, borderColor: '#8495aa', borderRadius: 4, marginRight: 14, alignItems: 'center', justifyContent: 'center' }, checkboxChecked: { backgroundColor: NAVY, borderColor: NAVY }, check: { color: '#fff', fontSize: 16, fontWeight: '900' }, termsText: { flex: 1, color: MUTED, fontSize: 13.5, lineHeight: 19 }, termsLink: { color: NAVY, fontWeight: '700' }, error: { color: '#c93838', fontSize: 13.5, textAlign: 'center', marginTop: -13, marginBottom: 12 },
  submit: { height: 59, borderRadius: 30, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center', shadowColor: NAVY, shadowOpacity: 0.16, shadowRadius: 9, elevation: 3 }, submitDisabled: { opacity: 0.5 }, submitLabel: { color: '#fff', fontSize: 18, fontWeight: '800' }, pressed: { opacity: 0.82, transform: [{ scale: 0.995 }] },
  separator: { flexDirection: 'row', alignItems: 'center', gap: 22, marginVertical: 28 }, separatorLine: { flex: 1, height: 1, backgroundColor: '#dce3ec' }, separatorText: { color: MUTED, fontSize: 15 }, googleButton: { height: 59, borderRadius: 30, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e6e8ec', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', shadowColor: '#667085', shadowOpacity: 0.09, shadowRadius: 7, elevation: 2 }, googleG: { color: '#4285f4', fontSize: 27, fontWeight: '900', marginRight: 19 }, googleLabel: { color: INK, fontSize: 17, fontWeight: '700' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 32 }, loginPrompt: { color: MUTED, fontSize: 15 }, loginLink: { color: NAVY, fontSize: 15, fontWeight: '800' }, footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, marginTop: 35 }, footerMark: { color: '#9bacbf', fontSize: 14, fontWeight: '900' }, footerText: { color: '#9bacbf', fontSize: 13 },
});
