import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback
} from 'react';
import axios from 'axios';
import { computeNotificationBuckets } from '../utils/notificationBuckets';

const defaultBuckets = {
  messages: 0,
  communities: 0,
  alerts: 0
};

const NavUnreadContext = createContext({
  buckets: defaultBuckets,
  refresh: async () => {},
  clearSection: () => {}
});

export function NavUnreadProvider({ userId, children }) {
  const [buckets, setBuckets] = useState(defaultBuckets);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const { data } = await axios.get(`/students/${userId}/notifications`);
      setBuckets(computeNotificationBuckets(data || []));
    } catch (e) {
      console.error('NavUnread refresh:', e);
    }
  }, [userId]);

  /**
   * Efface immédiatement le badge d'une section dans l'UI,
   * puis marque les notifications correspondantes comme lues en arrière-plan.
   * section: 'messages' | 'communities' | 'alerts' | 'all'
   */
  const clearSection = useCallback((section) => {
    if (!userId) return;

    // Mise à jour optimiste immédiate
    setBuckets((prev) => {
      if (section === 'all') return defaultBuckets;
      return { ...prev, [section]: 0 };
    });

    // Marquer comme lus en arrière-plan (fire & forget)
    axios
      .put(`/students/${userId}/notifications/read-all`)
      .catch((e) => console.warn('NavUnread clearSection:', e.message));
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) refresh();
    }, 10000);
    return () => clearInterval(interval);
  }, [refresh]);

  return (
    <NavUnreadContext.Provider value={{ buckets, refresh, clearSection }}>
      {children}
    </NavUnreadContext.Provider>
  );
}

export function useNavUnread() {
  return useContext(NavUnreadContext);
}
