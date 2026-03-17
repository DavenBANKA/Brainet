import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

dotenv.config();

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);

export const favoritesService = {
    async getFavorites(userId, userType) {
        try {
            if (isPostgresConfigured() && pgPool) {
                try {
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

                        return { ...fav, details };
                    }));

                    return favoritesWithDetails.filter(f => f.details !== null);
                } catch (pgError) {
                    console.warn('PG getFavorites failed:', pgError.message);
                }
            }

            const { data, error } = await supabase
                .from('user_favorites')
                .select('*')
                .eq('user_id', userId)
                .eq('user_type', userType)
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Fetch details for each item based on item_type
            const favoritesWithDetails = await Promise.all(data.map(async (fav) => {
                let details = null;
                if (fav.item_type === 'course') {
                    const { data: course } = await supabase
                        .from('courses')
                        .select('*, course_metadata(*)')
                        .eq('id', fav.item_id)
                        .single();
                    details = course;
                } else if (fav.item_type === 'module') {
                    const { data: module } = await supabase
                        .from('daily_modules')
                        .select('*, courses(title)')
                        .eq('id', fav.item_id)
                        .single();
                    details = module;
                } else if (fav.item_type === 'post') {
                    const { data: post } = await supabase
                        .from('social_posts')
                        .select('*')
                        .eq('id', fav.item_id)
                        .single();

                    if (post) {
                        // Get author info
                        if (post.author_type === 'student') {
                            const { data: author } = await supabase
                                .from('students')
                                .select('first_name, last_name, avatar_url')
                                .eq('id', post.author_id)
                                .single();
                            post.author = author;
                        } else {
                            const { data: author } = await supabase
                                .from('organizations')
                                .select('name, logo_url')
                                .eq('id', post.author_id)
                                .single();
                            post.author = author;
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
            if (isPostgresConfigured() && pgPool) {
                try {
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
                } catch (pgError) {
                    console.warn('PG toggleFavorite failed:', pgError.message);
                }
            }

            // Check if exists
            const { data: existing, error: checkError } = await supabase
                .from('user_favorites')
                .select('id')
                .eq('user_id', userId)
                .eq('user_type', userType)
                .eq('item_id', itemId)
                .eq('item_type', itemType)
                .maybeSingle();

            if (checkError) throw checkError;

            if (existing) {
                // Remove
                const { error: deleteError } = await supabase
                    .from('user_favorites')
                    .delete()
                    .eq('id', existing.id);
                if (deleteError) throw deleteError;
                return { status: 'removed' };
            } else {
                // Add
                const { error: insertError } = await supabase
                    .from('user_favorites')
                    .insert({
                        user_id: userId,
                        user_type: userType,
                        item_id: itemId,
                        item_type: itemType
                    });
                if (insertError) throw insertError;
                return { status: 'added' };
            }
        } catch (error) {
            console.error('Error in toggleFavorite:', error);
            throw error;
        }
    }
};
