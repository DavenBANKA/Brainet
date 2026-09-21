import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);

export const favoritesService = {
    async getFavorites(userId, userType) {
        try {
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
