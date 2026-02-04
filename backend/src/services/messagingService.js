import { supabase } from '../config/supabase.js';

export const messagingService = {
    // Récupérer toutes les conversations d'un utilisateur
    async getConversations(userId) {
        try {
            // 1. Trouver tous les IDs de conversation auxquels l'utilisateur participe
            const { data: participations, error: pError } = await supabase
                .from('conversation_participants')
                .select('conversation_id')
                .eq('user_id', userId);

            if (pError) throw pError;
            if (!participations || participations.length === 0) return [];

            const conversationIds = participations.map(p => p.conversation_id);

            // 2. Récupérer les détails de ces conversations et les autres participants
            const { data: conversations, error: cError } = await supabase
                .from('conversations')
                .select(`
          *,
          conversation_participants (
            user_id,
            user_type
          )
        `)
                .in('id', conversationIds)
                .order('last_message_at', { ascending: false });

            if (cError) throw cError;

            // 3. Enrichir avec le dernier message et les profils des autres participants
            const enrichedConversations = await Promise.all(conversations.map(async (conv) => {
                // Trouver l'autre participant
                const otherParticipant = conv.conversation_participants.find(p => p.user_id !== userId);

                // Récupérer le profil de l'autre participant
                let otherProfile = { name: 'Utilisateur Inconnu' };
                if (otherParticipant) {
                    const table = otherParticipant.user_type === 'organization' ? 'organizations' : 'students';
                    const { data: profile } = await supabase
                        .from(table)
                        .select('id, name, first_name, last_name, avatar_url')
                        .eq('id', otherParticipant.user_id)
                        .single();

                    if (profile) {
                        const fullName = profile.first_name ? `${profile.first_name} ${profile.last_name || ''}`.trim() : profile.name;
                        otherProfile = { ...profile, name: fullName };
                    }
                }

                // Récupérer le dernier message
                const { data: lastMessage } = await supabase
                    .from('direct_messages')
                    .select('*')
                    .eq('conversation_id', conv.id)
                    .order('created_at', { ascending: false })
                    .limit(1)
                    .single();

                return {
                    ...conv,
                    otherParticipant: otherProfile,
                    lastMessage: lastMessage || null
                };
            }));

            return enrichedConversations;
        } catch (error) {
            console.error('Error fetching conversations:', error);
            throw error;
        }
    },

    // Récupérer les messages d'une conversation
    async getMessages(conversationId) {
        const { data, error } = await supabase
            .from('direct_messages')
            .select('*')
            .eq('conversation_id', conversationId)
            .order('created_at', { ascending: true });

        if (error) throw error;
        return data;
    },

    // Envoyer un message
    async sendMessage(conversationId, senderId, senderType, content, mediaType = 'text') {
        // 1. Insérer le message
        const { data: message, error: mError } = await supabase
            .from('direct_messages')
            .insert({
                conversation_id: conversationId,
                sender_id: senderId,
                sender_type: senderType,
                content,
                media_type: mediaType
            })
            .select()
            .single();

        if (mError) throw mError;

        // 2. Mettre à jour last_message_at de la conversation
        await supabase
            .from('conversations')
            .update({ last_message_at: new Date().toISOString() })
            .eq('id', conversationId);

        // 3. Créer une notification pour le destinataire
        try {
            const { data: participants } = await supabase
                .from('conversation_participants')
                .select('user_id, user_type')
                .eq('conversation_id', conversationId);

            const recipient = participants?.find(p => String(p.user_id) !== String(senderId));

            if (recipient && recipient.user_type === 'student') {
                // On récupère le nom de l'expéditeur
                const table = senderType === 'organization' ? 'organizations' : 'students';
                const { data: sender } = await supabase
                    .from(table)
                    .select('name, first_name, last_name')
                    .eq('id', senderId)
                    .single();

                const senderName = sender.name || (sender.first_name ? `${sender.first_name} ${sender.last_name || ''}`.trim() : 'Un membre');

                await supabase.from('student_notifications').insert({
                    student_id: recipient.user_id,
                    type: 'direct_message',
                    title: 'Nouveau message privé',
                    message: `${senderName} vous a envoyé un message : "${content.substring(0, 40)}${content.length > 40 ? '...' : ''}"`,
                    actor_id: senderId,
                    resource_id: conversationId,
                    resource_type: 'conversation',
                    read: false
                });
            }
        } catch (err) {
            console.warn('Notification error on direct message:', err);
        }

        return message;
    },

    // Créer ou récupérer une conversation avec un autre utilisateur
    async getOrCreateConversation(userId1, type1, userId2, type2) {
        try {
            // 1. Chercher si une conversation existe déjà entre ces deux participants
            // On cherche une conversation qui a exactement ces deux participants
            const { data: existing, error } = await supabase.rpc('get_conversation_between_users', {
                user1: userId1,
                user2: userId2
            });

            if (existing && existing.length > 0) {
                return existing[0].conversation_id;
            }

            // Si pas de RPC, on le fait manuellement (moins performant mais sûr)
            // On récupère les convs de user1
            const { data: convs1 } = await supabase
                .from('conversation_participants')
                .select('conversation_id')
                .eq('user_id', userId1);

            const { data: convs2 } = await supabase
                .from('conversation_participants')
                .select('conversation_id')
                .eq('user_id', userId2);

            if (convs1 && convs2) {
                const ids1 = convs1.map(c => c.conversation_id);
                const ids2 = convs2.map(c => c.conversation_id);
                const common = ids1.filter(id => ids2.includes(id));

                if (common.length > 0) {
                    // Vérifier qu'elles n'ont QUE 2 participants
                    for (const cid of common) {
                        const { count } = await supabase
                            .from('conversation_participants')
                            .select('id', { count: 'exact', head: true })
                            .eq('conversation_id', cid);

                        if (count === 2) return cid;
                    }
                }
            }

            // 2. Créer une nouvelle conversation
            const { data: newConv, error: cError } = await supabase
                .from('conversations')
                .insert({})
                .select()
                .single();

            if (cError) throw cError;

            // 3. Ajouter les participants
            await supabase.from('conversation_participants').insert([
                { conversation_id: newConv.id, user_id: userId1, user_type: type1 },
                { conversation_id: newConv.id, user_id: userId2, user_type: type2 }
            ]);

            return newConv.id;
        } catch (error) {
            console.error('Error getOrCreateConversation:', error);
            throw error;
        }
    }
};
