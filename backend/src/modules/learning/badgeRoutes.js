import express from 'express';
import { supabase } from '../../config/supabase.js';

const router = express.Router();

/**
 * Get badge information for a user
 */
router.get('/:userId/:userType', async (req, res) => {
    try {
        const { userId, userType } = req.params;

        const table = userType === 'organization' ? 'organizations' : 'students';
        const { data: user, error } = await supabase
            .from(table)
            .select('badge_type')
            .eq('id', userId)
            .single();

        if (error) throw error;

        // Get subscription details if badge exists
        let subscription = null;
        if (user?.badge_type) {
            const { data: sub } = await supabase
                .from('badge_subscriptions')
                .select('*')
                .eq('user_id', userId)
                .eq('user_type', userType)
                .eq('status', 'active')
                .single();
            subscription = sub;
        }

        res.json({
            badge_type: user?.badge_type || null,
            subscription
        });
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

        // Validate badge type
        const validBadges = ['verified', 'enterprise', 'government'];
        if (!validBadges.includes(badgeType)) {
            return res.status(400).json({ error: 'Invalid badge type' });
        }

        // Update user's badge
        const table = userType === 'organization' ? 'organizations' : 'students';
        const { error: updateError } = await supabase
            .from(table)
            .update({ badge_type: badgeType })
            .eq('id', userId);

        if (updateError) throw updateError;

        // Create subscription record
        const { data: subscription, error: subError } = await supabase
            .from('badge_subscriptions')
            .insert({
                user_id: userId,
                user_type: userType,
                badge_type: badgeType,
                status: 'active',
                payment_method: paymentMethod,
                contract_reference: contractReference,
                expiry_date: expiryDate || null
            })
            .select()
            .single();

        if (subError) throw subError;

        res.status(201).json({
            message: 'Badge awarded successfully',
            badge_type: badgeType,
            subscription
        });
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

        // Remove badge from user
        const table = userType === 'organization' ? 'organizations' : 'students';
        const { error: updateError } = await supabase
            .from(table)
            .update({ badge_type: null })
            .eq('id', userId);

        if (updateError) throw updateError;

        // Cancel active subscriptions
        const { error: cancelError } = await supabase
            .from('badge_subscriptions')
            .update({ status: 'cancelled' })
            .eq('user_id', userId)
            .eq('user_type', userType)
            .eq('status', 'active');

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
        const { data, error } = await supabase
            .from('badge_subscriptions')
            .select('*')
            .eq('status', 'active')
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
