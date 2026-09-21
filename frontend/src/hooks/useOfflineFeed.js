import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { offlineStorage } from '../services/offlineStorage';
import { syncManager } from '../services/syncManager';

/**
 * Custom React Hook to manage Offline First Feed
 * Automatically loads cached data, synchronizes background changes,
 * handles optimistic UI updates, and tracks network connection.
 */
export function useOfflineFeed() {
  const [posts, setPosts] = useState([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [loading, setLoading] = useState(true);
  const [lastSyncText, setLastSyncText] = useState(syncManager.getLastSyncText());

  // Load from local database and trigger sync
  const fetchFeed = useCallback(async () => {
    try {
      // 1. Fetch from local cache instantly
      const cachedPosts = await offlineStorage.getPosts();
      setPosts(cachedPosts);
      setLastSyncText(syncManager.getLastSyncText());
      setLoading(false);

      // 2. If online, trigger background sync
      if (navigator.onLine) {
        // Sync any offline actions first
        await syncManager.syncOfflineQueue(axios);
        // Download deltas (new/updated posts)
        await syncManager.syncDeltas(axios);
        
        // Reload updated data from local DB
        const updatedPosts = await offlineStorage.getPosts();
        setPosts(updatedPosts);
        setLastSyncText(syncManager.getLastSyncText());
      }
    } catch (err) {
      console.error('Error loading offline-first feed:', err);
      setLoading(false);
    }
  }, []);

  // Monitor network status
  useEffect(() => {
    const unsubscribe = syncManager.subscribe((onlineStatus) => {
      setIsOnline(onlineStatus);
      if (onlineStatus) {
        // Automatically sync when returning online
        fetchFeed();
      }
    });

    // Initial load
    fetchFeed();

    // Periodic sync interval (e.g. every 60s if online)
    const interval = setInterval(() => {
      if (navigator.onLine) {
        syncManager.syncDeltas(axios).then(async () => {
          const updatedPosts = await offlineStorage.getPosts();
          setPosts(updatedPosts);
          setLastSyncText(syncManager.getLastSyncText());
        });
      }
    }, 60000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [fetchFeed]);

  /**
   * Handles liking/unliking a post with Optimistic UI updates
   */
  const likePost = useCallback(async (postId, currentIsLiked, likesCount) => {
    // Determine target states
    const newIsLiked = !currentIsLiked;
    const newLikesCount = newIsLiked ? likesCount + 1 : Math.max(0, likesCount - 1);

    // 1. Optimistic UI update in React State
    setPosts((prevPosts) =>
      prevPosts.map((post) =>
        post.id === postId
          ? { ...post, is_liked: newIsLiked, likes_count: newLikesCount }
          : post
      )
    );

    // 2. Update local storage database
    await offlineStorage.updatePostLocal(postId, {
      is_liked: newIsLiked,
      likes_count: newLikesCount
    });

    // 3. Perform network call or queue offline action
    if (navigator.onLine) {
      try {
        if (newIsLiked) {
          await axios.post(`/posts/${postId}/like`);
        } else {
          await axios.delete(`/posts/${postId}/like`);
        }
      } catch (err) {
        console.error('Network like failed, adding to offline queue as fallback:', err);
        await offlineStorage.addToSyncQueue(newIsLiked ? 'like' : 'unlike', { postId });
      }
    } else {
      // Offline: Add to local sync queue
      await offlineStorage.addToSyncQueue(newIsLiked ? 'like' : 'unlike', { postId });
      console.log('Post like action queued locally (Offline mode).');
    }
  }, []);

  /**
   * Handles creating a new post offline-first
   */
  const createPost = useCallback(async (content, mediaUrl = '') => {
    const tempId = `temp_${Date.now()}`;
    const userJson = localStorage.getItem('user');
    const user = userJson ? JSON.parse(userJson) : null;
    
    const newPost = {
      id: tempId,
      author_id: user?.uid || 'me',
      author_name: user?.firstName || 'Moi',
      author_avatar: user?.avatarUrl || '',
      content,
      media_url: mediaUrl,
      media_type: mediaUrl ? (mediaUrl.endsWith('.mp4') ? 'video' : 'image') : 'none',
      likes_count: 0,
      comments_count: 0,
      is_liked: false,
      created_at: new Date().toISOString(),
      synced_at: new Date().toISOString()
    };

    // 1. Optimistic UI update (add to top of feed)
    setPosts((prevPosts) => [newPost, ...prevPosts]);

    // 2. Save locally
    await offlineStorage.savePosts([newPost]);

    // 3. Network post or queue
    if (navigator.onLine) {
      try {
        const { data } = await axios.post('/posts', { content, mediaUrl });
        // Replace temporary local post with server validated post
        await offlineStorage.updatePostLocal(tempId, { id: data.id || data._id });
        fetchFeed(); // Refresh feeds
      } catch (err) {
        console.error('Network post creation failed, queuing offline:', err);
        await offlineStorage.addToSyncQueue('create_post', { content, mediaUrl });
      }
    } else {
      // Offline queue
      await offlineStorage.addToSyncQueue('create_post', { content, mediaUrl });
      console.log('Post creation action queued locally (Offline mode).');
    }
  }, [fetchFeed]);

  return {
    posts,
    isOnline,
    loading,
    lastSyncText,
    likePost,
    createPost,
    refreshFeed: fetchFeed
  };
}
