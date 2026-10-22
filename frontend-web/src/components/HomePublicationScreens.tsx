import { BadgeCheck, Bookmark, Check, ChevronLeft, ChevronRight, CircleAlert, Copy, Heart, Maximize2, MessageCircle, MoreHorizontal, Pause, Play, Repeat2, Send, Share2, Smile, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const media = 'https://picsum.photos/seed/brainet-ghana-coast/1200/900'
const momentMedia = 'https://picsum.photos/seed/brainet-moment-evening/900/1400'
const names = ['Ama', 'Ali', 'Léa', 'Koffi', 'Maya', 'Eli']

function MiniAvatar({ name='AM' }:{name?:string}) { return <span className="figma-avatar">{name.slice(0,2).toUpperCase()}</span> }

function Author(){return <div className="figma-author"><MiniAvatar/><div><strong>Ama Mensah <BadgeCheck/></strong><span>@amam · il y a 24 min</span></div><button aria-label="Plus d’options"><MoreHorizontal/></button></div>}

function Actions({onComments,onShare,onMenu}:{onComments?:()=>void;onShare?:()=>void;onMenu?:()=>void}){
  const [liked,setLiked]=useState(false); const [saved,setSaved]=useState(false)
  return <div className="figma-actions"><div><button className={liked?'active':''} onClick={()=>setLiked(!liked)} aria-label="J’aime"><Heart/></button><button onClick={onComments} aria-label="Commentaires"><MessageCircle/></button><button aria-label="Republier"><Repeat2/></button><button onClick={onShare} aria-label="Partager"><Send/></button></div><button className={saved?'active':''} onClick={()=>setSaved(!saved)} aria-label="Enregistrer"><Bookmark/></button>{onMenu&&<button className="figma-menu-trigger" onClick={onMenu} aria-label="Menu"><MoreHorizontal/></button>}</div>
}

function FeedPost({combined=false,video=false,onComments,onShare,onMenu}:{combined?:boolean;video?:boolean;onComments?:()=>void;onShare?:()=>void;onMenu?:()=>void}){
  return <article className="figma-post"><Author/><p>Quelques images de cette matinée au bord de l’océan. La lumière change tout, même les lieux que l’on croit connaître.</p>{combined?<div className="figma-combined"><small>COMBINÉ · 3 PARTIES</small><h2>Ce qui nous inspire aujourd’hui</h2><p>Post <ChevronRight/> Mémo <ChevronRight/> Post</p></div>:<div className="figma-post-media"><img src={media} alt="Village côtier au Ghana"/>{video&&<button className="figma-play"><Play/></button>}</div>}<Actions onComments={onComments} onShare={onShare} onMenu={onMenu}/><p className="figma-counts">Aimé par Léa et 127 autres personnes</p><time>Aujourd’hui, 18:42</time></article>
}

function Comments({replies=false,onClose}:{replies?:boolean;onClose:()=>void}){
  const [draft,setDraft]=useState(''); const [sent,setSent]=useState<string[]>([])
  return <div className="figma-scrim"><section className="figma-bottom-sheet" aria-label={replies?'Réponses':'Commentaires'}><span className="figma-handle"/><header><h2>{replies?'Réponses':'Commentaires'}</h2><div><button aria-label="Agrandir"><Maximize2/></button><button onClick={onClose} aria-label="Fermer"><X/></button></div></header><div className="figma-comments"><Comment name="Léa Martin" text="Cette lumière est magnifique. Merci pour ce partage !"/><Comment name="Koffi Amah" text="On reconnaît vraiment l’atmosphère du littoral."/>{replies&&<div className="figma-replies"><Comment name="Ama Mensah" text="Merci à vous deux 🤍"/><Comment name="Maya" text="J’aimerais beaucoup découvrir cet endroit."/></div>}{sent.map((text,i)=><Comment key={i} name="Camille Laurent" text={text}/>)}</div><div className="figma-comment-compose"><MiniAvatar name="CL"/><label><span>Commentaire</span><div><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={replies?'Répondre à Léa…':'Ajouter un commentaire…'}/><Smile/></div></label><button disabled={!draft.trim()} onClick={()=>{setSent([...sent,draft]);setDraft('')}}><Send/></button></div></section></div>
}
function Comment({name,text}:{name:string;text:string}){return <div className="figma-comment"><MiniAvatar name={name}/><p><strong>{name}</strong>{text}<small>12 min · Répondre</small></p><button><Heart/></button></div>}

function SharePanel({onClose}:{onClose:()=>void}){const [query,setQuery]=useState('');return <div className="figma-scrim"><section className="figma-bottom-sheet figma-share"><span className="figma-handle"/><header><h2>Partager</h2><button onClick={onClose}>Fermer</button></header><label className="figma-share-search">Rechercher<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher une personne…"/></label><div className="figma-recipients">{names.filter(n=>n.toLowerCase().includes(query.toLowerCase())).map(n=><button key={n}><MiniAvatar name={n}/><span>{n}</span></button>)}</div><label className="figma-message">Message facultatif<textarea placeholder="Ajouter un message…"/></label><div className="figma-share-actions"><button><Copy/>Copier le lien</button><button><Share2/>Partager via…</button></div></section></div>}

function PostMenu({owner=false,onClose,onEdit,onDelete,onReport}:{owner?:boolean;onClose:()=>void;onEdit:()=>void;onDelete:()=>void;onReport:()=>void}){return <div className="figma-scrim transparent" onClick={onClose}><div className="figma-context" onClick={e=>e.stopPropagation()}>{owner?<><button onClick={onEdit}>Modifier</button><button onClick={onDelete} className="danger">Supprimer</button></>:<><button><Bookmark/>Ajouter aux favoris</button><button>Ne plus suivre</button><button>Masquer cette publication</button><button onClick={onReport} className="danger">Signaler</button></>}</div></div>}

function Dialog({kind,onClose}:{kind:'edit'|'delete'|'report';onClose:()=>void}){const [value,setValue]=useState('Quelques images de cette matinée au bord de l’océan.');const [done,setDone]=useState(false);if(done)return <div className="figma-scrim"><section className="figma-dialog figma-dialog-status"><Check/><h2>{kind==='delete'?'Publication supprimée':kind==='report'?'Signalement envoyé':'Publication modifiée'}</h2><button onClick={onClose}>Fermer</button></section></div>;return <div className="figma-scrim"><section className="figma-dialog">{kind==='edit'?<><header><button onClick={onClose}>Annuler</button><h2>Modifier la publication</h2><button className="primary" onClick={()=>setDone(true)}>Enregistrer</button></header><div className="figma-edit"><img src={media} alt="Média conservé"/><label>Légende<textarea value={value} onChange={e=>setValue(e.target.value)}/></label></div></>:kind==='delete'?<div className="figma-confirm"><CircleAlert/><h2>Supprimer cette publication ?</h2><p>Cette action est définitive. Les réactions et commentaires associés seront également supprimés.</p><button className="danger-button" onClick={()=>setDone(true)}>Supprimer</button><button onClick={onClose}>Annuler</button></div>:<div className="figma-report"><h2>Pourquoi signalez-vous cette publication ?</h2>{['Contenu inapproprié','Harcèlement ou intimidation','Fausses informations','Spam','Autre motif'].map(x=><label key={x}><input name="reason" type="radio"/>{x}</label>)}<button className="primary" onClick={()=>setDone(true)}>Continuer</button><button onClick={onClose}>Annuler</button></div>}</section></div>}

function LogoMenu(){return <div className="figma-logo-menu"><button><Bookmark/>Favoris</button><button><BadgeCheck/>S’abonner au badge</button></div>}

function FeedIntro(){return <><div className="figma-moments"><button><span>+</span><small>Vous</small></button>{names.map(name=><button key={name}><MiniAvatar name={name}/><small>{name}</small></button>)}</div><div className="figma-feed-tabs"><button className="active">Pour vous</button><button>Abonnements</button><button>Combinés</button></div></>}

function Viewer({video=false}:{video?:boolean}){const navigate=useNavigate();return <div className="figma-viewer"><header><Author/><img src="/brand/brainet-mark.png" alt="Brainet"/><div><span>1 / 4</span><button onClick={()=>navigate(-1)}><X/></button></div></header><button className="viewer-arrow left"><ChevronLeft/></button><img src={media} alt="Village côtier au Ghana"/>{video&&<button className="figma-play viewer"><Pause/></button>}<button className="viewer-arrow right"><ChevronRight/></button><div className="viewer-zoom"><button>−</button><button>+</button></div></div>}

function Moment(){const navigate=useNavigate();const [paused,setPaused]=useState(false);const [draft,setDraft]=useState('');return <div className="figma-moment"><div className="moment-preview previous"/><button className="moment-arrow"><ChevronLeft/></button><section><div className="moment-progress"><i/></div><header><MiniAvatar/><div><strong>Ama Mensah</strong><span>24 min</span></div><button><MoreHorizontal/></button><button onClick={()=>navigate(-1)}><X/></button></header><img src={momentMedia} alt="Moment de Ama" onClick={()=>setPaused(!paused)}/>{paused&&<button className="moment-pause"><Play/></button>}<div className="moment-copy"><p>Une idée simple pour terminer la journée.</p><div><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Répondre à Ama…"/><button><Heart/></button><button disabled={!draft.trim()}><Send/></button></div></div></section><button className="moment-arrow"><ChevronRight/></button><div className="moment-preview next"/></div>}

export function HomePublicationScreen({id}:{id:number}){
  const navigate=useNavigate(); const [overlay,setOverlay]=useState<'comments'|'replies'|'share'|'menu'|'edit'|'delete'|'report'|null>(null)
  if(id===16)return <Viewer video={false}/>
  if(id===25)return <Moment/>
  if(id===22)return <><FeedPost/><Dialog kind="edit" onClose={()=>navigate(-1)}/></>
  if(id===23)return <><FeedPost/><Dialog kind="delete" onClose={()=>navigate(-1)}/></>
  if(id===24)return <><FeedPost/><Dialog kind="report" onClose={()=>navigate(-1)}/></>
  const comments=id===18?'comments':id===19?'replies':null
  return <section className="figma-home-screen" data-screen={`W-${String(id).padStart(3,'0')}`}>
    {id<=15&&<FeedIntro/>}
    {id===14&&<LogoMenu/>}
    {id===15?<><FeedPost/><FeedPost video/><FeedPost combined/></>:<FeedPost combined={id===17} onComments={()=>setOverlay('comments')} onShare={()=>setOverlay('share')} onMenu={()=>setOverlay('menu')}/>} 
    {(comments||overlay==='comments'||overlay==='replies')&&<Comments replies={comments==='replies'||overlay==='replies'} onClose={()=>comments?navigate(-1):setOverlay(null)}/>} 
    {(id===20||overlay==='share')&&<SharePanel onClose={()=>id===20?navigate(-1):setOverlay(null)}/>} 
    {(id===21||overlay==='menu')&&<PostMenu owner={id===21} onClose={()=>id===21?navigate(-1):setOverlay(null)} onEdit={()=>setOverlay('edit')} onDelete={()=>setOverlay('delete')} onReport={()=>setOverlay('report')}/>} 
    {overlay==='edit'&&<Dialog kind="edit" onClose={()=>setOverlay(null)}/>} {overlay==='delete'&&<Dialog kind="delete" onClose={()=>setOverlay(null)}/>} {overlay==='report'&&<Dialog kind="report" onClose={()=>setOverlay(null)}/>} 
  </section>
}
