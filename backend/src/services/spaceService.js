import { AccessToken } from 'livekit-server-sdk';
import { supabase } from '../config/supabase.js';
import { socialService } from './socialService.js';
import dotenv from 'dotenv';

dotenv.config();

export const spaceService = {
    /**
     * Génère un token d'accès pour un participant à un Space LiveKit.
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
     * Crée un nouveau Space (Post de type 'space').
     */
    async createSpace(authorId, authorType, { title, description, coverImage, scheduledAt = null, isPrivate = false }) {
        const roomName = `space-${authorId}-${Date.now()}`;
        
        const extra = {
            roomName,
            title,
            description,
            coverImage,
            status: scheduledAt ? 'scheduled' : 'live',
            scheduledAt,
            isPrivate,
            startedAt: scheduledAt ? null : new Date().toISOString(),
            listenersCount: 0,
            speakersCount: 1 // Le créateur
        };

        const post = await socialService.createPost(
            authorId,
            authorType,
            description || title,
            'space',
            coverImage,
            null, // groupId
            null, // location
            null, // filename
            extra
        );

        // Ajouter l'hôte comme participant
        await this.addParticipant(post.id, authorId, authorType, 'host');

        return {
            post,
            roomName,
            token: scheduledAt ? null : await this.generateToken(roomName, authorId, true)
        };
    },

    /**
     * Ajoute un participant à un Space.
     */
    async addParticipant(spaceId, userId, userType, role = 'listener') {
        const { data, error } = await supabase
            .from('space_participants')
            .upsert({
                space_id: spaceId,
                user_id: userId,
                user_type: userType,
                role,
                joined_at: new Date().toISOString(),
                is_requesting_speech: false
            })
            .select()
            .single();

        if (error) throw error;
        
        // Mettre à jour les compteurs dans le post
        await this._updateSpaceStats(spaceId);
        
        return data;
    },

    /**
     * Retire un participant d'un Space.
     */
    async removeParticipant(spaceId, userId) {
        const { error } = await supabase
            .from('space_participants')
            .delete()
            .match({ space_id: spaceId, user_id: userId });

        if (error) throw error;
        
        await this._updateSpaceStats(spaceId);
    },

    /**
     * Met à jour le rôle d'un participant.
     */
    async updateParticipantRole(spaceId, userId, role) {
        const { data, error } = await supabase
            .from('space_participants')
            .update({ role, is_requesting_speech: false })
            .match({ space_id: spaceId, user_id: userId })
            .select()
            .single();

        if (error) throw error;
        await this._updateSpaceStats(spaceId);
        return data;
    },

    /**
     * Demande la parole (Listener -> Speaker request).
     */
    async toggleSpeechRequest(spaceId, userId, isRequesting) {
        const { data, error } = await supabase
            .from('space_participants')
            .update({ is_requesting_speech: isRequesting })
            .match({ space_id: spaceId, user_id: userId })
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Termine un Space et génère les données IA.
     */
    async endSpace(spaceId) {
        const { data: post } = await supabase.from('social_posts').select('extra').eq('id', spaceId).single();
        if (!post) return;

        const extra = typeof post.extra === 'string' ? JSON.parse(post.extra) : post.extra;
        extra.status = 'ended';
        extra.endedAt = new Date().toISOString();
        
        // Mock IA Brainet
        extra.aiSummary = {
            transcription: "Ceci est une transcription générée par l'IA Brainet...",
            summary: "Le Space a abordé les thèmes de l'innovation et de la collaboration au sein de Brainet.",
            keyPoints: ["Point 1: Innovation", "Point 2: Communauté", "Point 3: Futur"],
            topics: ["Tech", "Brainet", "Social"],
            topSpeakers: ["Hôte", "Speaker 1"]
        };
        
        extra.replayUrl = `https://brainet-replays.s3.amazonaws.com/replays/${spaceId}.mp3`;

        const { data, error } = await supabase
            .from('social_posts')
            .update({ extra })
            .eq('id', spaceId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Récupère les Spaces actifs (live ou programmés).
     */
    async getActiveSpaces(limit = 20, offset = 0) {
        const { data, error } = await supabase
            .from('social_posts')
            .select(`
                *,
                author:author_id (*)
            `)
            .eq('media_type', 'space')
            .is('deleted_at', null)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) throw error;

        // Filtrer les terminés si nécessaire ou les marquer
        return data.filter(p => {
            const extra = typeof p.extra === 'string' ? JSON.parse(p.extra) : p.extra;
            return extra?.status !== 'ended';
        });
    },

    /**
     * Interne: Met à jour les compteurs dans le JSON 'extra' du post.
     */
    async _updateSpaceStats(spaceId) {
        const { data: participants } = await supabase
            .from('space_participants')
            .select('role')
            .eq('space_id', spaceId);

        const listenersCount = (participants || []).filter(p => p.role === 'listener').length;
        const speakersCount = (participants || []).filter(p => p.role !== 'listener').length;

        const { data: post } = await supabase.from('social_posts').select('extra').eq('id', spaceId).single();
        if (!post) return;

        const extra = typeof post.extra === 'string' ? JSON.parse(post.extra) : post.extra;
        extra.listenersCount = listenersCount;
        extra.speakersCount = speakersCount;

        await supabase.from('social_posts').update({ extra }).eq('id', spaceId);
    }
};
