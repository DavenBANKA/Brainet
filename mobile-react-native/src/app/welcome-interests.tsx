import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const NAVY = '#073b79';
const INK = '#091429';
const MUTED = '#64738a';
const LINE = '#dce3ec';
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? (Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api');

const interests = [
  { name: 'Business', icon: '✓' }, { name: 'Innovation', icon: '♧' },
  { name: 'Technologie', icon: '✓' }, { name: 'Réseautage', icon: '♙' },
  { name: 'Emploi', icon: '▣' }, { name: 'Formation', icon: '◇' },
  { name: 'Startups', icon: '✓' }, { name: 'Leadership', icon: '♙' },
];
const suggestions = [
  { name: 'Entrepreneurs francophones', description: 'Échangez, collaborez et développez\nvos projets ensemble.', icon: '♙', tone: '#eaf2ff' },
  { name: 'Femmes & leadership', description: 'Une communauté pour s’inspirer,\napprendre et se soutenir.', icon: '♧', tone: '#fdebf2' },
];

function BrainetMark() {
  return <View style={styles.mark}><Text style={styles.markLetter}>B</Text><View style={styles.nodeOne} /><View style={styles.nodeTwo} /><View style={styles.link} /></View>;
}

export default function WelcomeInterestsScreen() {
  const { studentId, firstName } = useLocalSearchParams<{ studentId?: string; firstName?: string }>();
  const [selected, setSelected] = useState<string[]>(['Business', 'Technologie', 'Startups']);
  const [communities, setCommunities] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggle = (value: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => setter((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);

  async function finish(skip = false) {
    if (!studentId) { setError('Session d’inscription introuvable.'); return; }
    setSaving(true); setError('');
    try {
      const response = await fetch(`${API_URL}/students/${encodeURIComponent(studentId)}/preferences`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interests: skip ? [] : selected, communities: skip ? [] : communities }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Impossible d’enregistrer vos préférences.');
      router.replace({ pathname: '/feed', params: { firstName: firstName || 'test', userId: studentId } });
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Enregistrement impossible.'); }
    finally { setSaving(false); }
  }

  return <View style={styles.screen}><StatusBar style="dark" /><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <View style={styles.hero}><BrainetMark /><Text style={styles.title}>Bienvenue sur Brainet</Text><Text style={styles.subtitle}>Personnalisez votre expérience en{`\n`}choisissant quelques centres d’intérêt.</Text></View>
    <Text style={styles.sectionTitle}>♡  Centres d’intérêt</Text>
    <View style={styles.grid}>{interests.map((interest) => { const active = selected.includes(interest.name); return <Pressable key={interest.name} style={[styles.interest, active && styles.interestActive]} onPress={() => toggle(interest.name, setSelected)} accessibilityRole="checkbox" accessibilityState={{ checked: active }}><View style={[styles.interestIconWrap, active && styles.interestIconActive]}><Text style={[styles.interestIcon, active && styles.interestIconSelected]}>{active ? '✓' : interest.icon}</Text></View><Text style={[styles.interestName, active && styles.interestNameActive]}>{interest.name}</Text></Pressable>; })}</View>

    <Text style={[styles.sectionTitle, styles.communityHeading]}>♙  Communautés suggérées</Text>
    <View style={styles.communityList}>{suggestions.map((community) => { const joined = communities.includes(community.name); return <View key={community.name} style={styles.communityCard}><View style={[styles.communityIconWrap, { backgroundColor: community.tone }]}><Text style={styles.communityIcon}>{community.icon}</Text></View><View style={styles.communityCopy}><Text style={styles.communityName}>{community.name}</Text><Text style={styles.communityDescription}>{community.description}</Text></View><Pressable style={[styles.join, joined && styles.joined]} onPress={() => toggle(community.name, setCommunities)} accessibilityRole="checkbox" accessibilityState={{ checked: joined }}><Text style={[styles.joinText, joined && styles.joinTextActive]}>{joined ? '✓' : '+'}</Text></Pressable></View>; })}</View>
    {Boolean(error) && <Text style={styles.error}>{error}</Text>}
    <Pressable style={({ pressed }) => [styles.discover, saving && styles.disabled, pressed && !saving && styles.pressed]} disabled={saving} onPress={() => void finish(false)}>{saving ? <ActivityIndicator color="#fff" /> : <><Text style={styles.discoverText}>Découvrir Brainet</Text><Text style={styles.arrow}>→</Text></>}</Pressable>
    <Pressable style={styles.skip} disabled={saving} onPress={() => void finish(true)}><Text style={styles.skipText}>Passer pour le moment</Text></Pressable>
    <View style={styles.secure}><Text style={styles.secureText}>♙  Vos informations sont sécurisées</Text></View><View style={styles.footer}><Text style={styles.footerText}>ℬ  Brainet — Réseau social professionnel</Text></View>
  </ScrollView></SafeAreaView></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fbfcfe' }, safe: { flex: 1 }, content: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 27, paddingBottom: 21 },
  hero: { alignItems: 'center', paddingTop: 68, paddingBottom: 45 }, mark: { width: 57, height: 61, alignItems: 'center', justifyContent: 'center', marginBottom: 35 }, markLetter: { color: NAVY, fontSize: 63, lineHeight: 67, fontWeight: '900', fontFamily: 'serif' }, nodeOne: { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff', left: 16, top: 19 }, nodeTwo: { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff', right: 14, top: 28 }, link: { position: 'absolute', width: 26, height: 2, backgroundColor: '#fff', top: 27, left: 20, transform: [{ rotate: '19deg' }] },
  title: { color: INK, fontSize: 34, lineHeight: 41, fontWeight: '900', letterSpacing: -0.8, textAlign: 'center' }, subtitle: { color: MUTED, fontSize: 17, lineHeight: 25, textAlign: 'center', marginTop: 13 }, sectionTitle: { color: '#12376c', fontSize: 17, fontWeight: '800', marginBottom: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 13 }, interest: { width: '22.7%', aspectRatio: 0.96, minHeight: 103, borderWidth: 1.3, borderColor: LINE, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }, interestActive: { backgroundColor: NAVY, borderColor: NAVY }, interestIconWrap: { height: 39, justifyContent: 'center' }, interestIconActive: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#fff', alignItems: 'center' }, interestIcon: { color: NAVY, fontSize: 26 }, interestIconSelected: { color: NAVY, fontSize: 16, fontWeight: '900', lineHeight: 28 }, interestName: { color: INK, fontSize: 13.5, marginTop: 10 }, interestNameActive: { color: '#fff' },
  communityHeading: { marginTop: 46 }, communityList: { gap: 17 }, communityCard: { minHeight: 111, borderWidth: 1.2, borderColor: LINE, borderRadius: 16, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', padding: 15, shadowColor: '#718096', shadowOpacity: 0.05, shadowRadius: 6, elevation: 1 }, communityIconWrap: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', marginRight: 17 }, communityIcon: { color: NAVY, fontSize: 31 }, communityCopy: { flex: 1 }, communityName: { color: INK, fontSize: 15.5, fontWeight: '800', marginBottom: 6 }, communityDescription: { color: MUTED, fontSize: 12.5, lineHeight: 18 }, join: { width: 39, height: 39, borderRadius: 20, borderWidth: 2, borderColor: NAVY, alignItems: 'center', justifyContent: 'center' }, joined: { backgroundColor: NAVY }, joinText: { color: NAVY, fontSize: 29, lineHeight: 32, fontWeight: '300' }, joinTextActive: { color: '#fff', fontSize: 18, fontWeight: '900' },
  error: { color: '#c93838', fontSize: 14, textAlign: 'center', marginTop: 17 }, discover: { height: 63, borderRadius: 32, backgroundColor: NAVY, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 29, shadowColor: NAVY, shadowOpacity: 0.15, shadowRadius: 9, elevation: 3 }, disabled: { opacity: 0.55 }, pressed: { opacity: 0.82 }, discoverText: { color: '#fff', fontSize: 19, fontWeight: '800' }, arrow: { color: '#fff', fontSize: 29, position: 'absolute', right: 39 }, skip: { alignSelf: 'center', padding: 18 }, skipText: { color: NAVY, fontSize: 15, fontWeight: '800' }, secure: { alignItems: 'center', marginTop: 11 }, secureText: { color: '#7b8da4', fontSize: 13.5 }, footer: { alignItems: 'center', marginTop: 25 }, footerText: { color: '#9bacbf', fontSize: 13 },
});
