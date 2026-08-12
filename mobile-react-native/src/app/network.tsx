import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const NAVY = '#073b79';
const INK = '#081630';
const MUTED = '#64758d';
const LINE = '#e7ecf2';
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ??
  (Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api');

type FeedPost = {
  id: string;
  authorName: string;
  handle: string;
  initials: string;
  accent: string;
  age: string;
  content: string;
  mediaUrl?: string;
  likes: number;
  comments: number;
  shares: number;
};

const demoPosts: FeedPost[] = [
  { id: 'brainet', authorName: 'Brainet Officiel', handle: '@brainet_officiel', initials: 'B', accent: NAVY, age: '2 h', content: 'L’avenir des communautés en ligne : tendances 2024\nDécouvrez les grandes tendances qui façonnent les communautés en ligne cette année.\n#communautés #tendances2024 #brainet', likes: 126, comments: 18, shares: 42 },
  { id: 'copor', authorName: 'COPOR', handle: '@copor', initials: 'B', accent: '#1767c7', age: '5 h', content: 'Nouveau projet collaboratif lancé aujourd’hui ! 🚀\nRejoignez-nous pour construire ensemble des solutions innovantes.\n#collaboration #projet #COPOR', likes: 89, comments: 12, shares: 0 },
  { id: 'health', authorName: 'Santé publique', handle: '@sante_pub', initials: '♡', accent: '#1aa47a', age: '1 j', content: 'Prévention et sensibilisation : adoptons les bons gestes ensemble.', likes: 61, comments: 7, shares: 9 },
];

function fromApi(raw: Record<string, unknown>, index: number): FeedPost {
  const author = (raw.author ?? {}) as Record<string, unknown>;
  const first = String(author.first_name ?? raw.author_name ?? 'Membre');
  const last = String(author.last_name ?? 'Brainet');
  const media = raw.media_url ?? raw.mediaUrl;
  return {
    id: String(raw.id ?? `api-${index}`), authorName: `${first} ${last}`.trim(),
    handle: `@${`${first}.${last}`.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    initials: `${first[0] ?? 'B'}${last[0] ?? ''}`.toUpperCase(), accent: ['#1856a8', '#8b4fc7', '#139774'][index % 3],
    age: 'récent', content: String(raw.content ?? ''), mediaUrl: typeof media === 'string' ? media : undefined,
    likes: Number(raw.likes_count ?? 0), comments: Number(raw.comments_count ?? 0), shares: Number(raw.shares_count ?? raw.reposts_count ?? 0),
  };
}

function NetworkArtwork() {
  const points = [{l:'48%',t:'39%'},{l:'15%',t:'25%'},{l:'27%',t:'67%'},{l:'68%',t:'19%'},{l:'79%',t:'60%'},{l:'55%',t:'76%'}] as const;
  return <View style={styles.artwork}><View style={styles.glow} />{points.map((point,index)=><View key={index} style={[styles.node,{left:point.l,top:point.t},index===0&&styles.mainNode]}><Text style={[styles.nodePerson,index===0&&styles.mainPerson]}>●</Text></View>)}<Text style={styles.artLabel}>BRAiNET  •  CONNECTED COMMUNITY</Text></View>;
}

export default function NetworkScreen() {
  const { userId, firstName } = useLocalSearchParams<{ userId?: string; firstName?: string }>();
  const [remote, setRemote] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const name = firstName?.trim() || 'Test';

  useEffect(() => {
    let active = true;
    const query = userId ? `?userId=${encodeURIComponent(userId)}&userType=student&limit=10` : '?limit=10';
    fetch(`${API_URL}/social/feed${query}`).then(async response => {
      const payload = await response.json();
      if (!response.ok) throw new Error('feed');
      if (active && Array.isArray(payload)) setRemote(payload.map(fromApi));
    }).catch(() => undefined).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [userId]);

  const posts = useMemo(() => remote.length ? remote : demoPosts, [remote]);
  const withUser = { userId: userId || '', firstName: firstName || '' };

  return <View style={styles.screen}><StatusBar style="dark" /><SafeAreaView edges={['top']} style={styles.safe}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}><Text style={styles.title}>Réseau</Text><Pressable onPress={()=>router.push({pathname:'/search',params:withUser})}><Text style={styles.search}>⌕</Text></Pressable></View>
      <Pressable style={styles.composer} onPress={()=>router.push({pathname:'/create-post',params:withUser})}><View style={styles.composerTop}><View style={styles.avatar}><Text style={styles.avatarText}>TB</Text></View><Text style={styles.prompt}>Quoi de neuf, {name} ?</Text></View><View style={styles.composerActions}><Text style={[styles.composeAction,{color:'#11a66c'}]}>▣  Photo</Text><Text style={styles.separator}>│</Text><Text style={[styles.composeAction,{color:'#8d38ec'}]}>▢  Vidéo</Text><Text style={styles.separator}>│</Text><Text style={[styles.composeAction,{color:'#f16e19'}]}>▦  Événement</Text></View></Pressable>
      {loading && <ActivityIndicator color={NAVY} style={styles.loader}/>}
      {posts.map((post,index)=>{const isLiked=liked.includes(post.id);const isSaved=saved.includes(post.id);return <View style={styles.post} key={post.id}>
        <View style={styles.postHeader}><View style={[styles.logo,{backgroundColor:post.accent}]}><Text style={styles.logoText}>{post.initials}</Text></View><View style={styles.author}><Text style={styles.authorName}>{post.authorName} <Text style={styles.verified}>●</Text></Text><Text style={styles.meta}>{post.handle}  ·  {post.age}  ·  ◉  Public</Text></View><Text style={styles.more}>•••</Text></View>
        <Text style={styles.copy}>{post.content}</Text>
        {post.mediaUrl ? <Image source={{uri:post.mediaUrl}} style={styles.media} contentFit="cover" transition={180}/> : index===0 ? <NetworkArtwork/> : null}
        <View style={styles.stats}><Text style={styles.reactions}>● ♥ <Text style={styles.statNumber}>{post.likes+(isLiked?1:0)}</Text></Text><Text style={styles.statText}>{post.comments} commentaires{post.shares ? `     ${post.shares} partages` : ''}</Text></View>
        <View style={styles.actions}><Pressable onPress={()=>setLiked(current=>isLiked?current.filter(id=>id!==post.id):[...current,post.id])}><Text style={[styles.action,isLiked&&styles.activeAction]}>♡  {isLiked?'Aimé':'J’aime'}</Text></Pressable><Text style={styles.action}>▢  Commenter</Text><Text style={styles.action}>♢  Partager</Text><Pressable onPress={()=>setSaved(current=>isSaved?current.filter(id=>id!==post.id):[...current,post.id])}><Text style={[styles.action,isSaved&&styles.activeAction]}>{isSaved?'▣':'▯'}</Text></Pressable></View>
      </View>})}
    </ScrollView>
    <Pressable style={styles.fab} onPress={()=>router.push({pathname:'/create-post',params:withUser})}><Text style={styles.fabText}>✎</Text></Pressable>
    <View style={styles.bottomNav}>{[
      {icon:'⌂',label:'Accueil',go:()=>router.replace({pathname:'/feed',params:withUser})},{icon:'♟',label:'Réseau'},{icon:'+',label:'',go:()=>router.push({pathname:'/create-community',params:{userId:userId||''}})},{icon:'▢',label:'Messages',badge:'2'},{icon:'TB',label:'Moi',go:()=>router.push({pathname:'/profile',params:withUser})},
    ].map((item,index)=><Pressable key={`${item.label}-${index}`} style={styles.navItem} onPress={item.go}><View style={index===2?styles.navPlus:index===4?styles.profile:undefined}><Text style={[styles.navIcon,index===1&&styles.navActive,index===2&&styles.plusText,index===4&&styles.profileText]}>{item.icon}</Text>{item.badge&&<View style={styles.badge}><Text style={styles.badgeText}>{item.badge}</Text></View>}</View>{Boolean(item.label)&&<Text style={[styles.navLabel,index===1&&styles.navActive]}>{item.label}</Text>}</Pressable>)}</View>
  </SafeAreaView></View>;
}

const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#f7f9fc'},safe:{flex:1},content:{width:'100%',maxWidth:620,alignSelf:'center',paddingHorizontal:25,paddingTop:24,paddingBottom:95},header:{height:55,flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'},title:{color:INK,fontSize:28,fontWeight:'900'},search:{color:'#334b69',fontSize:38,lineHeight:40},
  composer:{backgroundColor:'#fff',borderWidth:1,borderColor:LINE,borderRadius:15,marginBottom:20,shadowColor:'#63748a',shadowOpacity:.05,shadowRadius:8,elevation:1},composerTop:{height:70,flexDirection:'row',alignItems:'center',paddingHorizontal:15,borderBottomWidth:1,borderBottomColor:LINE},avatar:{width:47,height:47,borderRadius:24,backgroundColor:NAVY,alignItems:'center',justifyContent:'center'},avatarText:{color:'#fff',fontSize:16,fontWeight:'900'},prompt:{color:'#697b94',fontSize:15.5,marginLeft:15},composerActions:{height:55,flexDirection:'row',alignItems:'center',justifyContent:'space-around',paddingHorizontal:10},composeAction:{fontSize:12.5,fontWeight:'700'},separator:{color:'#e7ebf0'},loader:{marginBottom:15},
  post:{backgroundColor:'#fff',borderWidth:1,borderColor:LINE,borderRadius:15,marginBottom:17,overflow:'hidden',shadowColor:'#63748a',shadowOpacity:.05,shadowRadius:8,elevation:1},postHeader:{flexDirection:'row',alignItems:'center',padding:14},logo:{width:51,height:51,borderRadius:13,alignItems:'center',justifyContent:'center'},logoText:{color:'#fff',fontSize:20,fontWeight:'900'},author:{flex:1,marginLeft:13},authorName:{color:INK,fontSize:16.5,fontWeight:'900'},verified:{color:'#1975d2',fontSize:10},meta:{color:MUTED,fontSize:11.5,marginTop:5},more:{color:'#536a87',fontSize:16,fontWeight:'900'},copy:{color:'#152440',fontSize:14.5,lineHeight:22,paddingHorizontal:15,paddingBottom:13,fontWeight:'500'},media:{height:225,marginHorizontal:15,borderRadius:12,marginBottom:2},
  artwork:{height:225,marginHorizontal:15,borderRadius:12,backgroundColor:'#001149',overflow:'hidden'},glow:{position:'absolute',width:240,height:240,borderRadius:120,backgroundColor:'#003eb7',left:'28%',top:'7%',opacity:.72},node:{position:'absolute',width:42,height:42,borderRadius:21,backgroundColor:'#0649a8',borderWidth:2,borderColor:'#0dd8ff',alignItems:'center',justifyContent:'center'},mainNode:{width:74,height:74,borderRadius:37,marginLeft:-17,marginTop:-17,backgroundColor:'#0870dc'},nodePerson:{color:'#d9f5ff',fontSize:20},mainPerson:{fontSize:35,color:'#fff'},artLabel:{position:'absolute',bottom:9,right:12,color:'#5dd8ff',fontSize:8,fontWeight:'800'},
  stats:{height:47,marginHorizontal:15,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:LINE},reactions:{color:'#197fe0',fontSize:14},statNumber:{color:'#536782',fontSize:12},statText:{color:'#60738d',fontSize:11.5},actions:{height:52,flexDirection:'row',alignItems:'center',justifyContent:'space-around'},action:{color:'#435873',fontSize:11.5,fontWeight:'600'},activeAction:{color:'#176bc4',fontWeight:'900'},
  fab:{position:'absolute',right:32,bottom:92,width:68,height:68,borderRadius:34,backgroundColor:'#0649a8',alignItems:'center',justifyContent:'center',shadowColor:'#123',shadowOpacity:.25,shadowRadius:10,elevation:5},fabText:{color:'#fff',fontSize:32},bottomNav:{height:79,backgroundColor:'#fff',borderTopWidth:1,borderTopColor:LINE,flexDirection:'row',alignItems:'center',paddingBottom:4},navItem:{flex:1,alignItems:'center'},navIcon:{color:'#667a93',fontSize:25,lineHeight:31},navLabel:{color:'#536783',fontSize:10.5},navActive:{color:NAVY,fontWeight:'900'},navPlus:{width:52,height:52,borderRadius:17,backgroundColor:'#1457d5',alignItems:'center',justifyContent:'center'},plusText:{color:'#fff',fontSize:35,lineHeight:41},profile:{width:37,height:37,borderRadius:19,backgroundColor:NAVY,alignItems:'center',justifyContent:'center'},profileText:{color:'#fff',fontSize:12,fontWeight:'900'},badge:{position:'absolute',right:-8,top:-5,width:19,height:19,borderRadius:10,backgroundColor:'#ef334e',alignItems:'center',justifyContent:'center'},badgeText:{color:'#fff',fontSize:10,fontWeight:'800'},
});
