import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const NAVY = '#073b79'; const INK = '#081630'; const MUTED = '#64758d'; const LINE = '#e5eaf1';
const config: Record<string, { title: string; subtitle: string; choices: string[] }> = {
  security: { title: 'Sécurité et confidentialité', subtitle: 'Contrôlez la sécurité de votre compte.', choices: ['Modifier le mot de passe', 'Sessions actives', 'Compte privé', 'Utilisateurs bloqués'] },
  notifications: { title: 'Notifications', subtitle: 'Choisissez les alertes que vous souhaitez recevoir.', choices: ['Activité sur vos publications', 'Nouveaux abonnés', 'Messages directs', 'Communautés et groupes'] },
  language: { title: 'Langue et région', subtitle: 'Adaptez Brainet à votre région.', choices: ['Français', 'English', 'Fuseau horaire automatique', 'Format régional'] },
  appearance: { title: 'Apparence', subtitle: 'Choisissez le thème de l’application.', choices: ['Clair', 'Sombre', 'Système'] },
  visibility: { title: 'Visibilité en ligne', subtitle: 'Gérez votre présence auprès du réseau.', choices: ['Tout le monde', 'Mes abonnements', 'Personne'] },
  accessibility: { title: 'Accessibilité', subtitle: 'Rendez Brainet plus confortable à utiliser.', choices: ['Texte agrandi', 'Contraste renforcé', 'Réduire les animations'] },
  help: { title: 'Centre d’aide', subtitle: 'Ressources et assistance Brainet.', choices: ['Premiers pas', 'Compte et sécurité', 'Publications et communautés', 'Nous contacter'] },
  about: { title: 'À propos de Brainet', subtitle: 'Le réseau social professionnel qui rassemble.', choices: ['Version 2.4.0', 'Conditions d’utilisation', 'Politique de confidentialité', 'Licences open source'] },
};

export default function PreferenceDetail() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const current = config[section || 'help'] || config.help;
  const [selected, setSelected] = useState<string[]>([]);
  const radios = ['Sombre', 'Système', 'Clair', 'Tout le monde', 'Mes abonnements', 'Personne'];
  return <View style={s.screen}><StatusBar style="dark"/><SafeAreaView style={s.safe}>
    <View style={s.header}><Pressable onPress={() => router.back()}><Text style={s.back}>←</Text></Pressable><Text style={s.title}>{current.title}</Text><View style={{ width: 30 }}/></View>
    <ScrollView contentContainerStyle={s.content}><Text style={s.subtitle}>{current.subtitle}</Text><View style={s.card}>
      {current.choices.map((choice, index) => { const on = selected.includes(choice); return <Pressable key={choice} style={[s.row, index > 0 && s.divider]} onPress={() => setSelected(values => on ? values.filter(value => value !== choice) : [...values, choice])}>
        <View style={s.icon}><Text style={s.iconText}>{index % 2 ? '◇' : '◎'}</Text></View><Text style={s.name}>{choice}</Text>
        {radios.includes(choice) ? <View style={[s.radio, on && s.radioOn]}>{on && <View style={s.dot}/>}</View> : <Text style={s.chev}>›</Text>}
      </Pressable>; })}
    </View></ScrollView>
  </SafeAreaView></View>;
}

const s = StyleSheet.create({screen:{flex:1,backgroundColor:'#fbfcfe'},safe:{flex:1},header:{height:72,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:24},back:{fontSize:31,color:INK},title:{fontSize:19,fontWeight:'900',color:INK,maxWidth:'78%',textAlign:'center'},content:{padding:27},subtitle:{fontSize:14.5,lineHeight:22,color:MUTED,marginBottom:25},card:{borderWidth:1,borderColor:LINE,borderRadius:16,backgroundColor:'#fff',overflow:'hidden'},row:{minHeight:72,flexDirection:'row',alignItems:'center',paddingHorizontal:15},divider:{borderTopWidth:1,borderTopColor:LINE},icon:{width:46,height:46,borderRadius:14,backgroundColor:'#edf4ff',alignItems:'center',justifyContent:'center'},iconText:{fontSize:23,color:NAVY},name:{flex:1,fontSize:14.5,fontWeight:'800',color:INK,marginLeft:14},chev:{fontSize:29,color:MUTED},radio:{width:24,height:24,borderRadius:12,borderWidth:2,borderColor:'#9aabc0',alignItems:'center',justifyContent:'center'},radioOn:{borderColor:'#176be2'},dot:{width:11,height:11,borderRadius:6,backgroundColor:'#176be2'}});
