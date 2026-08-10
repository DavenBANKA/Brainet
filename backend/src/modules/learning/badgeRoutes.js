import express from 'express';
import { isPostgresConfigured, pgPool } from '../../config/postgres.js';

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

        if (!isPostgresConfigured() || !pgPool) {
            return res.status(503).json({ error: 'PostgreSQL non configure' });
        }

        let badgeType = null;
        let subscription = null;

        const { rows: [user] } = await pgPool.query(
            `SELECT badge_type FROM ${table} WHERE id = $1`,
            [userId]
        );
        if (!user) return res.status(404).json({ error: 'User not found' });
        badgeType = user?.badge_type || null;

        if (badgeType) {
            const { rows: [sub] } = await pgPool.query(
                `SELECT * FROM badge_subscriptions
                 WHERE user_id = $1 AND user_type = $2 AND status = 'active'
                 LIMIT 1`,
                [userId, userType]
            );
            subscription = sub || null;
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

        if (!isPostgresConfigured() || !pgPool) {
            return res.status(503).json({ error: 'PostgreSQL non configure' });
        }

        await pgPool.query(`UPDATE ${table} SET badge_type = $1 WHERE id = $2`, [badgeType, userId]);
        const { rows } = await pgPool.query(
            `INSERT INTO badge_subscriptions (user_id, user_type, badge_type, status, payment_method, contract_reference, expiry_date)
             VALUES ($1, $2, $3, 'active', $4, $5, $6)
             RETURNING *`,
            [userId, userType, badgeType, paymentMethod, contractReference, expiryDate || null]
        );
        res.status(201).json({ message: 'Badge awarded successfully', badge_type: badgeType, subscription: rows[0] });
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

        if (!isPostgresConfigured() || !pgPool) {
            return res.status(503).json({ error: 'PostgreSQL non configure' });
        }

        await pgPool.query(`UPDATE ${table} SET badge_type = NULL WHERE id = $1`, [userId]);
        await pgPool.query(
            `UPDATE badge_subscriptions SET status = 'cancelled'
             WHERE user_id = $1 AND user_type = $2 AND status = 'active'`,
            [userId, userType]
        );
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
        if (!isPostgresConfigured() || !pgPool) {
            return res.status(503).json({ error: 'PostgreSQL non configure' });
        }

        const { rows: data } = await pgPool.query(
            `SELECT * FROM badge_subscriptions WHERE status = 'active' ORDER BY created_at DESC`
        );
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
