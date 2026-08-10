import express from 'express';
import { gamificationService } from '../../services/gamificationService.js';

const router = express.Router();

// Get User Stats (XP, Level)
router.get('/stats/:userId/:userType', async (req, res) => {
    try {
        const { userId, userType } = req.params;
        const stats = await gamificationService.getUserStats(userId, userType);
        res.json(stats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Leaderboard
router.get('/leaderboard', async (req, res) => {
    try {
        const leaderboard = await gamificationService.getLeaderboard();
        res.json(leaderboard);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Rewards
router.get('/rewards', async (req, res) => {
    try {
        const rewards = await gamificationService.getRewards();
        res.json(rewards);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get User Inventory
router.get('/inventory/:userId', async (req, res) => {
    try {
        const inv = await gamificationService.getUserInventory(req.params.userId);
        res.json(inv);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Purchase
router.post('/rewards/buy', async (req, res) => {
    try {
        const { userId, userType, rewardId } = req.body;
        const purchase = await gamificationService.purchaseReward(userId, userType, rewardId);
        res.json(purchase);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

export default router;
