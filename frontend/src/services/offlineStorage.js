/**
 * Brainet Offline Storage Manager
 * Handles local caching of posts, user profiles, and actions queue using IndexedDB.
 * Supports fallback and configuration of storage limits (100, 500, 1000 posts).
 */

const DB_NAME = 'BrainetOfflineDB';
const DB_VERSION = 1;

class OfflineStorage {
  constructor() {
    this.db = null;
    this.cacheLimitKey = 'brainet_offline_posts_limit';
    this.defaultLimit = 100;
  }

  /**
   * Initializes the IndexedDB database.
   */
  async init() {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (e) => {
        const db = e.target.result;

        // Store for posts (keyed by ID, index on created_at for fast retrieval)
        if (!db.objectStoreNames.contains('posts')) {
          const postStore = db.createObjectStore('posts', { keyPath: 'id' });
          postStore.createIndex('created_at', 'created_at', { unique: false });
        }

        // Store for profiles (keyed by ID)
        if (!db.objectStoreNames.contains('profiles')) {
          db.createObjectStore('profiles', { keyPath: 'id' });
        }

        // Store for actions queue (auto-increment key)
        if (!db.objectStoreNames.contains('sync_queue')) {
          db.createObjectStore('sync_queue', { keyPath: 'id', autoIncrement: true });
        }
      };

      request.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(this.db);
      };

      request.onerror = (e) => {
        console.error('IndexedDB open error:', e.target.error);
        reject(e.target.error);
      };
    });
  }

  /**
   * Gets the current posts cache limit set by the user.
   */
  getCacheLimit() {
    const val = localStorage.getItem(this.cacheLimitKey);
    return val ? parseInt(val, 10) : this.defaultLimit;
  }

  /**
   * Sets the posts cache limit.
   */
  setCacheLimit(limit) {
    if ([100, 500, 1000].includes(limit)) {
      localStorage.setItem(this.cacheLimitKey, limit.toString());
      this.purgeOldPosts();
    }
  }

  /**
   * Saves list of posts fetched from the API into local storage.
   */
  async savePosts(posts) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['posts'], 'readwrite');
      const store = transaction.objectStore('posts');

      posts.forEach((post) => {
        // Enforce basic schema properties
        const record = {
          id: post.id || post._id,
          author_id: post.authorId || post.author_id || (post.author && post.author.uid) || '',
          author_name: post.authorName || post.author_name || (post.author && post.author.firstName) || 'Utilisateur',
          author_avatar: post.authorAvatar || post.author_avatar || (post.author && post.author.avatarUrl) || '',
          content: post.content || '',
          media_url: post.mediaUrl || post.media_url || '',
          media_type: post.mediaType || post.media_type || 'none',
          likes_count: post.likesCount ?? post.likes_count ?? 0,
          comments_count: post.commentsCount ?? post.comments_count ?? 0,
          is_liked: post.isLiked ?? post.is_liked ?? false,
          created_at: post.createdAt || post.created_at || new Date().toISOString(),
          synced_at: new Date().toISOString()
        };
        store.put(record);
      });

      transaction.oncomplete = () => {
        this.purgeOldPosts();
        resolve(true);
      };

      transaction.onerror = (e) => {
        reject(e.target.error);
      };
    });
  }

  /**
   * Retrieves all cached posts ordered by created_at DESC.
   */
  async getPosts() {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['posts'], 'readonly');
      const store = transaction.objectStore('posts');
      const index = store.index('created_at');
      const request = index.openCursor(null, 'prev'); // Descending order
      const results = [];

      request.onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          results.push(cursor.value);
          cursor.continue();
        } else {
          resolve(results);
        }
      };

      request.onerror = (e) => {
        reject(e.target.error);
      };
    });
  }

  /**
   * Updates a single post's parameters locally (Optimistic UI updates).
   */
  async updatePostLocal(postId, updates) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['posts'], 'readwrite');
      const store = transaction.objectStore('posts');
      const request = store.get(postId);

      request.onsuccess = () => {
        const post = request.result;
        if (post) {
          const updatedPost = { ...post, ...updates, synced_at: new Date().toISOString() };
          store.put(updatedPost);
        }
      };

      transaction.oncomplete = () => resolve(true);
      transaction.onerror = (e) => reject(e.target.error);
    });
  }

  /**
   * Purges old posts exceeding the configured cache limit.
   */
  async purgeOldPosts() {
    await this.init();
    const limit = this.getCacheLimit();

    const posts = await this.getPosts();
    if (posts.length <= limit) return;

    const postsToDelete = posts.slice(limit);
    const transaction = this.db.transaction(['posts'], 'readwrite');
    const store = transaction.objectStore('posts');

    postsToDelete.forEach((post) => {
      store.delete(post.id);
    });

    transaction.oncomplete = () => {
      console.log(`Purged ${postsToDelete.length} old posts (limit: ${limit})`);
    };
  }

  /**
   * Adds an action (like, comment, create) to the sync queue.
   */
  async addToSyncQueue(actionType, payload) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['sync_queue'], 'readwrite');
      const store = transaction.objectStore('sync_queue');
      const record = {
        action_type: actionType,
        payload: JSON.stringify(payload),
        created_at: new Date().toISOString(),
        attempts: 0
      };

      const request = store.add(record);
      request.onsuccess = () => resolve(request.result);
      request.onerror = (e) => reject(e.target.error);
    });
  }

  /**
   * Retrieves all items from the sync queue.
   */
  async getSyncQueue() {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['sync_queue'], 'readonly');
      const store = transaction.objectStore('sync_queue');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = (e) => reject(e.target.error);
    });
  }

  /**
   * Removes a successfully processed item from the sync queue.
   */
  async removeFromSyncQueue(id) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['sync_queue'], 'readwrite');
      const store = transaction.objectStore('sync_queue');
      const request = store.delete(id);

      request.onsuccess = () => resolve(true);
      request.onerror = (e) => reject(e.target.error);
    });
  }

  /**
   * Increments the retry attempts count for an item in the sync queue.
   */
  async incrementSyncAttempt(id) {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['sync_queue'], 'readwrite');
      const store = transaction.objectStore('sync_queue');
      const request = store.get(id);

      request.onsuccess = () => {
        const item = request.result;
        if (item) {
          item.attempts += 1;
          store.put(item);
        }
      };

      transaction.oncomplete = () => resolve(true);
      transaction.onerror = (e) => reject(e.target.error);
    });
  }
}

export const offlineStorage = new OfflineStorage();
