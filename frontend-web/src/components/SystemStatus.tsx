import { Component, type ErrorInfo, type ReactNode, useEffect, useState } from 'react'
import { CircleAlert, WifiOff } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { clearSession } from '../lib/api'

export class AppErrorBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return{failed:true}}
  componentDidCatch(error:Error,info:ErrorInfo){console.error('[Brainet UI]',error,info.componentStack)}
  render(){return this.state.failed?<main className="fatal-state"><CircleAlert/><h1>Brainet a rencontré un problème</h1><p>Rechargez la page pour reprendre votre navigation.</p><button onClick={()=>location.reload()}>Recharger</button></main>:this.props.children}
}

export function SystemStatus(){const [online,setOnline]=useState(navigator.onLine);const [expired,setExpired]=useState(false);const location=useLocation();useEffect(()=>{const on=()=>setOnline(true),off=()=>setOnline(false),session=()=>{clearSession();setExpired(true)};addEventListener('online',on);addEventListener('offline',off);addEventListener('brainet:session-expired',session);return()=>{removeEventListener('online',on);removeEventListener('offline',off);removeEventListener('brainet:session-expired',session)}},[]);const onAuthPage=/^\/(login|register|forgot-password|reset-password|verify-email|auth)/.test(location.pathname);useEffect(()=>{if(onAuthPage)setExpired(false)},[onAuthPage]);return <>{!online&&<div className="network-banner" role="status"><WifiOff/> Vous êtes hors connexion. Les actions seront disponibles au retour du réseau.</div>}{expired&&!onAuthPage&&<div className="session-overlay" role="alertdialog"><div><CircleAlert/><h2>Votre session a expiré</h2><p>Reconnectez-vous pour continuer. La page consultée sera conservée.</p><Link to={`/login?returnTo=${encodeURIComponent(location.pathname+location.search)}`}>Se reconnecter</Link></div></div>}</>}
