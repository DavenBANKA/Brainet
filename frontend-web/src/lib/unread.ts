import { useEffect } from 'react'
import { fetchNotifications, myId, unreadMessages } from './brainet'
import { useApi } from './useApi'

const live = () => !window.location.pathname.startsWith('/screen') && Boolean(localStorage.getItem('brainet_token')) && Boolean(myId())

/** Compteurs non lus (messages, notifications), rafraîchis toutes les 45 s. */
export function useUnread() {
  const on = live()
  const msgs = useApi(on ? 'unread:messages' : null, unreadMessages, 30_000)
  const notifs = useApi(on ? 'aside:notifs' : null, fetchNotifications, 30_000)
  const refreshMsgs = msgs.refresh
  const refreshNotifs = notifs.refresh
  useEffect(() => {
    if (!on) return
    const t = window.setInterval(() => { refreshMsgs(); refreshNotifs() }, 45_000)
    return () => window.clearInterval(t)
  }, [on, refreshMsgs, refreshNotifs])
  return {
    messages: Number(msgs.data?.unread ?? msgs.data?.count ?? 0),
    notifications: (notifs.data || []).filter((n) => !(n.is_read ?? n.read)).length,
  }
}
