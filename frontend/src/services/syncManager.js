import { offlineStorage } from './offlineStorage';

class SyncManager {
  constructor() {
    this.isOnline = navigator.onLine;
    this.listeners = new Set();
    this.isSyncing = false;

    // Listen to network status changes
    window.addEventListener('online', () => this.handleNetworkChange(true));
    window.addEventListener('offline', () => this.handleNetworkChange(false));
  }

  /**
   * Registers a callback listener for network status changes.
   */
  subscribe(listener) {
    this.listeners.add(listener);
    // Return unsubscribe function
    return () => this.listeners.delete(listener);
  }

  /**
   * Triggers callbacks when network status changes.
   */
  handleNetworkChange(status) {
    this.isOnline = status;
    this.listeners.forEach((listener) => listener(status));
    
    if (status) {
      console.log('Network is online. Triggering synchronization...');
      this.syncOfflineQueue();
    } else {
      console.log('Network is offline. Switched to cache mode.');
    }
  }

  /**
   * Processes the queue of pending offline actions.
   * Sends them sequentially to the API backend.
   * @param {Object} axiosInstance - The authenticated Axios client instance.
   */
  async syncOfflineQueue(axiosInstance) {
    if (this.isSyncing) return;
    if (!this.isOnline) return;

    const queue = await offlineStorage.getSyncQueue();
    if (queue.length === 0) return;

    this.isSyncing = true;
    console.log(`Starting sync for ${queue.length} queued actions...`);

    // Use default window axios if none provided
    const client = axiosInstance || window.axios;
    if (!client) {
      console.error('No Axios instance provided or available globally for sync.');
      this.isSyncing = false;
      return;
    }

    for (const action of queue) {
      const payload = JSON.parse(action.payload);
      let success = false;

      try {
        switch (action.action_type) {
          case 'like':
            await client.post(`/posts/${payload.postId}/like`);
            success = true;
            break;
          case 'unlike':
            await client.delete(`/posts/${payload.postId}/like`);
            success = true;
            break;
          case 'comment':
            await client.post(`/posts/${payload.postId}/comments`, { content: payload.content });
            success = true;
            break;
          case 'create_post':
            await client.post('/posts', { content: payload.content, mediaUrl: payload.mediaUrl });
            success = true;
            break;
          default:
            console.warn('Unknown sync action type:', action.action_type);
            success = true; // Delete corrupted/unknown actions to prevent blocking
        }
      } catch (err) {
        console.error(`Error syncing action ${action.id} (${action.action_type}):`, err);
        // If it's a server logic error (400, 422, etc.), remove from queue to avoid blockages
        if (err.response && err.response.status < 500) {
          success = true;
        } else {
          // Network error or 5xx, halt queue processing and increment attempt
          await offlineStorage.incrementSyncAttempt(action.id);
          break; // Stop and retry later
        }
      }

      if (success) {
        await offlineStorage.removeFromSyncQueue(action.id);
        console.log(`Action ${action.id} (${action.action_type}) synced successfully.`);
      }
    }

    this.isSyncing = false;
  }

  /**
   * Performs an incremental sync of posts (fetching only deltas since the last sync).
   * @param {Object} axiosInstance - Axios instance.
   */
  async syncDeltas(axiosInstance) {
    if (!this.isOnline) return;

    const client = axiosInstance || window.axios;
    if (!client) return;

    try {
      const posts = await offlineStorage.getPosts();
      // Find the most recently synchronized post timestamp
      let since = '';
      if (posts.length > 0) {
        const timestamps = posts.map(p => new Date(p.synced_at).getTime());
        since = new Date(Math.max(...timestamps)).toISOString();
      }

      // Fetch only items modified since last sync
      const { data } = await client.get(`/posts?since=${encodeURIComponent(since)}`);
      
      if (data && data.length > 0) {
        console.log(`Delta sync: ${data.length} new/updated posts downloaded.`);
        await offlineStorage.savePosts(data);
      }
      
      localStorage.setItem('brainet_last_sync_date', new Date().toISOString());
    } catch (err) {
      console.error('Error during delta sync:', err);
    }
  }

  /**
   * Helper to format the last sync date in a friendly format.
   */
  getLastSyncText() {
    const val = localStorage.getItem('brainet_last_sync_date');
    if (!val) return 'Jamais synchronisé';
    const date = new Date(val);
    return `Synchro : ${date.toLocaleDateString()} à ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
}

export const syncManager = new SyncManager();
