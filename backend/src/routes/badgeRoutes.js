import express from 'express';
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const router = express.Router();

/**
 * Get badge information for a user
 */
router.get('/:userId/:userType', async (req, res) => {
    try {
        const { userId, userType } = req.params;

        if (!['organization', 'student'].includes(userType)) {
            return res.status(400).json({ error: 'Invalid user type' });
        }
        const table = userType === 'organization' ? 'organizations' : 'students';

        let badgeType = null;
        let subscription = null;

        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows: [user] } = await pgPool.query(
                    `SELECT badge_type FROM ${table} WHERE id = $1`,
                    [userId]
                );
                if (!user) return res.status(404).json({ error: 'User not found' });
                badgeType = user.badge_type || null;

                if (badgeType) {
                    const { rows: [sub] } = await pgPool.query(
                        `SELECT * FROM badge_subscriptions
                         WHERE user_id = $1 AND user_type = $2 AND status = 'active'
                         LIMIT 1`,
                        [userId, userType]
                    );
                    subscription = sub || null;
                }

                return res.json({ badge_type: badgeType, subscription });
            } catch (pgError) {
                console.warn('PG error fetching badge:', pgError.message);
            }
        }

        // Supabase fallback
        const { data: user, error } = await supabase.from(table).select('badge_type').eq('id', userId).single();
        if (error) throw error;
        badgeType = user?.badge_type || null;
        if (badgeType) {
            const { data: sub } = await supabase.from('badge_subscriptions').select('*').eq('user_id', userId).eq('user_type', userType).eq('status', 'active').single();
            subscription = sub;
        }
        res.json({ badge_type: badgeType, subscription });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Award a badge to a user (Admin/Payment)
 */
router.post('/award', async (req, res) => {
    try {
        const { userId, userType, badgeType, paymentMethod, contractReference, expiryDate } = req.body;

        const validBadges = ['verified', 'enterprise', 'government'];
        if (!validBadges.includes(badgeType)) {
            return res.status(400).json({ error: 'Invalid badge type' });
        }
        if (!['organization', 'student'].includes(userType)) {
            return res.status(400).json({ error: 'Invalid user type' });
        }
        const table = userType === 'organization' ? 'organizations' : 'students';

        let subscription;
        if (isPostgresConfigured() && pgPool) {
            try {
                await pgPool.query(`UPDATE ${table} SET badge_type = $1 WHERE id = $2`, [badgeType, userId]);
                const { rows } = await pgPool.query(
                    `INSERT INTO badge_subscriptions (user_id, user_type, badge_type, status, payment_method, contract_reference, expiry_date)
                     VALUES ($1, $2, $3, 'active', $4, $5, $6)
                     RETURNING *`,
                    [userId, userType, badgeType, paymentMethod, contractReference, expiryDate || null]
                );
                return res.status(201).json({ message: 'Badge awarded successfully', badge_type: badgeType, subscription: rows[0] });
            } catch (pgError) {
                console.warn('PG error awarding badge:', pgError.message);
            }
        }

        // Supabase fallback
        const { error: updateError } = await supabase.from(table).update({ badge_type: badgeType }).eq('id', userId);
        if (updateError) throw updateError;
        const { data: sub, error: subError } = await supabase.from('badge_subscriptions').insert({ user_id: userId, user_type: userType, badge_type: badgeType, status: 'active', payment_method: paymentMethod, contract_reference: contractReference, expiry_date: expiryDate || null }).select().single();
        if (subError) throw subError;
        res.status(201).json({ message: 'Badge awarded successfully', badge_type: badgeType, subscription: sub });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Remove a badge from a user
 */
router.delete('/:userId/:userType', async (req, res) => {
    try {
        const { userId, userType } = req.params;

        if (!['organization', 'student'].includes(userType)) {
            return res.status(400).json({ error: 'Invalid user type' });
        }
        const table = userType === 'organization' ? 'organizations' : 'students';

        if (isPostgresConfigured() && pgPool) {
            try {
                await pgPool.query(`UPDATE ${table} SET badge_type = NULL WHERE id = $1`, [userId]);
                await pgPool.query(
                    `UPDATE badge_subscriptions SET status = 'cancelled'
                     WHERE user_id = $1 AND user_type = $2 AND status = 'active'`,
                    [userId, userType]
                );
                return res.json({ message: 'Badge removed successfully' });
            } catch (pgError) {
                console.warn('PG error removing badge:', pgError.message);
            }
        }

        // Supabase fallback
        const { error: updateError } = await supabase.from(table).update({ badge_type: null }).eq('id', userId);
        if (updateError) throw updateError;
        const { error: cancelError } = await supabase.from('badge_subscriptions').update({ status: 'cancelled' }).eq('user_id', userId).eq('user_type', userType).eq('status', 'active');
        if (cancelError) throw cancelError;
        res.json({ message: 'Badge removed successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Get all active badge subscriptions (Admin)
 */
router.get('/subscriptions/all', async (req, res) => {
    try {
        let data;
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT * FROM badge_subscriptions WHERE status = 'active' ORDER BY created_at DESC`
                );
                data = rows;
            } catch (pgError) {
                console.warn('PG error fetching badge subscriptions:', pgError.message);
                const result = await supabase.from('badge_subscriptions').select('*').eq('status', 'active').order('created_at', { ascending: false });
                if (result.error) throw result.error;
                data = result.data;
            }
        } else {
            const result = await supabase.from('badge_subscriptions').select('*').eq('status', 'active').order('created_at', { ascending: false });
            if (result.error) throw result.error;
            data = result.data;
        }
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
