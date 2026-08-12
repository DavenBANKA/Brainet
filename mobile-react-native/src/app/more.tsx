import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const NAVY = '#073b79';
const INK = '#081630';
const MUTED = '#667891';
const LINE = '#e7ecf2';
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ??
  (Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api');

type MenuItem = {
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  tint: string;
  action?: 'logout' | 'delete';
};

const sections: { title: string; items: MenuItem[] }[] = [
  { title: 'Navigation', items: [
    { title: 'Constellation', subtitle: 'Explorez l’univers Brainet.', icon: '⌘', color: '#8752ed', tint: '#f2edff' },
    { title: 'Favoris', subtitle: 'Vos publications enregistrées.', icon: '♧', color: '#ee9a00', tint: '#fff7e8' },
    { title: 'Planning', subtitle: 'Gérez vos événements et rappels.', icon: '□', color: '#11a979', tint: '#eafaf4' },
  ]},
  { title: 'Assistance', items: [
    { title: 'Feedback', subtitle: 'Partagez vos idées et suggestions.', icon: '▢', color: '#8954ed', tint: '#f2edff' },
    { title: 'Centre d’aide', subtitle: 'Consultez l’aide et les ressources.', icon: '◎', color: '#3979e4', tint: '#edf4ff' },
  ]},
  { title: 'Paramètres', items: [
    { title: 'Paramètres du compte', subtitle: 'Gérez vos informations personnelles.', icon: '♙', color: '#2365d2', tint: '#edf4ff' },
    { title: 'Sécurité', subtitle: 'Mot de passe, sessions et confidentialité.', icon: '◇', color: '#11a979', tint: '#eafaf4' },
    { title: 'Notifications', subtitle: 'Préférences de notifications.', icon: '♢', color: '#ee9200', tint: '#fff6e8' },
    { title: 'Apparence', subtitle: 'Thème clair, sombre ou système.', icon: '◉', color: '#8850e9', tint: '#f2edff' },
    { title: 'Langue', subtitle: 'Choisissez votre langue.', icon: '◎', color: '#2b6fd5', tint: '#edf4ff' },
    { title: 'Déconnexion', subtitle: 'Se déconnecter de votre compte.', icon: '↪', color: '#ef334e', tint: '#fff0f1', action: 'logout' },
    { title: 'Supprimer le compte', subtitle: 'Supprimer définitivement votre compte et vos données.', icon: '♜', color: '#ef334e', tint: '#fff0f1', action: 'delete' },
  ]},
];

export default function MoreScreen() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const withUser = { userId: userId || '' };

  function logout() {
    Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: () => router.replace('/login') },
    ]);
  }

  function deleteAccount() {
    if (!userId) {
      Alert.alert('Compte', 'Reconnectez-vous avant de supprimer votre compte.');
      return;
    }
    Alert.alert('Supprimer le compte', 'Cette action est définitive. Toutes vos données seront supprimées.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        try {
          const response = await fetch(`${API_URL}/students/${encodeURIComponent(userId)}/account`, { method: 'DELETE' });
          const payload = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(payload.error || 'Suppression impossible.');
          router.replace('/');
        } catch (error) {
          Alert.alert('Suppression impossible', error instanceof Error ? error.message : 'Veuillez réessayer.');
        }
      }},
    ]);
  }

  function handleItem(item: MenuItem) {
    if (item.action === 'logout') return logout();
    if (item.action === 'delete') return deleteAccount();
    if (item.title === 'Paramètres du compte') return router.push({ pathname: '/settings', params: withUser });
    if (item.title === 'Centre d’aide' || item.title === 'Feedback') return router.push({ pathname: '/preference-detail', params: { ...withUser, section: 'help' } });
    if (item.title === 'Sécurité') return router.push({ pathname: '/preference-detail', params: { ...withUser, section: 'security' } });
    if (item.title === 'Notifications') return router.push({ pathname: '/notifications', params: withUser });
    if (item.title === 'Apparence' || item.title === 'Langue') return router.push({ pathname: '/preference-detail', params: { ...withUser, section: item.title === 'Apparence' ? 'appearance' : 'language' } });
    if (item.title === 'Favoris') return router.push({ pathname: '/profile', params: withUser });
    if (item.title === 'Constellation') return router.push({ pathname: '/communities', params: withUser });
    return router.push({ pathname: '/network', params: withUser });
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={styles.title}>Plus</Text>
              <Text style={styles.subtitle}>Accédez à tous vos outils et paramètres pour{`\n`}une expérience Brainet optimisée.</Text>
            </View>
            <Pressable accessibilityLabel="Rechercher" style={styles.searchButton} onPress={() => router.push({ pathname: '/search', params: withUser })}>
              <Text style={styles.searchIcon}>⌕</Text>
            </Pressable>
          </View>

          {sections.map((section) => (
            <View key={section.title} style={styles.section}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <View style={styles.card}>
                {section.items.map((item, index) => {
                  const danger = Boolean(item.action);
                  return (
                    <Pressable key={item.title} style={({ pressed }) => [styles.row, index > 0 && styles.divider, danger && styles.dangerRow, pressed && styles.pressed]} onPress={() => handleItem(item)}>
                      <View style={[styles.itemIcon, { backgroundColor: item.tint }]}><Text style={[styles.itemIconText, { color: item.color }]}>{item.icon}</Text></View>
                      <View style={styles.rowCopy}>
                        <Text style={[styles.rowTitle, danger && styles.dangerTitle]}>{item.title}</Text>
                        <Text numberOfLines={1} style={styles.rowSubtitle}>{item.subtitle}</Text>
                      </View>
                      <Text style={[styles.chevron, danger && styles.dangerChevron]}>›</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.bottomNav}>
          {[
            { icon: '⌂', label: 'Accueil', action: () => router.replace({ pathname: '/feed', params: withUser }) },
            { icon: '♟', label: 'Réseau', action: () => router.replace({ pathname: '/network', params: withUser }) },
            { icon: '+', label: '', action: () => router.push({ pathname: '/create-community', params: withUser }) },
            { icon: '▢', label: 'Messages', badge: '2' },
            { icon: 'TB', label: 'Moi', action: () => router.replace({ pathname: '/profile', params: withUser }) },
          ].map((item, index) => (
            <Pressable key={`${item.label}-${index}`} style={styles.navItem} onPress={item.action}>
              <View style={index === 2 ? styles.navPlus : index === 4 ? styles.profileRound : undefined}>
                <Text style={[styles.navIcon, index === 2 && styles.navPlusText, index === 4 && styles.profileText]}>{item.icon}</Text>
                {item.badge && <View style={styles.badge}><Text style={styles.badgeText}>{item.badge}</Text></View>}
              </View>
              {Boolean(item.label) && <Text style={[styles.navLabel, index === 4 && styles.navActive]}>{item.label}</Text>}
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fbfcfe' }, safe: { flex: 1 },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 27, paddingTop: 29, paddingBottom: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, headerCopy: { flex: 1 },
  title: { color: INK, fontSize: 28, fontWeight: '900' }, subtitle: { color: MUTED, fontSize: 14.5, lineHeight: 22, marginTop: 7 },
  searchButton: { width: 45, height: 45, alignItems: 'center', justifyContent: 'center', marginTop: -4 }, searchIcon: { color: '#354b68', fontSize: 38, lineHeight: 42 },
  section: { marginTop: 27 }, sectionTitle: { color: INK, fontSize: 15, fontWeight: '900', marginBottom: 12 },
  card: { borderRadius: 16, borderWidth: 1, borderColor: LINE, backgroundColor: '#fff', overflow: 'hidden' },
  row: { minHeight: 76, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }, divider: { borderTopWidth: 1, borderTopColor: LINE },
  dangerRow: { backgroundColor: '#fffafa' }, pressed: { opacity: 0.68 },
  itemIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, itemIconText: { fontSize: 27, fontWeight: '700' },
  rowCopy: { flex: 1, marginLeft: 16 }, rowTitle: { color: INK, fontSize: 15, fontWeight: '800' }, dangerTitle: { color: '#821719' },
  rowSubtitle: { color: MUTED, fontSize: 12.5, marginTop: 4 }, chevron: { color: '#637995', fontSize: 31, fontWeight: '300' }, dangerChevron: { color: '#a96868' },
  bottomNav: { height: 79, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: LINE, flexDirection: 'row', alignItems: 'center', paddingBottom: 4 },
  navItem: { flex: 1, alignItems: 'center' }, navIcon: { color: '#687b93', fontSize: 25, lineHeight: 31 }, navLabel: { color: '#5d6f88', fontSize: 10.5 }, navActive: { color: NAVY, fontWeight: '900' },
  navPlus: { width: 52, height: 52, borderRadius: 17, backgroundColor: '#1457d5', alignItems: 'center', justifyContent: 'center' }, navPlusText: { color: '#fff', fontSize: 35, lineHeight: 41 },
  profileRound: { width: 37, height: 37, borderRadius: 19, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' }, profileText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  badge: { position: 'absolute', right: -8, top: -5, width: 19, height: 19, borderRadius: 10, backgroundColor: '#ef334e', alignItems: 'center', justifyContent: 'center' }, badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
});
