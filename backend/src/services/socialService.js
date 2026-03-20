import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const ensurePostgres = () => {
  if (!isPostgresConfigured() || !pgPool) {
    throw new Error('PostgreSQL non configure');
  }
};

const parseMaybeJson = (value, fallback) => {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
};

const toInt = (value) => Number.parseInt(value || 0, 10) || 0;

export const socialService = {
  async getGlobalFeed(limit = 20, offset = 0, viewerId = null, viewerType = 'student', groupId = null, profileUserId = null) {
    ensurePostgres();

    const params = [];
    const where = [];

    if (groupId) {
      params.push(groupId);
      where.push(`p.group_id = $${params.length}`);
    }

    if (profileUserId) {
      params.push(profileUserId);
      where.push(`p.author_id::text = $${params.length}::text`);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    params.push(limit);
    const limitParam = `$${params.length}`;
    params.push(offset);
    const offsetParam = `$${params.length}`;

    const { rows } = await pgPool.query(
      `SELECT p.*
       FROM social_posts p
       ${whereSql}
       ORDER BY p.is_pinned DESC, p.created_at DESC
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      params
    );

    return this._enrichPosts(rows, viewerId, viewerType);
  },

  async getMatches(userId, limit = 3) {
    ensurePostgres();

    try {
      const { rows } = await pgPool.query(`SELECT * FROM get_smart_matches($1, $2)`, [userId, limit]);
      return rows || [];
    } catch {
      const { rows } = await pgPool.query(
        `SELECT s.id,
                COALESCE(NULLIF(TRIM(CONCAT(s.first_name, ' ', s.last_name)), ''), s.email, 'Etudiant') AS name,
                s.avatar_url,
                s.headline
         FROM students s
         WHERE s.id::text <> $1::text
         ORDER BY s.created_at DESC
         LIMIT $2`,
        [userId, limit]
      );
      return rows;
    }
  },

  async getTrendingFeed(limit = 10, offset = 0, viewerId = null, viewerType = 'student') {
    ensurePostgres();

    let posts;
    try {
      const { rows } = await pgPool.query(`SELECT * FROM get_trending_posts($1, $2)`, [limit, offset]);
      posts = rows || [];
    } catch {
      const { rows } = await pgPool.query(
        `SELECT p.*
         FROM social_posts p
         ORDER BY (COALESCE(p.likes_count, 0) + COALESCE(p.comments_count, 0) + COALESCE(p.views_count, 0)) DESC,
                  p.created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );
      posts = rows;
    }

    return this._enrichPosts(posts, viewerId, viewerType);
  },

  async _enrichPosts(posts, viewerId, viewerType) {
    ensurePostgres();

    if (!posts || posts.length === 0) return [];

    const authorKeys = [...new Set(posts.map(p => `${p.author_type}:${p.author_id}`))];
    const profiles = {};

    for (const key of authorKeys) {
      const [type, id] = key.split(':');
      profiles[key] = await this._fetchAuthorProfile(id, type);
    }

    let likedIds = new Set();
    let favoriteIds = new Set();

    if (viewerId) {
      const { rows: likes } = await pgPool.query(
        `SELECT post_id FROM social_likes WHERE user_id = $1 AND user_type = $2`,
        [viewerId, viewerType || 'student']
      );
      likedIds = new Set((likes || []).map(l => String(l.post_id)));

      const { rows: favorites } = await pgPool.query(
        `SELECT item_id FROM user_favorites
         WHERE user_id = $1 AND user_type = $2 AND item_type = 'post'`,
        [viewerId, viewerType || 'student']
      );
      favoriteIds = new Set((favorites || []).map(f => String(f.item_id)));
    }

    const enriched = [];
    for (const post of posts) {
      let originalPost = null;
      if (post.original_post_id) {
        const { rows: origRows } = await pgPool.query(
          `SELECT * FROM social_posts WHERE id = $1 LIMIT 1`,
          [post.original_post_id]
        );
        const orig = origRows[0] || null;
        if (orig) {
          originalPost = {
            ...orig,
            author: await this._fetchAuthorProfile(orig.author_id, orig.author_type)
          };
        }
      }

      let group = null;
      if (post.group_id) {
        const { rows: groupRows } = await pgPool.query(
          `SELECT id, name, type, organization_id, created_by FROM organization_groups WHERE id = $1 LIMIT 1`,
          [post.group_id]
        );
        group = groupRows[0] || null;
      }

      enriched.push({
        ...post,
        likes_count: toInt(post.likes_count),
        comments_count: toInt(post.comments_count),
        views_count: toInt(post.views_count),
        reposts_count: toInt(post.reposts_count),
        metadata: parseMaybeJson(post.metadata, {}),
        author: profiles[`${post.author_type}:${post.author_id}`] || { name: 'Utilisateur Brainet', id: post.author_id },
        original_post: originalPost,
        group,
        is_liked: likedIds.has(String(post.id)),
        is_favorited: favoriteIds.has(String(post.id))
      });
    }

    return enriched;
  },

  async _fetchAuthorProfile(id, type) {
    ensurePostgres();

    try {
      if (type === 'organization') {
        const { rows } = await pgPool.query(
          `SELECT id, name, avatar_url, bio, headline, location
           FROM organizations
           WHERE id = $1
           LIMIT 1`,
          [id]
        );
        const org = rows[0];
        if (!org) return { id, name: 'Utilisateur Brainet' };
        return { ...org, author_type: 'organization' };
      }

      const { rows } = await pgPool.query(
        `SELECT id, first_name, last_name, avatar_url, bio, headline, location, email
         FROM students
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      const student = rows[0];
      if (!student) return { id, name: 'Utilisateur Brainet' };

      const fullName = `${student.first_name || ''} ${student.last_name || ''}`.trim() || student.email || 'Etudiant';
      return {
        ...student,
        name: fullName,
        author_type: 'student'
      };
    } catch {
      return { id, name: 'Utilisateur Brainet' };
    }
  },

  async _checkBanStatus(authorId, authorType, action = 'publier') {
    ensurePostgres();

    const table = authorType === 'organization' ? 'organizations' : 'students';
    const { rows } = await pgPool.query(`SELECT status FROM ${table} WHERE id = $1 LIMIT 1`, [authorId]);
    const status = rows[0]?.status;

    if (status === 'banned') {
      throw new Error(`Compte suspendu: impossible de ${action}.`);
    }
  },

  async createPost(authorId, authorType, content, mediaType = 'text', mediaUrl = null, groupId = null) {
    ensurePostgres();
    await this._checkBanStatus(authorId, authorType, 'publier');

    if (groupId) {
      const { rows } = await pgPool.query(
        `SELECT id, type, organization_id FROM organization_groups WHERE id = $1 LIMIT 1`,
        [groupId]
      );
      const group = rows[0] || null;
      if (!group) throw new Error('Communaute introuvable');

      if (group.type === 'private' && authorType === 'student') {
        const { rows: meRows } = await pgPool.query(
          `SELECT organization_id FROM students WHERE id = $1 LIMIT 1`,
          [authorId]
        );
        if (String(meRows[0]?.organization_id || '') !== String(group.organization_id || '')) {
          throw new Error('Publication non autorisee dans cette communaute');
        }
      }
    }

    const { rows } = await pgPool.query(
      `INSERT INTO social_posts (author_id, author_type, content, media_type, media_url, group_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [authorId, authorType, content, mediaType, mediaUrl, groupId]
    );

    return rows[0];
  },

  async repost(authorId, authorType, originalPostId, content = '') {
    ensurePostgres();
    await this._checkBanStatus(authorId, authorType, 'reposter');

    const { rows: originalRows } = await pgPool.query(
      `SELECT * FROM social_posts WHERE id = $1 LIMIT 1`,
      [originalPostId]
    );
    const original = originalRows[0];
    if (!original) throw new Error('Publication originale introuvable');

    const { rows } = await pgPool.query(
      `INSERT INTO social_posts (author_id, author_type, content, media_type, media_url, original_post_id, group_id)
       VALUES ($1, $2, $3, 'repost', NULL, $4, $5)
       RETURNING *`,
      [authorId, authorType, content || '', originalPostId, original.group_id || null]
    );

    try {
      await this._createNotification(
        original.author_id,
        'repost',
        'Nouveau repost',
        'Votre publication a ete repartagee.',
        authorId,
        rows[0]?.id,
        'social_post'
      );
    } catch (e) {
      console.warn('Repost notification error:', e.message);
    }

    return rows[0];
  },

  async toggleLike(postId, userId, userType) {
    ensurePostgres();

    const { rows: existingRows } = await pgPool.query(
      `SELECT id FROM social_likes WHERE post_id = $1 AND user_id = $2 AND user_type = $3 LIMIT 1`,
      [postId, userId, userType]
    );

    if (existingRows[0]) {
      await pgPool.query(`DELETE FROM social_likes WHERE id = $1`, [existingRows[0].id]);
      return { liked: false };
    }

    await pgPool.query(
      `INSERT INTO social_likes (post_id, user_id, user_type) VALUES ($1, $2, $3)`,
      [postId, userId, userType]
    );

    return { liked: true };
  },

  async addComment(postId, authorId, authorType, content) {
    ensurePostgres();

    await this._checkBanStatus(authorId, authorType, 'commenter');

    const { rows } = await pgPool.query(
      `INSERT INTO social_comments (post_id, author_id, author_type, content)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [postId, authorId, authorType, content]
    );

    const comment = rows[0];

    try {
      const { rows: postRows } = await pgPool.query(`SELECT author_id FROM social_posts WHERE id = $1 LIMIT 1`, [postId]);
      const recipientId = postRows[0]?.author_id;
      if (recipientId && String(recipientId) !== String(authorId)) {
        await this._createNotification(
          recipientId,
          'comment',
          'Nouveau commentaire',
          'Quelqu\'un a commente votre publication.',
          authorId,
          postId,
          'social_post'
        );
      }
    } catch (e) {
      console.warn('Comment notification error:', e.message);
    }

    return comment;
  },

  async getComments(postId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT * FROM social_comments WHERE post_id = $1 ORDER BY created_at ASC`,
      [postId]
    );

    return Promise.all(rows.map(async (c) => ({
      ...c,
      author: await this._fetchAuthorProfile(c.author_id, c.author_type)
    })));
  },

  async incrementView(postId, viewerId) {
    ensurePostgres();

    // Prefer unique viewer tracking when available; gracefully fallback if the table does not exist.
    if (viewerId) {
      try {
        await pgPool.query(
          `INSERT INTO social_post_views (post_id, viewer_id)
           VALUES ($1, $2)
           ON CONFLICT (post_id, viewer_id) DO NOTHING`,
          [postId, viewerId]
        );

        await pgPool.query(
          `UPDATE social_posts
           SET views_count = COALESCE(views_count, 0) + 1
           WHERE id = $1`,
          [postId]
        );

        return { viewed: true };
      } catch (error) {
        // Undefined table / relation errors in PostgreSQL.
        if (error?.code !== '42P01') {
          throw error;
        }
      }
    }

    await pgPool.query(`UPDATE social_posts SET views_count = COALESCE(views_count, 0) + 1 WHERE id = $1`, [postId]);
    return { viewed: true };
  },

  async toggleFollow(followerId, followerType, followingId, followingType) {
    ensurePostgres();

    if (String(followerId) === String(followingId)) {
      throw new Error('Impossible de se suivre soi-meme');
    }

    const { rows: existing } = await pgPool.query(
      `SELECT id
       FROM social_follows
       WHERE follower_id = $1 AND follower_type = $2 AND following_id = $3 AND following_type = $4
       LIMIT 1`,
      [followerId, followerType, followingId, followingType]
    );

    if (existing[0]) {
      await pgPool.query(`DELETE FROM social_follows WHERE id = $1`, [existing[0].id]);
      return { following: false };
    }

    await pgPool.query(
      `INSERT INTO social_follows (follower_id, follower_type, following_id, following_type)
       VALUES ($1, $2, $3, $4)`,
      [followerId, followerType, followingId, followingType]
    );

    return { following: true };
  },

  async deletePost(postId, userId, userType) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT id, author_id, author_type, group_id FROM social_posts WHERE id = $1 LIMIT 1`,
      [postId]
    );

    const post = rows[0] || null;
    if (!post) throw new Error('Publication introuvable');

    const isOwner = String(post.author_id) === String(userId) && String(post.author_type) === String(userType);

    let canManageGroup = false;
    if (!isOwner && post.group_id) {
      const { rows: groupRows } = await pgPool.query(
        `SELECT created_by, organization_id FROM organization_groups WHERE id = $1 LIMIT 1`,
        [post.group_id]
      );
      const group = groupRows[0] || null;
      if (group) {
        canManageGroup = String(group.created_by || '') === String(userId) || String(group.organization_id || '') === String(userId);
      }
    }

    if (!isOwner && !canManageGroup) {
      throw new Error('Suppression non autorisee');
    }

    await pgPool.query(`DELETE FROM social_posts WHERE id = $1`, [postId]);
    return { success: true };
  },

  async togglePin(postId, userId) {
    ensurePostgres();

    const { rows: postRows } = await pgPool.query(
      `SELECT group_id, is_pinned FROM social_posts WHERE id = $1 LIMIT 1`,
      [postId]
    );

    const post = postRows[0] || null;
    if (!post || !post.group_id) {
      throw new Error('Publication de groupe introuvable');
    }

    const { rows: groupRows } = await pgPool.query(
      `SELECT created_by FROM organization_groups WHERE id = $1 LIMIT 1`,
      [post.group_id]
    );

    if (String(groupRows[0]?.created_by || '') !== String(userId)) {
      throw new Error('Action non autorisee');
    }

    const newValue = !post.is_pinned;
    const { rows } = await pgPool.query(
      `UPDATE social_posts SET is_pinned = $1 WHERE id = $2 RETURNING id, is_pinned`,
      [newValue, postId]
    );

    return rows[0] || { id: postId, is_pinned: newValue };
  },

  async _createNotification(recipientId, type, title, message, actorId = null, resourceId = null, resourceType = null) {
    ensurePostgres();

    await pgPool.query(
      `INSERT INTO student_notifications (student_id, type, title, message, actor_id, resource_id, resource_type, read)
       VALUES ($1, $2, $3, $4, $5, $6, $7, false)`,
      [recipientId, type, title, message, actorId, resourceId, resourceType]
    );

    return true;
  },

  async getProfileStats(userId) {
    ensurePostgres();

    const [{ rows: postsRows }, { rows: followersRows }, { rows: followingRows }] = await Promise.all([
      pgPool.query(`SELECT COUNT(*)::int AS count FROM social_posts WHERE author_id::text = $1::text`, [userId]),
      pgPool.query(`SELECT COUNT(*)::int AS count FROM social_follows WHERE following_id::text = $1::text`, [userId]),
      pgPool.query(`SELECT COUNT(*)::int AS count FROM social_follows WHERE follower_id::text = $1::text`, [userId])
    ]);

    return {
      postsCount: postsRows[0]?.count || 0,
      followersCount: followersRows[0]?.count || 0,
      followingCount: followingRows[0]?.count || 0
    };
  },

  async getFollowing(userId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT following_id, following_type
       FROM social_follows
       WHERE follower_id::text = $1::text
       ORDER BY created_at DESC`,
      [userId]
    );

    return Promise.all(rows.map(async (f) => ({
      ...f,
      profile: await this._fetchAuthorProfile(f.following_id, f.following_type)
    })));
  },

  async getFollowers(userId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT follower_id, follower_type
       FROM social_follows
       WHERE following_id::text = $1::text
       ORDER BY created_at DESC`,
      [userId]
    );

    return Promise.all(rows.map(async (f) => ({
      ...f,
      profile: await this._fetchAuthorProfile(f.follower_id, f.follower_type)
    })));
  },

  async updateProfile(userId, userType, updateData) {
    ensurePostgres();

    const table = userType === 'organization' ? 'organizations' : 'students';
    const entries = Object.entries(updateData || {});

    if (entries.length === 0) {
      return this._fetchAuthorProfile(userId, userType);
    }

    const sets = [];
    const values = [];
    for (const [key, value] of entries) {
      values.push(value);
      sets.push(`${key} = $${values.length}`);
    }

    values.push(userId);

    const { rows } = await pgPool.query(
      `UPDATE ${table}
       SET ${sets.join(', ')}
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );

    return rows[0] || null;
  },

  async getSocialAnalytics(userId, period = 'week') {
    ensurePostgres();

    let intervalSql = `INTERVAL '7 days'`;
    if (period === 'day') intervalSql = `INTERVAL '1 day'`;
    if (period === 'month') intervalSql = `INTERVAL '30 days'`;

    const [{ rows: followsRows }, { rows: postsRows }, { rows: engagementRows }] = await Promise.all([
      pgPool.query(
        `SELECT COUNT(*)::int AS count
         FROM social_follows
         WHERE following_id::text = $1::text
           AND created_at >= NOW() - ${intervalSql}`,
        [userId]
      ),
      pgPool.query(
        `SELECT COUNT(*)::int AS count
         FROM social_posts
         WHERE author_id::text = $1::text
           AND created_at >= NOW() - ${intervalSql}`,
        [userId]
      ),
      pgPool.query(
        `SELECT COALESCE(SUM(COALESCE(likes_count, 0) + COALESCE(comments_count, 0) + COALESCE(views_count, 0)), 0)::int AS score
         FROM social_posts
         WHERE author_id::text = $1::text
           AND created_at >= NOW() - ${intervalSql}`,
        [userId]
      )
    ]);

    return {
      period,
      newFollowers: followsRows[0]?.count || 0,
      postsPublished: postsRows[0]?.count || 0,
      engagementScore: engagementRows[0]?.score || 0
    };
  }
};
