import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const NAVY = '#092f62';
const INK = '#091429';
const MUTED = '#53627a';
const LINE = '#dce4ee';

const features = [
  { icon: '▤', title: 'Flux principal', body: 'Suivez les actualités importantes\net partagez des posts.' },
  { icon: '♙', title: 'Communautés', body: 'Rejoignez ou créez des groupes\nde discussion.' },
  { icon: '▦', title: 'Espaces & Outils', body: 'Organisez vos réunions, partages\net calendriers.' },
];

function SocialPreview() {
  return (
    <View style={styles.preview} accessibilityLabel="Aperçu du flux social Brainet">
      <View style={[styles.reaction, styles.reactionLeftTop]}><Text style={styles.heart}>♥</Text></View>
      <View style={[styles.reaction, styles.reactionRight]}><Text style={styles.heart}>♥</Text></View>
      <View style={[styles.bubble, styles.bubbleLeft]}><Text style={styles.bubbleText}>•••</Text></View>
      <View style={styles.phoneCard}>
        <View style={styles.miniHeader}>
          <Text style={styles.miniLogo}>Brainet</Text><Text style={styles.miniDots}>⌕  ≡</Text>
        </View>
        <View style={styles.avatars}>
          {['#f0a990', '#5d7d9c', '#c9a16d', '#d88981', '#667d98'].map((color, index) => (
            <View key={color} style={[styles.avatar, { backgroundColor: color }, index === 0 && styles.avatarActive]} />
          ))}
        </View>
        <View style={styles.postAuthor}><View style={styles.authorAvatar} /><View><Text style={styles.authorName}>Camille</Text><Text style={styles.postMeta}>2 h · ◉</Text></View></View>
        <Text style={styles.postText}>Coucher de soleil parfait pour finir la journée 🌅</Text>
        <View style={styles.sunset}><View style={styles.sun} /><View style={styles.skyline}><Text style={styles.skylineText}>▥ ▮ ▥ ▮ ▥ ▮</Text></View></View>
        <View style={styles.postStats}><Text style={styles.likes}>● ♥  128</Text><Text style={styles.comments}>24 commentaires</Text></View>
        <View style={styles.miniTabs}><Text>⌂</Text><Text>♙</Text><Text style={styles.tabPlus}>+</Text><Text>♧</Text><Text>≡</Text></View>
      </View>
    </View>
  );
}

export default function WelcomeScreen() {
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.logo}>Brainet</Text>
            <View style={styles.headerActions}>
              <Pressable style={styles.language} accessibilityRole="button" accessibilityLabel="Changer la langue">
                <Text style={styles.languageText}>◎  FR</Text>
              </Pressable>
              <Pressable style={styles.menu} accessibilityRole="button" accessibilityLabel="Ouvrir le menu">
                <Text style={styles.menuText}>☰</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.eyebrow}><Text style={styles.eyebrowText}>◉  LE RÉSEAU SOCIAL QUI RASSEMBLE TOUT LE MONDE</Text></View>
          <Text style={styles.title}>Le réseau social qui{`\n`}réinvente la façon{`\n`}dont vous connectez</Text>
          <Text style={styles.subtitle}>Partagez vos moments, rejoignez des communautés qui vous ressemblent et restez connecté avec ceux qui comptent — tout dans un seul réseau.</Text>

          <SocialPreview />

          <Pressable style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]} onPress={() => router.push('/login')} accessibilityRole="button">
            <Text style={styles.primaryLabel}>Connexion</Text><Text style={styles.primaryArrow}>→</Text>
          </Pressable>
          <Pressable style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]} onPress={() => router.push('/register')} accessibilityRole="button">
            <Text style={styles.secondaryLabel}>Créer un compte</Text>
          </Pressable>

          <View style={styles.featureList}>
            {features.map((feature) => (
              <Pressable key={feature.title} style={({ pressed }) => [styles.feature, pressed && styles.featurePressed]} accessibilityRole="button">
                <View style={styles.featureIcon}><Text style={styles.featureIconText}>{feature.icon}</Text></View>
                <View style={styles.featureCopy}><Text style={styles.featureTitle}>{feature.title}</Text><Text style={styles.featureBody}>{feature.body}</Text></View>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            ))}
          </View>

          <Pressable style={({ pressed }) => [styles.experience, pressed && styles.experiencePressed]} accessibilityRole="button">
            <View style={styles.orbitOne} /><View style={styles.orbitTwo} />
            <View style={styles.experienceCopy}><Text style={styles.experienceTitle}>Vivez l’expérience Brainet</Text><Text style={styles.experienceBody}>Plongez dans un réseau pensé pour{`\n`}vous, unique et innovant.</Text></View>
            <View style={styles.experienceArrow}><Text style={styles.experienceArrowText}>→</Text></View>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8fafc' },
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 34, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { height: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { color: NAVY, fontSize: 34, fontWeight: '700', fontStyle: 'italic', fontFamily: 'serif', letterSpacing: -2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  language: { borderWidth: 1, borderColor: LINE, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: '#fff' },
  languageText: { color: NAVY, fontSize: 15, fontWeight: '700' },
  menu: { width: 34, height: 38, alignItems: 'center', justifyContent: 'center' },
  menuText: { color: NAVY, fontSize: 27, lineHeight: 30 },
  eyebrow: { alignSelf: 'center', backgroundColor: '#edf2f7', borderWidth: 1, borderColor: LINE, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, marginTop: 3, marginBottom: 19 },
  eyebrowText: { color: NAVY, fontSize: 10, fontWeight: '800', letterSpacing: 0.65 },
  title: { color: INK, fontSize: 39, lineHeight: 45, letterSpacing: -1.3, fontWeight: '900', marginHorizontal: 6 },
  subtitle: { color: MUTED, fontSize: 17, lineHeight: 24, marginHorizontal: 6, marginTop: 13, marginBottom: 18 },
  preview: { height: 305, borderWidth: 1, borderColor: LINE, borderRadius: 17, backgroundColor: '#f9fbfd', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 16 },
  phoneCard: { width: 188, height: 275, borderRadius: 25, backgroundColor: '#fff', padding: 11, shadowColor: '#718096', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 6, borderWidth: 1, borderColor: '#e7ebf0' },
  miniHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  miniLogo: { color: NAVY, fontFamily: 'serif', fontStyle: 'italic', fontWeight: '800', fontSize: 12 }, miniDots: { color: NAVY, fontSize: 11 },
  avatars: { flexDirection: 'row', gap: 5, marginVertical: 8 }, avatar: { width: 23, height: 23, borderRadius: 12, borderWidth: 2, borderColor: '#fff' }, avatarActive: { borderColor: '#e8504f' },
  postAuthor: { flexDirection: 'row', alignItems: 'center', gap: 6 }, authorAvatar: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#d49b7f' }, authorName: { color: INK, fontSize: 8, fontWeight: '800' }, postMeta: { color: '#7a8798', fontSize: 6 }, postText: { color: '#263449', fontSize: 7, lineHeight: 10, marginVertical: 6 },
  sunset: { height: 105, borderRadius: 4, overflow: 'hidden', backgroundColor: '#f6ad72', justifyContent: 'flex-end' }, sun: { position: 'absolute', width: 26, height: 26, borderRadius: 13, backgroundColor: '#ffe09a', right: 25, top: 29 }, skyline: { height: 39, backgroundColor: '#18314c', justifyContent: 'flex-end' }, skylineText: { color: '#0d223a', fontSize: 22, letterSpacing: -2 },
  postStats: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 6 }, likes: { color: '#e74351', fontSize: 6 }, comments: { color: '#7a8798', fontSize: 6 }, miniTabs: { borderTopWidth: 1, borderTopColor: '#edf0f4', paddingTop: 6, flexDirection: 'row', justifyContent: 'space-around', color: NAVY }, tabPlus: { color: '#fff', backgroundColor: NAVY, borderRadius: 10, width: 18, textAlign: 'center', overflow: 'hidden' },
  reaction: { position: 'absolute', width: 45, height: 42, borderRadius: 11, backgroundColor: '#ef3340', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '8deg' }], shadowColor: '#c12f3a', shadowOpacity: 0.25, shadowRadius: 5, elevation: 4 }, reactionLeftTop: { left: 26, top: 55 }, reactionRight: { right: 23, top: 161, width: 58, height: 54 }, heart: { color: '#fff', fontSize: 25 },
  bubble: { position: 'absolute', backgroundColor: '#fff', borderRadius: 24, paddingHorizontal: 13, paddingVertical: 8, shadowColor: '#6c7a8e', shadowOpacity: 0.15, shadowRadius: 7, elevation: 4 }, bubbleLeft: { left: 27, bottom: 40 }, bubbleText: { color: INK, fontSize: 18, fontWeight: '900', letterSpacing: 1 },
  primaryButton: { height: 55, borderRadius: 7, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', marginBottom: 11 }, primaryLabel: { color: '#fff', fontSize: 18, fontWeight: '800' }, primaryArrow: { color: '#fff', position: 'absolute', right: 31, fontSize: 27, fontWeight: '300' },
  secondaryButton: { height: 55, borderRadius: 7, borderWidth: 1.4, borderColor: NAVY, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', marginBottom: 14 }, secondaryLabel: { color: NAVY, fontSize: 18, fontWeight: '800' }, pressed: { opacity: 0.82, transform: [{ scale: 0.995 }] },
  featureList: { gap: 2, marginBottom: 14 }, feature: { minHeight: 82, borderWidth: 1, borderColor: '#e2e7ee', backgroundColor: '#fff', borderRadius: 15, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, shadowColor: '#8591a2', shadowOpacity: 0.05, shadowRadius: 5, elevation: 1 }, featurePressed: { backgroundColor: '#f4f7fa' }, featureIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#edf2f8', alignItems: 'center', justifyContent: 'center', marginRight: 13 }, featureIconText: { color: NAVY, fontSize: 28, fontWeight: '700' }, featureCopy: { flex: 1 }, featureTitle: { color: NAVY, fontSize: 17, fontWeight: '800', marginBottom: 2 }, featureBody: { color: MUTED, fontSize: 13, lineHeight: 17 }, chevron: { color: NAVY, fontSize: 33, fontWeight: '300' },
  experience: { minHeight: 122, borderRadius: 17, overflow: 'hidden', backgroundColor: '#031f43', flexDirection: 'row', alignItems: 'center', padding: 20 }, experiencePressed: { opacity: 0.92 }, experienceCopy: { flex: 1, zIndex: 2 }, experienceTitle: { color: '#fff', fontSize: 19, fontWeight: '900', marginBottom: 8 }, experienceBody: { color: '#dbe7f6', fontSize: 14, lineHeight: 20 }, experienceArrow: { width: 47, height: 47, borderRadius: 24, backgroundColor: '#f5f8fc', alignItems: 'center', justifyContent: 'center', zIndex: 2 }, experienceArrowText: { color: NAVY, fontSize: 27 }, orbitOne: { position: 'absolute', width: 240, height: 90, borderRadius: 120, borderWidth: 1, borderColor: '#31557c', right: -55, bottom: -32, transform: [{ rotate: '-15deg' }] }, orbitTwo: { position: 'absolute', width: 180, height: 68, borderRadius: 90, borderWidth: 1, borderColor: '#31557c', right: -25, bottom: -20, transform: [{ rotate: '-15deg' }] },
});
