import { publish } from '../platform/realtime.js';
import { supabase } from '../config/supabase.js';
import { shouldNotify } from '../modules/member/policy.js';
import { notifyStudentPush } from './pushNotificationService.js';

/** Colonnes réelles de `students` (pas de colonne `name` en base). */
const STUDENT_SEL = 'id, uid, first_name, last_name, avatar_url, headline, is_premium';

/**
 * Aligné sur GET /api/students/:id — uid Firebase en premier, puis clé primaire id.
 */
async function fetchStudentRowByAnyId(rawId) {
    if (rawId == null || rawId === '') return null;
    const key = String(rawId).trim();
    if (!key) return null;

    // Chercher en une seule requête OR sur uid ET id
    try {
        const { data: rows, error } = await supabase
            .from('students')
            .select(STUDENT_SEL)
            .or(`uid.eq.${key},id.eq.${key}`)
            .limit(1);

        if (!error && rows?.[0]) return rows[0];
        if (error) console.warn('[messaging] students or query:', error.message);
    } catch (e) {
        console.warn('[messaging] students or query exception:', e.message);
    }

    // Fallback séparé uid
    const { data: byUid } = await supabase
        .from('students')
        .select(STUDENT_SEL)
        .eq('uid', key)
        .limit(1);
    if (byUid?.[0]) return byUid[0];

    // Fallback séparé id
    const { data: byPk } = await supabase
        .from('students')
        .select(STUDENT_SEL)
        .eq('id', key)
        .limit(1);
    if (byPk?.[0]) return byPk[0];

    console.warn(`[messaging] fetchStudentRowByAnyId: no student found for key="${key}"`);
    return null;
}

function displayNameFromStudentRow(profile) {
    if (!profile) return null;
    const fromParts = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim();
    const fromEmail = profile.email ? String(profile.email).split('@')[0] : '';
    return (
        (fromParts.length > 0 ? fromParts : null) ||
        (fromEmail && fromEmail.length > 0 ? fromEmail : null) ||
        null
    );
}

async function resolveStudentProfile(userId) {
    const profile = await fetchStudentRowByAnyId(userId);
    if (!profile) {
        console.warn(`[messaging] resolveStudentProfile: no profile found for userId="${userId}"`);
        return null;
    }
    const fullName = displayNameFromStudentRow(profile) || 'Membre';
    return { ...profile, name: fullName };
}

async function resolveOrganizationProfile(userId) {
    if (userId == null || userId === '') return null;
    const key = String(userId).trim();
    const { data: rows, error } = await supabase
        .from('organizations')
        .select('id, name, avatar_url')
        .eq('id', key)
        .limit(1);
    if (error) console.warn('[messaging] organizations:', error.message);
    const profile = rows?.[0];
    if (!profile) return null;
    return {
        ...profile,
        name: (profile.name && String(profile.name).trim()) || 'Organisation'
    };
}

export const messagingService = {
    async findAuthorizedMember(conversationId, callerIds) {
        const { data, error } = await supabase.from('conversation_participants')
            .select('user_id').eq('conversation_id', conversationId);
        if (error) throw error;
        return data?.find((row) => callerIds.has(String(row.user_id)))?.user_id || null;
    },

    async markConversationRead(conversationId, userId) {
        const { data, error } = await supabase.from('direct_messages').update({ read: true })
            .eq('conversation_id', conversationId).neq('sender_id', userId).eq('read', false).select('id');
        if (error) throw error;
        // Accusé « vu » (coches bleues) en direct chez les autres participants.
        if (data?.length) {
            supabase.from('conversation_participants').select('user_id').eq('conversation_id', conversationId)
                .then(({ data: p }) => publish({
                    type: 'message:read',
                    to: (p || []).map((x) => String(x.user_id)).filter((id) => id !== String(userId)),
                    data: { conversationId, by: String(userId), ids: data.map((m) => String(m.id)) },
                }), () => null);
        }
    },
    // Récupérer toutes les conversations d'un utilisateur
    async getConversations(userId) {
        try {
            console.log(`[MessagingService] Fetching conversations for: ${userId}`);

            // 1. Trouver tous les IDs de conversation auxquels l'utilisateur participe
            const { data: participations, error: pError } = await supabase
                .from('conversation_participants')
                .select('conversation_id')
                .eq('user_id', userId)
                .eq('deleted_for_me', false);

            if (pError) {
                console.error("[MessagingService] Error fetching participations:", pError);
                throw pError;
            }
            if (!participations || participations.length === 0) return [];

            const conversationIds = participations.map(p => p.conversation_id);

            // 2. Récupérer les détails de ces conversations et les autres participants
            const { data: conversations, error: cError } = await supabase
                .from('conversations')
                .select(`
                    *,
                    conversation_participants (*)
                `)
                .in('id', conversationIds)
                .order('last_message_at', { ascending: false });

            if (cError) {
                console.error("[MessagingService] Error fetching conversations:", cError);
                throw cError;
            }

            // 3. Enrichir avec le dernier message et les profils des autres participants
            const enrichedConversations = await Promise.all(conversations.map(async (conv) => {
                // Trouver l'autre participant (en ignorant le current user)
                const otherParticipant = (conv.conversation_participants || [])
                    .find(p => String(p.user_id) !== String(userId));

                // Statut de blocage pour l'utilisateur courant
                const myParticipation = (conv.conversation_participants || [])
                    .find(p => String(p.user_id) === String(userId));
                const blockedByMe = myParticipation?.blocked_by_me || false;

                // Récupérer le profil de l'autre participant
                let otherProfile = {
                    name: 'Membre',
                    id: otherParticipant?.user_id,
                    user_type: otherParticipant?.user_type || 'student'
                };

                if (otherParticipant) {
                    const isOrg = otherParticipant.user_type === 'organization';
                    let profile = isOrg
                        ? await resolveOrganizationProfile(otherParticipant.user_id)
                        : await resolveStudentProfile(otherParticipant.user_id);

                    // Fallback croisé
                    if (!profile && !isOrg) {
                        profile = await resolveOrganizationProfile(otherParticipant.user_id);
                    }
                    if (!profile && isOrg) {
                        profile = await resolveStudentProfile(otherParticipant.user_id);
                    }
                    if (!profile && !isOrg) {
                        try {
                            const { data: sp } = await supabase
                                .from('students')
                                .select(STUDENT_SEL)
                                .or(`uid.eq.${otherParticipant.user_id},id.eq.${otherParticipant.user_id},email.eq.${otherParticipant.user_id}`)
                                .limit(1);
                            if (sp?.[0]) {
                                const fullName = displayNameFromStudentRow(sp[0]) || 'Membre';
                                profile = { ...sp[0], name: fullName };
                            }
                        } catch { /* ignore */ }
                    }

                    if (profile) {
                        otherProfile = {
                            ...profile,
                            id: profile.uid ?? profile.id ?? otherParticipant.user_id,
                            uid: profile.uid ?? otherParticipant.user_id,
                            name: displayNameFromStudentRow(profile) || profile.name || 'Membre',
                            first_name: profile.first_name || '',
                            last_name: profile.last_name || '',
                            avatar_url: profile.avatar_url || null,
                            // Pseudo public (réglages) : sert aux liens de profil (/u/:pseudo).
                            username: profile.username || profile.settings?.username || null,
                            is_verified: Boolean(profile.is_premium),
                            user_type: isOrg ? 'organization' : 'student'
                        };
                    }
                }

                // Récupérer le dernier message
                let derniers = supabase
                    .from('direct_messages')
                    .select('*')
                    .eq('conversation_id', conv.id);
                // Conversation effacée de mon côté : seuls les messages postérieurs comptent.
                if (myParticipation?.cleared_at) derniers = derniers.gt('created_at', myParticipation.cleared_at);
                const { data: lastMessage } = await derniers
                    .order('created_at', { ascending: false })
                    .limit(1)
                    .maybeSingle();

                return {
                    ...conv,
                    otherParticipant: otherProfile,
                    lastMessage: lastMessage || null,
                    blockedByMe
                };
            }));

            return enrichedConversations;
        } catch (error) {
            console.error('[MessagingService] Fatal error in getConversations:', error);
            throw error;
        }
    },

    // Récupérer les messages d'une conversation
    async getMessages(conversationId, memberId = null) {
        let q = supabase
            .from('direct_messages')
            .select('*')
            .eq('conversation_id', conversationId);
        if (memberId) {
            const { data: moi } = await supabase.from('conversation_participants').select('cleared_at')
                .eq('conversation_id', conversationId).eq('user_id', String(memberId)).maybeSingle();
            // Conversation effacée : les anciens messages ne reviennent pas (comme WhatsApp).
            if (moi?.cleared_at) q = q.gt('created_at', moi.cleared_at);
        }
        const { data, error } = await q.order('created_at', { ascending: true });

        if (error) throw error;
        return data;
    },

    // Envoyer un message
    async sendMessage(conversationId, senderId, senderType, content, mediaType = 'text', mediaUrl = null, clientId = null) {
        // 1. Insérer le message (clientId : identifiant choisi par le téléphone, unique par conversation)
        const { data: message, error: mError } = await supabase
            .from('direct_messages')
            .insert({
                conversation_id: conversationId,
                sender_id: senderId,
                sender_type: senderType,
                content,
                media_type: mediaType,
                media_url: mediaUrl || null,
                ...(clientId && { client_id: clientId }),
            })
            .select()
            .single();

        if (mError && mError.code === '23505' && clientId) {
            // Renvoi concurrent du même message : on rend l'original, sans notifier une seconde fois.
            const { data: deja } = await supabase.from('direct_messages').select('*')
                .eq('conversation_id', conversationId).eq('client_id', clientId).maybeSingle();
            if (deja) return { ...deja, deja_recu: true };
        }
        if (mError) throw mError;

        // Un nouveau message fait réapparaître la conversation chez ceux qui l'avaient effacée.
        await supabase.from('conversation_participants').update({ deleted_for_me: false })
            .eq('conversation_id', conversationId).eq('deleted_for_me', true).then(() => null, () => null);

        // Temps réel : tous les participants (le sens « moi » est décidé par le client).
        supabase.from('conversation_participants').select('user_id').eq('conversation_id', conversationId)
            .then(({ data }) => publish({
                type: 'message:new',
                to: (data || []).map((p) => String(p.user_id)),
                data: { conversationId, message: { id: message.id, sender_id: message.sender_id, content: String(message.content || '').slice(0, 2000), media_type: message.media_type, created_at: message.created_at } },
            }), () => null);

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

            const notify = recipient && recipient.user_type === 'student'
                && (await shouldNotify(recipient.user_id, 'direct_message', { actorId: senderId, conversationId }));
            if (notify) {
                const senderProf =
                    senderType === 'organization'
                        ? await resolveOrganizationProfile(senderId)
                        : await resolveStudentProfile(senderId);
                const senderName = senderProf?.name || 'Un membre';

                const notifBody = `${senderName} vous a envoyé un message : "${content.substring(0, 40)}${content.length > 40 ? '...' : ''}"`;
                await supabase.from('student_notifications').insert({
                    student_id: recipient.user_id,
                    type: 'direct_message',
                    title: 'Nouveau message privé',
                    message: notifBody,
                    actor_id: senderId,
                    resource_id: conversationId,
                    resource_type: 'conversation',
                    read: false
                });
                try {
                    await notifyStudentPush({
                        recipientId: recipient.user_id,
                        title: 'Nouveau message privé',
                        body: notifBody,
                        data: {
                            type: 'direct_message',
                            resource_id: String(conversationId),
                            resource_type: 'conversation',
                        },
                    });
                } catch (pushErr) {
                    console.warn('[push] notify (DM):', pushErr.message);
                }
            }
        } catch (err) {
            console.warn('Notification error on direct message:', err);
        }

        return message;
    },

    /**
     * Supprime un message (uniquement par son auteur).
     */
    async deleteMessage(messageId, userId) {
        const { data: msg, error: fetchErr } = await supabase
            .from('direct_messages')
            .select('id, sender_id, conversation_id')
            .eq('id', messageId)
            .maybeSingle();

        if (fetchErr) throw fetchErr;
        if (!msg) {
            const err = new Error('Message introuvable');
            err.statusCode = 404;
            throw err;
        }
        if (String(msg.sender_id) !== String(userId)) {
            const err = new Error('Vous ne pouvez supprimer que vos propres messages');
            err.statusCode = 403;
            throw err;
        }

        const { error: delErr } = await supabase
            .from('direct_messages')
            .delete()
            .eq('id', messageId);

        if (delErr) throw delErr;
        // Disparition en direct chez tous les participants.
        supabase.from('conversation_participants').select('user_id').eq('conversation_id', msg.conversation_id)
            .then(({ data: p }) => publish({
                type: 'message:deleted',
                to: (p || []).map((x) => String(x.user_id)),
                data: { conversationId: msg.conversation_id, id: String(messageId) },
            }), () => null);

        const { data: lastRemaining } = await supabase
            .from('direct_messages')
            .select('created_at')
            .eq('conversation_id', msg.conversation_id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        const nextLast = lastRemaining?.created_at || new Date().toISOString();
        await supabase
            .from('conversations')
            .update({ last_message_at: nextLast })
            .eq('id', msg.conversation_id);

        return { success: true, id: messageId };
    },

    /**
     * Bloquer un contact dans une conversation.
     * Stocke le blocage dans conversation_participants (colonne blocked_by).
     */
    async blockConversation(conversationId, userId) {
        const { error } = await supabase
            .from('conversation_participants')
            .update({ blocked_by_me: true })
            .eq('conversation_id', conversationId)
            .eq('user_id', userId);
        if (error) throw error;
        return { success: true };
    },

    /**
     * Débloquer un contact dans une conversation.
     */
    async unblockConversation(conversationId, userId) {
        const { error } = await supabase
            .from('conversation_participants')
            .update({ blocked_by_me: false })
            .eq('conversation_id', conversationId)
            .eq('user_id', userId);
        if (error) throw error;
        return { success: true };
    },

    /**
     * Supprimer une conversation côté utilisateur uniquement.
     * On marque la participation comme deleted_for_me = true.
     * La conversation reste pour l'autre participant.
     */
    async deleteConversationForUser(conversationId, userId) {
        // Retirée de la liste et vidée de son côté : les messages antérieurs ne s'affichent plus.
        let { error } = await supabase
            .from('conversation_participants')
            .update({ deleted_for_me: true, cleared_at: new Date().toISOString() })
            .eq('conversation_id', conversationId)
            .eq('user_id', userId);
        if (error && /cleared_at/.test(error.message || '')) {
            ({ error } = await supabase
                .from('conversation_participants')
                .update({ deleted_for_me: true })
                .eq('conversation_id', conversationId)
                .eq('user_id', userId));
        }
        if (error) throw error;
        return { success: true };
    },

    /**
     * Récupérer le statut de blocage d'une conversation pour un utilisateur.
     */
    async getBlockStatus(conversationId, userId) {
        const { data, error } = await supabase
            .from('conversation_participants')
            .select('blocked_by_me')
            .eq('conversation_id', conversationId)
            .eq('user_id', userId)
            .maybeSingle();
        if (error) throw error;
        return { blocked: data?.blocked_by_me || false };
    },

    // Créer ou récupérer une conversation avec un autre utilisateur
    async getOrCreateConversation(userId1, type1, userId2, type2) {
        try {
            // Déterminer le type réel de l'utilisateur 2 (sécurité)
            let finalType2 = type2 || 'student';
            const { data: isStudent } = await supabase.from('students').select('id').eq('id', userId2).maybeSingle();
            if (isStudent) {
                finalType2 = 'student';
            } else {
                const { data: isOrg } = await supabase.from('organizations').select('id').eq('id', userId2).maybeSingle();
                if (isOrg) finalType2 = 'organization';
            }

            // 1. Chercher si une conversation existe déjà
            console.log(`[MessagingService] Checking for existing conversation between ${userId1} and ${userId2}`);
            const { data: existing, error: rpcError } = await supabase.rpc('get_conversation_between_users', {
                user1: String(userId1),
                user2: String(userId2)
            });

            if (rpcError) {
                console.error("[MessagingService] RPC Error:", rpcError);
            }

            // Réécrire à quelqu'un après avoir effacé la conversation : elle revient, vide.
            const restaurer = async (id) => {
                await supabase.from('conversation_participants').update({ deleted_for_me: false })
                    .eq('conversation_id', id).eq('user_id', String(userId1)).then(() => null, () => null);
                return id;
            };
            if (existing && existing.length > 0) {
                console.log(`[MessagingService] Found existing conversation (via RPC): ${existing[0].conversation_id}`);
                return restaurer(existing[0].conversation_id);
            }

            // Fallback manuel: Chercher une conversation qui contient les deux participants
            console.log(`[MessagingService] RPC not found, trying manual search for ${userId1} and ${userId2}`);
            const { data: p1Convs } = await supabase
                .from('conversation_participants')
                .select('conversation_id')
                .eq('user_id', userId1);

            if (p1Convs && p1Convs.length > 0) {
                const convIds = p1Convs.map(p => p.conversation_id);
                const { data: match } = await supabase
                    .from('conversation_participants')
                    .select('conversation_id')
                    .in('conversation_id', convIds)
                    .eq('user_id', userId2)
                    .maybeSingle();

                if (match) {
                    console.log(`[MessagingService] Found existing conversation (via Manual Search): ${match.conversation_id}`);
                    return restaurer(match.conversation_id);
                }
            }

            // 2. Créer une nouvelle conversation
            console.log(`[MessagingService] No existing conversation found. Creating new one.`);
            const { data: newConv, error: cError } = await supabase
                .from('conversations')
                .insert({ last_message_at: new Date().toISOString() })
                .select()
                .maybeSingle();

            if (cError) throw cError;

            // 3. Ajouter les participants
            await supabase.from('conversation_participants').insert([
                { conversation_id: newConv.id, user_id: userId1, user_type: type1 },
                { conversation_id: newConv.id, user_id: userId2, user_type: finalType2 }
            ]);

            return newConv.id;
        } catch (error) {
            console.error('Error getOrCreateConversation:', error);
            throw error;
        }
    }
};
