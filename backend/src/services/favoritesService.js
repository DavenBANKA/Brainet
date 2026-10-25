import { supabase } from '../config/supabase.js';
import { assertPostAccess } from '../modules/social/privacy.js';
import { socialService } from './socialService.js';

export const favoritesService = {
    async getFavorites(userId, userType, filter = 'all') {
        try {
            const { data, error } = await supabase
                .from('user_favorites')
                .select('*')
                .eq('user_id', userId)
                .eq('user_type', userType)
                .eq('item_type', 'post')
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Fetch details for each item based on item_type
            const favoritesWithDetails = await Promise.all(data.map(async (fav) => {
                let details = null;
                if (fav.item_type === 'post') {
                    try { await assertPostAccess(userId, fav.item_id); }
                    catch (accessError) { if ([403,404].includes(accessError.status)) return { ...fav, details: null }; throw accessError; }
                    const { data: post } = await supabase
                        .from('social_posts')
                        .select('*')
                        .eq('id', fav.item_id)
                        .is('deleted_at', null)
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
                    details = post ? (await socialService._enrichPosts([post], userId, userType))[0] : null;
                }

                return {
                    ...fav,
                    details
                };
            }));

            return favoritesWithDetails.filter(f => f.details !== null && (filter !== 'videos' || ['video', 'reel'].includes(f.details.media_type)));
        } catch (error) {
            console.error('Error in getFavorites:', error);
            throw error;
        }
    },

    async toggleFavorite(userId, userType, itemId, itemType) {
        if (itemType !== 'post') {
            const error = new Error('Seules les publications peuvent être enregistrées.');
            error.status = 400;
            throw error;
        }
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
