import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const messagingService = {
    async getConversations(userId) {
        if (!isPostgresConfigured() || !pgPool) {
            throw new Error('PostgreSQL non configure');
        }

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
             ORDER BY c.last_message_at DESC`,
            [userId]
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
    },

    async getMessages(conversationId) {
        if (!isPostgresConfigured() || !pgPool) {
            throw new Error('PostgreSQL non configure');
        }

        const { rows } = await pgPool.query(
            `SELECT * FROM direct_messages WHERE conversation_id = $1 ORDER BY created_at ASC`,
            [conversationId]
        );
        return rows;
    },

    async sendMessage(conversationId, senderId, senderType, content, mediaType = 'text') {
        if (!isPostgresConfigured() || !pgPool) {
            throw new Error('PostgreSQL non configure');
        }

        const { rows } = await pgPool.query(
            `INSERT INTO direct_messages (conversation_id, sender_id, sender_type, content, media_type)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [conversationId, senderId, senderType, content, mediaType]
        );
        const message = rows[0];

        await pgPool.query(
            `UPDATE conversations SET last_message_at = NOW() WHERE id = $1`,
            [conversationId]
        );

        try {
            const { rows: participants } = await pgPool.query(
                `SELECT user_id, user_type FROM conversation_participants WHERE conversation_id = $1`,
                [conversationId]
            );
            const recipient = participants?.find(p => String(p.user_id) !== String(senderId));

            if (recipient && recipient.user_type === 'student') {
                const table = senderType === 'organization' ? 'organizations' : 'students';
                const { rows: senderRows } = await pgPool.query(
                    `SELECT name, first_name, last_name FROM ${table} WHERE id = $1 LIMIT 1`,
                    [senderId]
                );
                const sender = senderRows[0];
                const senderName = sender
                    ? (sender.name || (sender.first_name ? `${sender.first_name} ${sender.last_name || ''}`.trim() : 'Un membre'))
                    : 'Un membre';

                await pgPool.query(
                    `INSERT INTO student_notifications (student_id, type, title, message, actor_id, resource_id, resource_type, read)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [
                        recipient.user_id,
                        'direct_message',
                        'Nouveau message prive',
                        `${senderName} vous a envoye un message : "${content.substring(0, 40)}${content.length > 40 ? '...' : ''}"`,
                        senderId,
                        conversationId,
                        'conversation',
                        false
                    ]
                );
            }
        } catch (err) {
            console.warn('Notification error on direct message:', err);
        }

        return message;
    },

    async getOrCreateConversation(userId1, type1, userId2, type2) {
        if (!isPostgresConfigured() || !pgPool) {
            throw new Error('PostgreSQL non configure');
        }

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
    }
};
