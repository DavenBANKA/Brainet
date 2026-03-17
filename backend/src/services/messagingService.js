import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const messagingService = {
    // Récupérer toutes les conversations d'un utilisateur
    async getConversations(userId) {
        try {
            console.log(`[MessagingService] Fetching conversations for: ${userId}`);

            if (isPostgresConfigured() && pgPool) {
                try {
                    const { rows } = await pgPool.query(
                        `SELECT c.*, cp.user_id AS other_user_id, cp.user_type AS other_user_type,
                            dm.id AS last_message_id, dm.content AS last_message_content, dm.created_at AS last_message_created_at,
                            dm.sender_id AS last_message_sender_id, dm.sender_type AS last_message_sender_type
                         FROM conversations c
                         JOIN conversation_participants me ON me.conversation_id = c.id AND me.user_id = $1
                         LEFT JOIN LATERAL (
                            SELECT cp2.user_id, cp2.user_type
                            FROM conversation_participants cp2
                            WHERE cp2.conversation_id = c.id AND cp2.user_id::text <> $1::text
                            LIMIT 1
                         ) cp ON true
                         LEFT JOIN LATERAL (
                            SELECT id, content, created_at, sender_id, sender_type
                            FROM direct_messages dm2
                            WHERE dm2.conversation_id = c.id
                            ORDER BY dm2.created_at DESC
                            LIMIT 1
                         ) dm ON true
                         ORDER BY c.last_message_at DESC`
                        , [userId]
                    );

                    const profiles = await Promise.all(rows.map(async (r) => {
                        if (!r.other_user_id) return { key: null, profile: { name: 'Utilisateur Brainet', id: null } };
                        const table = r.other_user_type === 'organization' ? 'organizations' : 'students';
                        const { rows: pRows } = await pgPool.query(`SELECT * FROM ${table} WHERE id = $1 LIMIT 1`, [r.other_user_id]);
                        const profile = pRows[0] || null;
                        const fullName = profile
                            ? (profile.name || (profile.first_name ? `${profile.first_name} ${profile.last_name || ''}`.trim() : null) || 'Utilisateur Brainet')
                            : 'Utilisateur Brainet';
                        return { key: `${r.id}`, profile: profile ? { ...profile, name: fullName, id: profile.id } : { name: 'Utilisateur Brainet', id: r.other_user_id } };
                    }));

                    const pMap = Object.fromEntries(profiles.map(p => [p.key, p.profile]));

                    return rows.map(r => ({
                        id: r.id,
                        created_at: r.created_at,
                        last_message_at: r.last_message_at,
                        otherParticipant: pMap[`${r.id}`] || { name: 'Utilisateur Brainet', id: r.other_user_id },
                        lastMessage: r.last_message_id ? {
                            id: r.last_message_id,
                            content: r.last_message_content,
                            created_at: r.last_message_created_at,
                            sender_id: r.last_message_sender_id,
                            sender_type: r.last_message_sender_type
                        } : null
                    }));
                } catch (pgError) {
                    console.warn('[MessagingService] PG getConversations failed:', pgError.message);
                }
            }

            // 1. Trouver tous les IDs de conversation auxquels l'utilisateur participe
            const { data: participations, error: pError } = await supabase
                .from('conversation_participants')
                .select('conversation_id')
                .eq('user_id', userId);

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

                // Récupérer le profil de l'autre participant
                let otherProfile = { name: 'Utilisateur Brainet', id: otherParticipant?.user_id };

                if (otherParticipant) {
                    const findInTable = async (table) => {
                        const { data } = await supabase
                            .from(table)
                            .select('*')
                            .eq('id', otherParticipant.user_id)
                            .maybeSingle();
                        return data;
                    };

                    let profile = await findInTable(otherParticipant.user_type === 'organization' ? 'organizations' : 'students');

                    // Fallback si pas trouvé dans la table attendue
                    if (!profile) {
                        profile = await findInTable(otherParticipant.user_type === 'organization' ? 'students' : 'organizations');
                    }

                    if (profile) {
                        const fullName = profile.name ||
                            (profile.first_name ? `${profile.first_name} ${profile.last_name || ''}`.trim() : null) ||
                            (profile.firstName ? `${profile.firstName} ${profile.lastName || ''}`.trim() : null) ||
                            'Utilisateur Brainet';
                        otherProfile = { ...profile, name: fullName, id: profile.id };
                    }
                }

                // Récupérer le dernier message
                const { data: lastMessage } = await supabase
                    .from('direct_messages')
                    .select('*')
                    .eq('conversation_id', conv.id)
                    .order('created_at', { ascending: false })
                    .limit(1)
                    .maybeSingle();

                return {
                    ...conv,
                    otherParticipant: otherProfile,
                    lastMessage: lastMessage || null
                };
            }));

            return enrichedConversations;
        } catch (error) {
            console.error('[MessagingService] Fatal error in getConversations:', error);
            throw error;
        }
    },

    // Récupérer les messages d'une conversation
    async getMessages(conversationId) {
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT * FROM direct_messages WHERE conversation_id = $1 ORDER BY created_at ASC`,
                    [conversationId]
                );
                return rows;
            } catch (pgError) { console.warn('PG getMessages failed:', pgError.message); }
        }
        const { data, error } = await supabase.from('direct_messages').select('*')
            .eq('conversation_id', conversationId).order('created_at', { ascending: true });
        if (error) throw error;
        return data;
    },

    // Envoyer un message
    async sendMessage(conversationId, senderId, senderType, content, mediaType = 'text') {
        let message;
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `INSERT INTO direct_messages (conversation_id, sender_id, sender_type, content, media_type)
                     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
                    [conversationId, senderId, senderType, content, mediaType]
                );
                message = rows[0];
                await pgPool.query(
                    `UPDATE conversations SET last_message_at = NOW() WHERE id = $1`,
                    [conversationId]
                );
            } catch (pgError) { console.warn('PG sendMessage failed:', pgError.message); }
        }
        if (!message) {
            const { data: msg, error: mError } = await supabase.from('direct_messages').insert({
                conversation_id: conversationId, sender_id: senderId, sender_type: senderType,
                content, media_type: mediaType
            }).select().single();
            if (mError) throw mError;
            message = msg;
            await supabase.from('conversations').update({ last_message_at: new Date().toISOString() }).eq('id', conversationId);
        }
        // Notification for recipient
        try {
            let participants;
            if (isPostgresConfigured() && pgPool) {
                const { rows } = await pgPool.query(
                    `SELECT user_id, user_type FROM conversation_participants WHERE conversation_id = $1`,
                    [conversationId]
                );
                participants = rows;
            } else {
                const { data } = await supabase.from('conversation_participants').select('user_id, user_type').eq('conversation_id', conversationId);
                participants = data;
            }
            const recipient = participants?.find(p => String(p.user_id) !== String(senderId));
            if (recipient && recipient.user_type === 'student') {
                let senderName = 'Un membre';
                if (isPostgresConfigured() && pgPool) {
                    const table = senderType === 'organization' ? 'organizations' : 'students';
                    const { rows } = await pgPool.query(`SELECT name, first_name, last_name FROM ${table} WHERE id = $1 LIMIT 1`, [senderId]);
                    const s = rows[0];
                    if (s) senderName = s.name || (s.first_name ? `${s.first_name} ${s.last_name || ''}`.trim() : 'Un membre');
                } else {
                    const table = senderType === 'organization' ? 'organizations' : 'students';
                    const { data: s } = await supabase.from(table).select('name, first_name, last_name').eq('id', senderId).maybeSingle();
                    if (s) senderName = s.name || (s.first_name ? `${s.first_name} ${s.last_name || ''}`.trim() : 'Un membre');
                }
                const notif = {
                    student_id: recipient.user_id, type: 'direct_message',
                    title: 'Nouveau message priv\u00e9',
                    message: `${senderName} vous a envoy\u00e9 un message : "${content.substring(0, 40)}${content.length > 40 ? '...' : ''}"`,
                    actor_id: senderId, resource_id: conversationId, resource_type: 'conversation', read: false
                };
                if (isPostgresConfigured() && pgPool) {
                    await pgPool.query(
                        `INSERT INTO student_notifications (student_id, type, title, message, actor_id, resource_id, resource_type, read)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                        [notif.student_id, notif.type, notif.title, notif.message, notif.actor_id, notif.resource_id, notif.resource_type, notif.read]
                    );
                } else {
                    await supabase.from('student_notifications').insert(notif);
                }
            }
        } catch (err) {
            console.warn('Notification error on direct message:', err);
        }
        return message;
    },

    // Créer ou récupérer une conversation avec un autre utilisateur
    async getOrCreateConversation(userId1, type1, userId2, type2) {
        try {
            if (isPostgresConfigured() && pgPool) {
                try {
                    let finalType2 = type2 || 'student';
                    const { rows: studentRows } = await pgPool.query(`SELECT id FROM students WHERE id = $1 LIMIT 1`, [userId2]);
                    if (studentRows[0]) {
                        finalType2 = 'student';
                    } else {
                        const { rows: orgRows } = await pgPool.query(`SELECT id FROM organizations WHERE id = $1 LIMIT 1`, [userId2]);
                        if (orgRows[0]) finalType2 = 'organization';
                    }

                    const { rows: existingRows } = await pgPool.query(
                        `SELECT cp1.conversation_id
                         FROM conversation_participants cp1
                         JOIN conversation_participants cp2 ON cp2.conversation_id = cp1.conversation_id
                         WHERE cp1.user_id = $1 AND cp2.user_id = $2
                         LIMIT 1`,
                        [userId1, userId2]
                    );
                    if (existingRows[0]) {
                        return existingRows[0].conversation_id;
                    }

                    const { rows: convRows } = await pgPool.query(
                        `INSERT INTO conversations (last_message_at) VALUES (NOW()) RETURNING *`
                    );
                    const newConv = convRows[0];

                    await pgPool.query(
                        `INSERT INTO conversation_participants (conversation_id, user_id, user_type)
                         VALUES ($1, $2, $3), ($1, $4, $5)`,
                        [newConv.id, userId1, type1, userId2, finalType2]
                    );

                    return newConv.id;
                } catch (pgError) {
                    console.warn('[MessagingService] PG getOrCreateConversation failed:', pgError.message);
                }
            }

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

            if (existing && existing.length > 0) {
                console.log(`[MessagingService] Found existing conversation (via RPC): ${existing[0].conversation_id}`);
                return existing[0].conversation_id;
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
                    return match.conversation_id;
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
