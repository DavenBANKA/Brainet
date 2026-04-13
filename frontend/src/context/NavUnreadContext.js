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
  privateGroups: 0,
  alerts: 0
};

const NavUnreadContext = createContext({
  buckets: defaultBuckets,
  refresh: async () => {}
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
    <NavUnreadContext.Provider value={{ buckets, refresh }}>
      {children}
    </NavUnreadContext.Provider>
  );
}

export function useNavUnread() {
  return useContext(NavUnreadContext);
}
