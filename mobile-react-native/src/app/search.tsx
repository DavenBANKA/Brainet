import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const NAVY = '#073b79';
const INK = '#091429';
const MUTED = '#64738a';
const LINE = '#e2e8f0';
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? (Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api');
type SearchResult = { id: string; type: 'student' | 'organization' | 'community'; name?: string | null; first_name?: string; last_name?: string };

const filters = ['Tout', 'Personnes', 'Communautés', 'Groupes privés'];
const suggestions = [
  { name: 'Product Builders', members: '3,2 k membres', icon: '◈', color: '#123d67' },
  { name: 'AI & Data Togo', members: '8,3 k membres', icon: '◉', color: '#17618a' },
];

export default function SearchScreen() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('Tout');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [joined, setJoined] = useState<string[]>([]);

  useEffect(() => {
    const cleanQuery = query.trim();
    if (cleanQuery.length < 2) { setResults([]); setLoading(false); setError(''); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true); setError('');
      try {
        const response = await fetch(`${API_URL}/social/search/users?q=${encodeURIComponent(cleanQuery)}&limit=30`, { signal: controller.signal });
        const data = await response.json().catch(() => []);
        if (!response.ok) throw new Error(data.error || 'Recherche impossible.');
        setResults(Array.isArray(data) ? data : []);
      } catch (searchError) {
        if (searchError instanceof Error && searchError.name !== 'AbortError') setError(searchError.message);
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 450);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  const visibleResults = results.filter((result) => {
    if (activeFilter === 'Personnes') return result.type === 'student' || result.type === 'organization';
    if (activeFilter === 'Communautés') return result.type === 'community';
    if (activeFilter === 'Groupes privés') return false;
    return true;
  });
  const showEmpty = query.trim().length >= 2 && !loading && visibleResults.length === 0;

  return <View style={styles.screen}><StatusBar style="dark" /><SafeAreaView edges={['top']} style={styles.safe}>
    <View style={styles.header}><Pressable onPress={() => router.back()} hitSlop={12}><Text style={styles.back}>‹</Text></Pressable><Text style={styles.title}>Recherche</Text><Pressable hitSlop={12}><Text style={styles.tune}>☷</Text></Pressable></View>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={styles.searchField}><Text style={styles.searchIcon}>⌕</Text><TextInput style={styles.input} value={query} onChangeText={setQuery} placeholder="Rechercher" placeholderTextColor="#8e9caf" autoFocus autoCapitalize="none" autoCorrect={false} returnKeyType="search" />{Boolean(query) && <Pressable onPress={() => setQuery('')} hitSlop={10}><Text style={styles.clear}>×</Text></Pressable>}</View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>{filters.map((filter) => <Pressable key={filter} onPress={() => filter === 'Groupes privés' ? router.push({ pathname: '/private-groups', params: { userId: userId || '' } }) : filter === 'Communautés' && query.trim().length < 2 ? router.push({ pathname: '/communities', params: { userId: userId || '' } }) : setActiveFilter(filter)} style={[styles.filter, activeFilter === filter && styles.filterActive]}><Text style={[styles.filterText, activeFilter === filter && styles.filterTextActive]}>{filter}</Text></Pressable>)}</ScrollView>

      {loading && <View style={styles.loading}><ActivityIndicator color={NAVY} /><Text style={styles.loadingText}>Recherche en cours…</Text></View>}
      {Boolean(error) && <Text style={styles.error}>{error}</Text>}
      {!loading && visibleResults.length > 0 && <View style={styles.results}>{visibleResults.map((result) => { const label = result.name || `${result.first_name || ''} ${result.last_name || ''}`.trim() || 'Membre Brainet'; const initials = label.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(); return <Pressable key={`${result.type}-${result.id}`} style={styles.result}><View style={styles.resultAvatar}><Text style={styles.resultInitials}>{initials}</Text></View><View style={styles.resultCopy}><Text style={styles.resultName}>{label}</Text><Text style={styles.resultType}>{result.type === 'student' ? 'Personne' : result.type === 'community' ? 'Communauté' : 'Entreprise'}</Text></View><Text style={styles.resultArrow}>›</Text></Pressable>; })}</View>}

      {showEmpty && <View style={styles.empty}><View style={styles.emptyArt}><View style={styles.lens} /><View style={styles.handle} /><Text style={styles.sparkOne}>＋</Text><Text style={styles.sparkTwo}>＋</Text></View><Text style={styles.emptyTitle}>Aucun résultat</Text><Text style={styles.emptyBody}>Essayez un autre mot-clé ou{`\n`}explorez les communautés suggérées.</Text></View>}

      {(showEmpty || query.trim().length < 2) && <View style={styles.suggestions}><View style={styles.suggestionHeader}><Text style={styles.suggestionTitle}>Communautés suggérées</Text><Text style={styles.seeAll}>Voir tout</Text></View>{suggestions.map((item) => { const isJoined = joined.includes(item.name); return <View key={item.name} style={styles.suggestionCard}><View style={[styles.suggestionIcon, { backgroundColor: item.color }]}><Text style={styles.suggestionIconText}>{item.icon}</Text></View><View style={styles.suggestionCopy}><Text style={styles.suggestionName}>{item.name}</Text><Text style={styles.members}>{item.members}</Text></View><Pressable style={[styles.join, isJoined && styles.joined]} onPress={() => setJoined((current) => isJoined ? current.filter((name) => name !== item.name) : [...current, item.name])}><Text style={[styles.joinText, isJoined && styles.joinTextActive]}>{isJoined ? 'Rejoint' : 'Rejoindre'}</Text></Pressable></View>; })}</View>}
    </ScrollView>
    <View style={styles.bottomNav}>{[{icon:'⌂',label:'Accueil'},{icon:'♟',label:'Réseau'},{icon:'+',label:''},{icon:'▢',label:'Messages',badge:'2'},{icon:'♙',label:'Moi'}].map((item, index) => <Pressable key={`${item.label}-${index}`} style={styles.navItem} onPress={index === 0 ? () => router.replace('/feed') : undefined}><View style={index === 2 ? styles.navPlus : undefined}><Text style={[styles.navIcon, index === 1 && styles.navActive, index === 2 && styles.navPlusText]}>{item.icon}</Text>{item.badge && <View style={styles.navBadge}><Text style={styles.navBadgeText}>{item.badge}</Text></View>}</View>{Boolean(item.label) && <Text style={[styles.navLabel, index === 1 && styles.navActive]}>{item.label}</Text>}</Pressable>)}</View>
  </SafeAreaView></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fbfcfe' }, safe: { flex: 1 }, header: { height: 76, paddingHorizontal: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, back: { color: '#405a78', fontSize: 47, lineHeight: 49, fontWeight: '200' }, title: { color: INK, fontSize: 22, fontWeight: '900' }, tune: { color: '#3e5879', fontSize: 28, transform: [{ rotate: '90deg' }] }, content: { flexGrow: 1, paddingBottom: 26, width: '100%', maxWidth: 620, alignSelf: 'center' },
  searchField: { height: 68, marginHorizontal: 25, borderWidth: 1.8, borderColor: '#1457d5', borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 19, backgroundColor: '#fff' }, searchIcon: { color: '#4d678a', fontSize: 31, width: 39 }, input: { flex: 1, height: '100%', color: INK, fontSize: 20 }, clear: { width: 27, height: 27, borderRadius: 14, backgroundColor: '#b8c3d3', color: '#fff', textAlign: 'center', lineHeight: 25, fontSize: 22 }, filters: { paddingHorizontal: 25, paddingTop: 30, paddingBottom: 12, gap: 13 }, filter: { height: 49, borderWidth: 1, borderColor: LINE, borderRadius: 15, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }, filterActive: { backgroundColor: NAVY, borderColor: NAVY }, filterText: { color: '#30435f', fontSize: 15 }, filterTextActive: { color: '#fff' },
  loading: { alignItems: 'center', gap: 10, paddingTop: 90 }, loadingText: { color: MUTED, fontSize: 14 }, error: { color: '#c93838', fontSize: 14, textAlign: 'center', marginTop: 30 }, results: { marginHorizontal: 25, marginTop: 20, gap: 10 }, result: { minHeight: 75, borderRadius: 14, borderWidth: 1, borderColor: LINE, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 }, resultAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' }, resultInitials: { color: '#fff', fontSize: 14, fontWeight: '800' }, resultCopy: { flex: 1, marginLeft: 13 }, resultName: { color: INK, fontSize: 15, fontWeight: '800' }, resultType: { color: MUTED, fontSize: 12, marginTop: 4 }, resultArrow: { color: NAVY, fontSize: 28 },
  empty: { alignItems: 'center', paddingTop: 72, paddingBottom: 93 }, emptyArt: { width: 125, height: 112 }, lens: { position: 'absolute', width: 60, height: 60, borderRadius: 30, borderWidth: 3, borderColor: '#a9b9d1', left: 27, top: 24 }, handle: { position: 'absolute', width: 45, height: 8, borderRadius: 4, backgroundColor: '#a9b9d1', left: 73, top: 78, transform: [{ rotate: '47deg' }] }, sparkOne: { position: 'absolute', color: '#c2cee0', fontSize: 27, left: 0, top: 14 }, sparkTwo: { position: 'absolute', color: '#c2cee0', fontSize: 27, right: 0, top: 0 }, emptyTitle: { color: INK, fontSize: 25, fontWeight: '900', marginTop: 12 }, emptyBody: { color: MUTED, fontSize: 16, lineHeight: 25, textAlign: 'center', marginTop: 12 },
  suggestions: { paddingHorizontal: 25 }, suggestionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 19 }, suggestionTitle: { color: INK, fontSize: 19, fontWeight: '900' }, seeAll: { color: '#1457d5', fontSize: 15 }, suggestionCard: { height: 112, borderRadius: 16, borderWidth: 1, borderColor: '#edf0f4', backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', padding: 16, marginBottom: 16, shadowColor: '#718096', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 }, suggestionIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' }, suggestionIconText: { color: '#fff', fontSize: 30 }, suggestionCopy: { flex: 1, marginLeft: 17 }, suggestionName: { color: INK, fontSize: 17, fontWeight: '900' }, members: { color: MUTED, fontSize: 14, marginTop: 7 }, join: { height: 49, minWidth: 111, paddingHorizontal: 16, borderRadius: 25, borderWidth: 1.5, borderColor: '#1457d5', alignItems: 'center', justifyContent: 'center' }, joined: { backgroundColor: NAVY, borderColor: NAVY }, joinText: { color: '#1457d5', fontSize: 15 }, joinTextActive: { color: '#fff' },
  bottomNav: { height: 79, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5eaf0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingBottom: 5 }, navItem: { flex: 1, alignItems: 'center' }, navIcon: { color: '#607189', fontSize: 25, lineHeight: 31 }, navLabel: { color: '#53627a', fontSize: 10.5 }, navActive: { color: NAVY, fontWeight: '800' }, navPlus: { width: 52, height: 52, borderRadius: 17, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' }, navPlusText: { color: '#fff', fontSize: 35, lineHeight: 41 }, navBadge: { position: 'absolute', right: -8, top: -5, width: 19, height: 19, borderRadius: 10, backgroundColor: '#ef334e', alignItems: 'center', justifyContent: 'center' }, navBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
});
