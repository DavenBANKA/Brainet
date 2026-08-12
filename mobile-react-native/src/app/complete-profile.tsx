import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const NAVY = '#073b79';
const INK = '#091429';
const MUTED = '#64738a';
const FIELD = '#dce3ec';
const GREEN = '#13ad4b';
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? (Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api');
const genders = ['Femme', 'Homme', 'Non-binaire', 'Préfère ne pas répondre'];

function parseFrenchDate(value: string) {
  const match = value.match(/^(\d{2})\s*\/\s*(\d{2})\s*\/\s*(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(`${year}-${month}-${day}T00:00:00`);
  if (Number.isNaN(date.getTime()) || date.getUTCDate() !== Number(day) || date.getUTCMonth() + 1 !== Number(month)) return null;
  return `${year}-${month}-${day}`;
}

export default function CompleteProfileScreen() {
  const params = useLocalSearchParams<{ studentId?: string; firstName?: string; lastName?: string }>();
  const [photo, setPhoto] = useState<string | null>(null);
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState('');
  const [genderOpen, setGenderOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [usernameState, setUsernameState] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [usernameMessage, setUsernameMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (debounce.current) clearTimeout(debounce.current); }, []);

  async function pickPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return setError('Autorisez l’accès aux photos pour choisir une image.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled) setPhoto(result.assets[0].uri);
  }

  function checkUsername(value: string) {
    const normalized = value.replace(/^@/, '').replace(/\s/g, '').toLowerCase();
    setUsername(normalized); setError('');
    if (debounce.current) clearTimeout(debounce.current);
    if (normalized.length < 3 || !/^[a-z0-9._]+$/.test(normalized)) {
      setUsernameState(normalized ? 'invalid' : 'idle');
      setUsernameMessage(normalized ? 'Minimum 3 caractères ; lettres, chiffres, points et underscores.' : '');
      return;
    }
    setUsernameState('checking'); setUsernameMessage('Vérification…');
    debounce.current = setTimeout(async () => {
      try {
        const response = await fetch(`${API_URL}/students/check-username/${encodeURIComponent(normalized)}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setUsernameState(data.available ? 'available' : 'taken');
        setUsernameMessage(data.available ? 'Pseudo disponible' : (data.reason || 'Ce pseudo est déjà utilisé'));
      } catch { setUsernameState('invalid'); setUsernameMessage('Impossible de vérifier le pseudo.'); }
    }, 500);
  }

  async function saveProfile() {
    const isoDate = parseFrenchDate(birthDate);
    if (!params.studentId) return setError('Session d’inscription introuvable. Recommencez la création du compte.');
    if (!isoDate) return setError('Saisissez une date valide au format JJ / MM / AAAA.');
    if (!gender) return setError('Sélectionnez votre genre.');
    if (usernameState !== 'available') return setError('Choisissez un pseudo disponible.');
    setError(''); setSaving(true);
    try {
      const response = await fetch(`${API_URL}/students/${encodeURIComponent(params.studentId)}/onboarding`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName: params.firstName, lastName: params.lastName, dateOfBirth: isoDate, gender, username }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Impossible d’enregistrer le profil.');
      router.replace({ pathname: '/welcome-interests', params: { studentId: String(params.studentId), firstName: String(params.firstName || '') } });
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Enregistrement impossible.'); }
    finally { setSaving(false); }
  }

  const ready = Boolean(parseFrenchDate(birthDate) && gender && usernameState === 'available' && !saving);

  return <View style={styles.screen}><StatusBar style="dark" /><SafeAreaView style={styles.safe}><KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
    <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12}><Text style={styles.backText}>‹</Text></Pressable>
    <Text style={styles.title}>Complétez votre profil</Text><Text style={styles.subtitle}>Ces informations aident la communauté{`\n`}à mieux vous connaître.</Text>

    <Pressable style={styles.photoSection} onPress={() => void pickPhoto()} accessibilityRole="button">
      <View style={styles.photoCircle}>{photo ? <Image source={photo} style={styles.photo} contentFit="cover" /> : <Text style={styles.camera}>▣</Text>}<View style={styles.photoPlus}><Text style={styles.plus}>+</Text></View></View>
      <Text style={styles.photoTitle}>{photo ? 'Modifier la photo' : 'Ajouter une photo'}</Text><Text style={styles.optional}>Facultatif</Text>
    </Pressable>

    <Text style={styles.label}>▣  Date de naissance</Text><View style={styles.field}><Text style={styles.icon}>▣</Text><TextInput style={styles.input} value={birthDate} onChangeText={(value) => { setBirthDate(value); setError(''); }} placeholder="JJ / MM / AAAA" placeholderTextColor="#9aa8ba" keyboardType="number-pad" maxLength={14} /><Text style={styles.chevron}>⌄</Text></View>
    <Text style={styles.label}>♙  Genre</Text><Pressable style={styles.field} onPress={() => setGenderOpen(true)}><Text style={styles.icon}>♙</Text><Text style={[styles.selectText, !gender && styles.placeholder]}>{gender || 'Sélectionner'}</Text><Text style={styles.chevron}>⌄</Text></Pressable>
    <Text style={styles.label}>@  Pseudo</Text><View style={styles.field}><Text style={styles.icon}>@</Text><TextInput style={styles.input} value={username} onChangeText={checkUsername} placeholder="votre.pseudo" placeholderTextColor="#9aa8ba" autoCapitalize="none" autoCorrect={false} />{usernameState === 'checking' ? <ActivityIndicator color={NAVY} /> : usernameState === 'available' ? <Text style={styles.availableIcon}>✓</Text> : null}</View>
    {Boolean(usernameMessage) && <Text style={[styles.usernameMessage, usernameState === 'available' && styles.availableText, (usernameState === 'taken' || usernameState === 'invalid') && styles.invalidText]}>{usernameMessage}</Text>}
    <Text style={styles.hint}>Votre pseudo est unique et ne peut pas être modifié plus tard.</Text>
    {Boolean(error) && <Text style={styles.error}>{error}</Text>}
    <Pressable style={({ pressed }) => [styles.continueButton, !ready && styles.disabled, pressed && ready && styles.pressed]} disabled={!ready} onPress={() => void saveProfile()}>{saving ? <ActivityIndicator color="#fff" /> : <><Text style={styles.continueText}>Continuer</Text><Text style={styles.arrow}>→</Text></>}</Pressable>
    <View style={styles.secure}><Text style={styles.lock}>♙</Text><Text style={styles.secureText}>Vos informations sont sécurisées</Text></View>
  </ScrollView></KeyboardAvoidingView></SafeAreaView>
  <Modal visible={genderOpen} transparent animationType="fade" onRequestClose={() => setGenderOpen(false)}><Pressable style={styles.modalBackdrop} onPress={() => setGenderOpen(false)}><View style={styles.sheet}><Text style={styles.sheetTitle}>Choisissez votre genre</Text>{genders.map((item) => <Pressable key={item} style={[styles.genderOption, gender === item && styles.genderSelected]} onPress={() => { setGender(item); setGenderOpen(false); setError(''); }}><Text style={[styles.genderText, gender === item && styles.genderTextSelected]}>{item}</Text>{gender === item && <Text style={styles.genderCheck}>✓</Text>}</Pressable>)}</View></Pressable></Modal>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fbfcfe' }, safe: { flex: 1 }, flex: { flex: 1 }, content: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 28, paddingBottom: 22 },
  back: { width: 45, height: 45, justifyContent: 'center', marginTop: 4 }, backText: { color: '#435c79', fontSize: 48, lineHeight: 50, fontWeight: '200' }, title: { color: INK, fontSize: 35, lineHeight: 42, fontWeight: '900', letterSpacing: -1, textAlign: 'center', marginTop: 25 }, subtitle: { color: MUTED, fontSize: 18, lineHeight: 28, textAlign: 'center', marginTop: 12 },
  photoSection: { alignItems: 'center', marginTop: 38, marginBottom: 37 }, photoCircle: { width: 138, height: 138, borderRadius: 69, backgroundColor: '#eef2f8', alignItems: 'center', justifyContent: 'center' }, photo: { width: '100%', height: '100%', borderRadius: 69 }, camera: { color: NAVY, fontSize: 48 }, photoPlus: { position: 'absolute', width: 42, height: 42, borderRadius: 21, backgroundColor: NAVY, right: 3, bottom: 5, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }, plus: { color: '#fff', fontSize: 30, lineHeight: 33, fontWeight: '300' }, photoTitle: { color: NAVY, fontSize: 19, fontWeight: '800', marginTop: 18 }, optional: { color: MUTED, fontSize: 16, marginTop: 6 },
  label: { color: '#173b6c', fontSize: 17, marginBottom: 11, marginTop: 17 }, field: { height: 75, borderWidth: 1.3, borderColor: FIELD, borderRadius: 16, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 21 }, icon: { color: '#5b7698', fontSize: 24, width: 39 }, input: { flex: 1, height: '100%', color: INK, fontSize: 20 }, selectText: { flex: 1, color: INK, fontSize: 19 }, placeholder: { color: '#9aa8ba' }, chevron: { color: INK, fontSize: 27 }, availableIcon: { width: 29, height: 29, borderWidth: 2, borderColor: GREEN, borderRadius: 15, color: GREEN, textAlign: 'center', lineHeight: 25, fontSize: 18, fontWeight: '800' }, usernameMessage: { color: MUTED, fontSize: 15, marginTop: 11 }, availableText: { color: GREEN }, invalidText: { color: '#c93838' }, hint: { color: MUTED, fontSize: 13.5, marginTop: 9 }, error: { color: '#c93838', fontSize: 14, textAlign: 'center', marginTop: 14 },
  continueButton: { height: 64, borderRadius: 32, backgroundColor: NAVY, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 30, shadowColor: NAVY, shadowOpacity: 0.15, shadowRadius: 9, elevation: 3 }, disabled: { opacity: 0.5 }, pressed: { opacity: 0.82 }, continueText: { color: '#fff', fontSize: 20, fontWeight: '800' }, arrow: { color: '#fff', fontSize: 30, position: 'absolute', right: 38 }, secure: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 27 }, lock: { color: '#7b8da4', fontSize: 17 }, secureText: { color: '#7b8da4', fontSize: 14 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(8,20,40,0.35)', justifyContent: 'flex-end' }, sheet: { backgroundColor: '#fff', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 24, paddingBottom: 38 }, sheetTitle: { color: INK, fontSize: 20, fontWeight: '900', marginBottom: 15 }, genderOption: { height: 54, borderRadius: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, genderSelected: { backgroundColor: '#edf3fa' }, genderText: { color: INK, fontSize: 16 }, genderTextSelected: { color: NAVY, fontWeight: '800' }, genderCheck: { color: NAVY, fontSize: 18, fontWeight: '900' },
});
