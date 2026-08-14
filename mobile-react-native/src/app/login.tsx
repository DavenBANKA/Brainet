import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const NAVY = '#073b79';
const INK = '#091429';
const MUTED = '#687588';
const FIELD = '#dce3ec';
const MOCK_AUTH_ENABLED = true;

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ??
  (Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api');

function BrainetMark() {
  return (
    <View style={styles.mark} accessibilityLabel="Brainet">
      <Text style={styles.markLetter}>B</Text>
      <View style={styles.nodeOne} /><View style={styles.nodeTwo} /><View style={styles.nodeThree} />
      <View style={styles.linkOne} /><View style={styles.linkTwo} />
    </View>
  );
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = !loading;

  async function handleLogin() {
    if (MOCK_AUTH_ENABLED) {
      setError('');
      setLoading(true);
      const identity = email.trim().split('@')[0].replace(/[._-]+/g, ' ').trim();
      router.replace({ pathname: '/feed', params: { firstName: identity || 'test', userId: 'demo-mobile' } });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      setError('Saisissez une adresse email valide.');
      return;
    }
    if (!password) {
      setError('Saisissez votre mot de passe.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/unified-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Email ou mot de passe incorrect.');

      // La persistance sécurisée du token sera branchée avec le socle d'authentification mobile.
      router.replace({ pathname: '/feed', params: { firstName: data.user?.firstName || data.user?.name || 'test', userId: String(data.user?.id || '') } });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Connexion impossible. Réessayez.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.hero}>
              <BrainetMark />
              <Text style={styles.title}>Accéder à Brainet</Text>
              <Text style={styles.subtitle}>Connectez-vous à votre réseau professionnel</Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>Email</Text>
              <View style={[styles.field, Boolean(error) && !email.trim() && styles.fieldError]}>
                <Text style={styles.fieldIcon}>✉</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={(value) => { setEmail(value); if (error) setError(''); }}
                  placeholder="nom@exemple.com"
                  placeholderTextColor="#a1adbd"
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  accessibilityLabel="Adresse email"
                />
              </View>

              <Text style={[styles.label, styles.passwordLabel]}>Mot de passe</Text>
              <View style={[styles.field, Boolean(error) && !password && styles.fieldError]}>
                <Text style={styles.fieldIcon}>♙</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={(value) => { setPassword(value); if (error) setError(''); }}
                  placeholder="••••••••"
                  placeholderTextColor="#a1adbd"
                  secureTextEntry={!passwordVisible}
                  textContentType="password"
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={() => { if (canSubmit) void handleLogin(); }}
                  accessibilityLabel="Mot de passe"
                />
                <Pressable onPress={() => setPasswordVisible((visible) => !visible)} hitSlop={12} accessibilityRole="button" accessibilityLabel={passwordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
                  <Text style={styles.eye}>{passwordVisible ? '◉' : '◎'}</Text>
                </Pressable>
              </View>

              <Pressable style={styles.forgot} onPress={() => router.push('/forgot-password')} accessibilityRole="button">
                <Text style={styles.forgotText}>Mot de passe oublié ?</Text>
              </Pressable>

              {Boolean(error) && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}

              <Pressable
                style={({ pressed }) => [styles.loginButton, !canSubmit && styles.loginButtonDisabled, pressed && canSubmit && styles.pressed]}
                disabled={!canSubmit}
                onPress={() => void handleLogin()}
                accessibilityRole="button">
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginLabel}>Se connecter</Text>}
              </Pressable>

              <View style={styles.separator}><View style={styles.separatorLine} /><Text style={styles.separatorText}>ou</Text><View style={styles.separatorLine} /></View>

              <Pressable style={({ pressed }) => [styles.googleButton, pressed && styles.pressed]} onPress={() => Alert.alert('Connexion Google', 'Le fournisseur Google natif doit encore être configuré.')} accessibilityRole="button">
                <Text style={styles.googleG}><Text style={styles.googleBlue}>G</Text></Text>
                <Text style={styles.googleLabel}>Continuer avec Google</Text>
              </Pressable>

              <View style={styles.registerRow}>
                <Text style={styles.registerPrompt}>Pas encore de compte ? </Text>
                <Pressable onPress={() => router.push('/register')} accessibilityRole="link"><Text style={styles.registerLink}>Créer un compte</Text></Pressable>
              </View>
            </View>

            <View style={styles.footer}><Text style={styles.footerMark}>ℬ</Text><Text style={styles.footerText}>Brainet — Réseau social professionnel</Text></View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fbfe' }, flex: { flex: 1 }, safeArea: { flex: 1 },
  content: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 26, paddingBottom: 24 },
  hero: { alignItems: 'center', paddingTop: 75, paddingBottom: 57 },
  mark: { width: 62, height: 67, alignItems: 'center', justifyContent: 'center', marginBottom: 34 },
  markLetter: { color: NAVY, fontSize: 68, lineHeight: 72, fontWeight: '900', fontFamily: 'serif' },
  nodeOne: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff', left: 17, top: 19 }, nodeTwo: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff', right: 15, top: 30 }, nodeThree: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff', left: 23, bottom: 13 },
  linkOne: { position: 'absolute', width: 27, height: 2, backgroundColor: '#fff', top: 28, left: 22, transform: [{ rotate: '20deg' }] }, linkTwo: { position: 'absolute', width: 25, height: 2, backgroundColor: '#fff', top: 43, left: 22, transform: [{ rotate: '-62deg' }] },
  title: { color: INK, fontSize: 37, lineHeight: 45, fontWeight: '900', letterSpacing: -0.9, textAlign: 'center' },
  subtitle: { color: MUTED, fontSize: 17, lineHeight: 24, marginTop: 10, textAlign: 'center' },
  form: { width: '100%' }, label: { color: INK, fontSize: 16, fontWeight: '800', marginBottom: 10 }, passwordLabel: { marginTop: 31 },
  field: { height: 72, borderWidth: 1.5, borderColor: FIELD, borderRadius: 17, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 }, fieldError: { borderColor: '#d84b4b' },
  fieldIcon: { width: 34, color: '#91a0b3', fontSize: 24 }, input: { flex: 1, height: '100%', color: INK, fontSize: 17, paddingHorizontal: 4 }, eye: { color: '#91a0b3', fontSize: 29, paddingLeft: 12 },
  forgot: { alignSelf: 'flex-end', paddingVertical: 19, paddingLeft: 16 }, forgotText: { color: NAVY, fontSize: 15, fontWeight: '700' },
  error: { color: '#c93838', fontSize: 14, marginBottom: 10, textAlign: 'center' },
  loginButton: { height: 64, borderRadius: 32, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center', marginTop: 25, shadowColor: NAVY, shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 3 }, loginButtonDisabled: { opacity: 0.52 }, loginLabel: { color: '#fff', fontSize: 19, fontWeight: '800' }, pressed: { opacity: 0.82, transform: [{ scale: 0.995 }] },
  separator: { flexDirection: 'row', alignItems: 'center', gap: 22, marginVertical: 33 }, separatorLine: { flex: 1, height: 1, backgroundColor: '#dce3ec' }, separatorText: { color: MUTED, fontSize: 16 },
  googleButton: { height: 64, borderRadius: 32, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e6e8ec', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', shadowColor: '#667085', shadowOpacity: 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  googleG: { position: 'absolute', left: 76, fontSize: 30, fontWeight: '900' }, googleBlue: { color: '#4285f4' }, googleLabel: { color: INK, fontSize: 18, fontWeight: '700', marginLeft: 27 },
  registerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 43 }, registerPrompt: { color: MUTED, fontSize: 15 }, registerLink: { color: NAVY, fontSize: 15, fontWeight: '800' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, marginTop: 51, paddingBottom: 7 }, footerMark: { color: '#9bacbf', fontSize: 14, fontWeight: '900' }, footerText: { color: '#9bacbf', fontSize: 13 },
});
