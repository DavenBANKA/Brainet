import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const NAVY = '#073b79';
const INK = '#091429';
const MUTED = '#64738a';
const LINE = '#dce4ed';
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? (Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api');
const icons = ['♙', '♢', '▥', '</>', '♧', '◉', '+'];

export default function CreatePrivateGroupScreen() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIcon, setSelectedIcon] = useState(icons[0]);
  const [error, setError] = useState('');

  async function submit() {
    if (name.trim().length < 3) { setError('Le nom doit contenir au moins 3 caractères.'); return; }
    if (!userId) { setError('Reconnectez-vous avant de créer un groupe.'); return; }
    setError('');
    try {
      const response = await fetch(`${API_URL}/students/${encodeURIComponent(userId)}/private-groups`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), description: description.trim(), icon: selectedIcon }) });
      const payload = await response.json(); if (!response.ok) throw new Error(payload.error || 'Création impossible.');
      router.replace({ pathname: '/private-groups', params: { userId } });
    } catch (e) { setError(e instanceof Error ? e.message : 'Création impossible.'); }
  }

  return <View style={styles.screen}><StatusBar style="light" /><View style={styles.darkTop} /><SafeAreaView edges={['top']} style={styles.safe}><KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><View style={styles.sheet}><View style={styles.grabber} /><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
    <View style={styles.header}><Text style={styles.title}>Créer un groupe privé</Text><Pressable style={styles.close} onPress={() => router.back()} accessibilityLabel="Fermer"><Text style={styles.closeText}>×</Text></Pressable></View>
    <Text style={styles.subtitle}>Ce groupe ne sera pas affiché dans l’exploration.{`\n`}Invitez des membres depuis la fiche du groupe après création.</Text>

    <Text style={styles.label}>Nom du groupe</Text><View style={styles.nameField}><Text style={styles.inputIcon}>♙</Text><TextInput style={styles.input} value={name} onChangeText={(value) => { setName(value.slice(0, 60)); setError(''); }} placeholder="Ex. Projet équipe Alpha" placeholderTextColor="#8d98a9" maxLength={60} /></View><Text style={styles.counter}>{name.length}/60</Text>
    <Text style={styles.label}>Description (optionnel)</Text><View style={styles.descriptionField}><Text style={styles.descriptionIcon}>▤</Text><TextInput style={styles.descriptionInput} value={description} onChangeText={(value) => setDescription(value.slice(0, 300))} placeholder="Objectifs, règles, informations importantes…" placeholderTextColor="#8d98a9" multiline textAlignVertical="top" maxLength={300} /></View><Text style={styles.counter}>{description.length}/300</Text>

    <Text style={styles.iconLabel}>Icône du groupe</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.icons}>{icons.map((icon) => <Pressable key={icon} style={[styles.iconButton, selectedIcon === icon && styles.iconButtonActive]} onPress={() => setSelectedIcon(icon)}><Text style={[styles.iconText, selectedIcon === icon && styles.iconTextActive]}>{icon}</Text></Pressable>)}</ScrollView>

    <View style={styles.privateInfo}><View style={styles.lockCircle}><Text style={styles.lock}>▣</Text></View><View style={styles.privateCopy}><Text style={styles.privateTitle}>Groupe privé</Text><Text style={styles.privateBody}>Seuls les membres invités peuvent voir et accéder{`\n`}à ce groupe et son contenu.</Text></View></View>
    {Boolean(error) && <Text style={styles.error}>{error}</Text>}
    <Pressable style={({ pressed }) => [styles.submit, name.trim().length < 3 && styles.disabled, pressed && name.trim().length >= 3 && styles.pressed]} onPress={() => void submit()}><Text style={styles.submitText}>⊕  Créer le groupe</Text></Pressable>
  </ScrollView>
  <View style={styles.bottomNav}>{[{icon:'⌂',label:'Accueil'},{icon:'♟',label:'Réseau'},{icon:'+',label:''},{icon:'▢',label:'Messages',badge:'2'},{icon:'TB',label:'Moi'}].map((item, index) => <View key={`${item.label}-${index}`} style={styles.navItem}><View style={index === 2 ? styles.navPlus : index === 4 ? styles.profileRound : undefined}><Text style={[styles.navIcon, index === 1 && styles.navActive, index === 2 && styles.navPlusText, index === 4 && styles.profileText]}>{item.icon}</Text>{item.badge && <View style={styles.navBadge}><Text style={styles.navBadgeText}>{item.badge}</Text></View>}</View>{Boolean(item.label) && <Text style={[styles.navLabel, index === 1 && styles.navActive]}>{item.label}</Text>}</View>)}</View>
  </View></KeyboardAvoidingView></SafeAreaView></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b1016' }, darkTop: { position: 'absolute', left: 0, right: 0, top: 0, height: 120, backgroundColor: '#0b1016' }, safe: { flex: 1, paddingTop: 58 }, flex: { flex: 1 }, sheet: { flex: 1, backgroundColor: '#fbfcfe', borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' }, grabber: { width: 66, height: 6, borderRadius: 3, backgroundColor: '#c8d0dc', alignSelf: 'center', marginTop: 17 }, content: { paddingHorizontal: 27, paddingBottom: 28, width: '100%', maxWidth: 620, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20 }, title: { color: INK, fontSize: 25, fontWeight: '900', letterSpacing: -0.4 }, close: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: LINE, alignItems: 'center', justifyContent: 'center' }, closeText: { color: '#344c6a', fontSize: 33, lineHeight: 36, fontWeight: '200' }, subtitle: { color: MUTED, fontSize: 14.5, lineHeight: 23, marginTop: 8, marginBottom: 47 },
  label: { color: INK, fontSize: 16, fontWeight: '900', marginBottom: 15 }, nameField: { height: 76, borderRadius: 17, borderWidth: 1.3, borderColor: LINE, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 }, inputIcon: { color: '#657b98', fontSize: 27, width: 42 }, input: { flex: 1, height: '100%', color: INK, fontSize: 17 }, counter: { color: MUTED, fontSize: 13, textAlign: 'right', marginTop: 8, marginBottom: 31 }, descriptionField: { height: 178, borderRadius: 17, borderWidth: 1.3, borderColor: LINE, backgroundColor: '#fff', flexDirection: 'row', padding: 20 }, descriptionIcon: { color: '#657b98', fontSize: 27, width: 42 }, descriptionInput: { flex: 1, height: '100%', color: INK, fontSize: 16, lineHeight: 23, paddingTop: 3 },
  iconLabel: { color: INK, fontSize: 16, fontWeight: '900', marginBottom: 17 }, icons: { gap: 11, paddingBottom: 2 }, iconButton: { width: 61, height: 61, borderRadius: 31, backgroundColor: '#f1f4f8', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' }, iconButtonActive: { backgroundColor: '#fff', borderColor: '#1457d5' }, iconText: { color: NAVY, fontSize: 27 }, iconTextActive: { color: NAVY },
  privateInfo: { minHeight: 112, borderRadius: 16, backgroundColor: '#edf5ff', flexDirection: 'row', alignItems: 'center', padding: 17, marginTop: 34 }, lockCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#1461ce', alignItems: 'center', justifyContent: 'center' }, lock: { color: '#fff', fontSize: 25 }, privateCopy: { flex: 1, marginLeft: 15 }, privateTitle: { color: NAVY, fontSize: 16, fontWeight: '900' }, privateBody: { color: '#274d7c', fontSize: 13.5, lineHeight: 21, marginTop: 5 }, error: { color: '#c93838', textAlign: 'center', fontSize: 14, marginTop: 15 }, submit: { height: 67, borderRadius: 18, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center', marginTop: 27 }, disabled: { opacity: 0.5 }, pressed: { opacity: 0.82 }, submitText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  bottomNav: { height: 80, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5eaf0', flexDirection: 'row', alignItems: 'center', paddingBottom: 4 }, navItem: { flex: 1, alignItems: 'center' }, navIcon: { color: '#61738a', fontSize: 25, lineHeight: 31 }, navLabel: { color: '#53627a', fontSize: 10.5 }, navActive: { color: NAVY, fontWeight: '800' }, navPlus: { width: 52, height: 52, borderRadius: 17, backgroundColor: '#1457d5', alignItems: 'center', justifyContent: 'center' }, navPlusText: { color: '#fff', fontSize: 35, lineHeight: 41 }, profileRound: { width: 37, height: 37, borderRadius: 19, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' }, profileText: { color: '#fff', fontSize: 12, fontWeight: '900' }, navBadge: { position: 'absolute', right: -8, top: -5, width: 19, height: 19, borderRadius: 10, backgroundColor: '#ef334e', alignItems: 'center', justifyContent: 'center' }, navBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
});
