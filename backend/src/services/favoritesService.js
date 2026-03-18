import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const favoritesService = {
    async getFavorites(userId, userType) {
        try {
            if (!isPostgresConfigured() || !pgPool) {
                throw new Error('PostgreSQL not configured');
            }

            const { rows: favorites } = await pgPool.query(
                `SELECT * FROM user_favorites WHERE user_id = $1 AND user_type = $2 ORDER BY created_at DESC`,
                [userId, userType]
            );

            const favoritesWithDetails = await Promise.all(favorites.map(async (fav) => {
                let details = null;
                if (fav.item_type === 'course') {
                    const { rows } = await pgPool.query(
                        `SELECT c.*, row_to_json(cm.*) AS course_metadata
                         FROM courses c
                         LEFT JOIN course_metadata cm ON cm.course_id = c.id
                         WHERE c.id = $1
                         LIMIT 1`,
                        [fav.item_id]
                    );
                    details = rows[0] || null;
                } else if (fav.item_type === 'module') {
                    const { rows } = await pgPool.query(
                        `SELECT dm.*, json_build_object('title', c.title) AS courses
                         FROM daily_modules dm
                         LEFT JOIN courses c ON c.id = dm.course_id
                         WHERE dm.id = $1
                         LIMIT 1`,
                        [fav.item_id]
                    );
                    details = rows[0] || null;
                } else if (fav.item_type === 'post') {
                    const { rows } = await pgPool.query(
                        `SELECT * FROM social_posts WHERE id = $1 LIMIT 1`,
                        [fav.item_id]
                    );
                    const post = rows[0] || null;

                    if (post) {
                        if (post.author_type === 'student') {
                            const { rows: authorRows } = await pgPool.query(
                                `SELECT first_name, last_name, avatar_url FROM students WHERE id = $1 LIMIT 1`,
                                [post.author_id]
                            );
                            post.author = authorRows[0] || null;
                        } else {
                            const { rows: authorRows } = await pgPool.query(
                                `SELECT name, logo_url FROM organizations WHERE id = $1 LIMIT 1`,
                                [post.author_id]
                            );
                            post.author = authorRows[0] || null;
                        }
                    }
                    details = post;
                }

                return {
                    ...fav,
                    details
                };
            }));

            return favoritesWithDetails.filter(f => f.details !== null);
        } catch (error) {
            console.error('Error in getFavorites:', error);
            return [];
        }
    },

    async toggleFavorite(userId, userType, itemId, itemType) {
        try {
            if (!isPostgresConfigured() || !pgPool) {
                throw new Error('PostgreSQL not configured');
            }

            const { rows: existingRows } = await pgPool.query(
                `SELECT id
                 FROM user_favorites
                 WHERE user_id = $1 AND user_type = $2 AND item_id = $3 AND item_type = $4
                 LIMIT 1`,
                [userId, userType, itemId, itemType]
            );

            if (existingRows[0]) {
                await pgPool.query(`DELETE FROM user_favorites WHERE id = $1`, [existingRows[0].id]);
                return { status: 'removed' };
            }

            await pgPool.query(
                `INSERT INTO user_favorites (user_id, user_type, item_id, item_type)
                 VALUES ($1, $2, $3, $4)`,
                [userId, userType, itemId, itemType]
            );
            return { status: 'added' };
        } catch (error) {
            console.error('Error in toggleFavorite:', error);
            throw error;
        }
    }
};
