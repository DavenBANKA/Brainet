import { AccessToken } from 'livekit-server-sdk';
import { supabase } from '../config/supabase.js';
import { socialService } from './socialService.js';
import dotenv from 'dotenv';

dotenv.config();

export const liveService = {
    /**
     * Génère un token d'accès pour un participant à une salle LiveKit.
     */
    async generateToken(roomName, participantName, isPublisher = false) {
        const apiKey = process.env.LIVEKIT_API_KEY;
        const apiSecret = process.env.LIVEKIT_API_SECRET;

        if (!apiKey || !apiSecret) {
            throw new Error('Configuration LiveKit manquante (API Key ou Secret)');
        }

        const at = new AccessToken(apiKey, apiSecret, {
            identity: participantName,
        });

        at.addGrant({
            roomJoin: true,
            room: roomName,
            canPublish: isPublisher,
            canSubscribe: true,
        });

        return at.toJwt();
    },

    /**
     * Démarre un nouveau live en créant un post de type 'live'.
     */
    async startLive(authorId, authorType, title, groupId = null) {
        const roomName = `live-${authorId}-${Date.now()}`;
        
        // Créer un post spécial pour le live
        const post = await socialService.createPost(
            authorId,
            authorType,
            title || 'Live en cours',
            'live',
            null, // mediaUrl (pas encore de replay)
            groupId,
            null, // location
            null, // filename
            {
                roomName,
                isLive: true,
                startedAt: new Date().toISOString()
            }
        );

        return {
            post,
            roomName,
            token: await this.generateToken(roomName, authorId, true)
        };
    },

    /**
     * Termine un live en mettant à jour le post.
     */
    async endLive(postId) {
        const { data: post, error: fetchError } = await supabase
            .from('social_posts')
            .select('extra')
            .eq('id', postId)
            .single();

        if (fetchError || !post) throw new Error('Live introuvable');

        let extra = {};
        try {
            extra = typeof post.extra === 'string' ? JSON.parse(post.extra) : (post.extra || {});
        } catch (e) {
            extra = {};
        }

        extra.isLive = false;
        extra.endedAt = new Date().toISOString();

        const { data, error } = await supabase
            .from('social_posts')
            .update({ extra: JSON.stringify(extra) })
            .eq('id', postId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Récupère la liste des lives en cours.
     */
    async getActiveLives(limit = 10, offset = 0) {
        const { data: posts, error } = await supabase
            .from('social_posts')
            .select('*')
            .eq('media_type', 'live')
            .is('deleted_at', null)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) throw error;

        // Filtrer pour ne garder que ceux qui sont encore "isLive: true" dans extra
        const activeLives = (posts || []).filter(p => {
            try {
                const extra = typeof p.extra === 'string' ? JSON.parse(p.extra) : p.extra;
                return extra?.isLive === true;
            } catch (e) {
                return false;
            }
        });

        return socialService._enrichPosts(activeLives, null, 'student');
    }
};
