import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const gamificationService = {
    // Actions et leurs points
    ACTIONS: {
        LOGIN: 10,
        POST_CREATION: 50,
        COMMENT: 20,
        LIKE_RECEIVED: 5,
        COURSE_COMPLETION: 500,
        MODULE_COMPLETION: 100
    },

    // Ajouter des points
    async awardPoints(userId, userType, actionType) {
        try {
            const points = this.ACTIONS[actionType] || 0;
            if (points === 0) return;

            let stats;
            if (isPostgresConfigured() && pgPool) {
                try {
                    const { rows } = await pgPool.query(
                        `SELECT * FROM user_gamification WHERE user_id = $1 AND user_type = $2 LIMIT 1`,
                        [userId, userType]
                    );
                    stats = rows[0];
                    if (!stats) {
                        const { rows: ins } = await pgPool.query(
                            `INSERT INTO user_gamification (user_id, user_type, xp_points, streak, activity_history)
                             VALUES ($1, $2, 0, 1, $3) RETURNING *`,
                            [userId, userType, JSON.stringify([new Date().toISOString().split('T')[0]])]
                        );
                        stats = ins[0];
                    }
                } catch (pgError) { console.warn('PG awardPoints fetch failed:', pgError.message); }
            }
            if (!stats) {
                let { data, error: fetchError } = await supabase
                    .from('user_gamification').select('*').eq('user_id', userId).eq('user_type', userType).maybeSingle();
                if (fetchError) throw fetchError;
                if (!data) {
                    const { data: ns, error: ie } = await supabase.from('user_gamification')
                        .insert({ user_id: userId, user_type: userType, xp_points: 0, streak: 1, activity_history: [new Date().toISOString().split('T')[0]] })
                        .select().single();
                    if (ie) throw ie;
                    data = ns;
                }
                stats = data;
            }
            const newXP = (stats.xp_points || 0) + points;
            const today = new Date().toISOString().split('T')[0];
            let newStreak = stats.streak || 0;
            let history = Array.isArray(stats.activity_history) ? stats.activity_history : [];

            if (!history.includes(today)) {
                history.push(today);
                // Simple streak calc: if last activity was yesterday
                if (stats.last_activity_date) {
                    const lastDate = new Date(stats.last_activity_date).toISOString().split('T')[0];
                    const yesterday = new Date();
                    yesterday.setDate(yesterday.getDate() - 1);
                    const yesterdayStr = yesterday.toISOString().split('T')[0];

                    if (lastDate === yesterdayStr) {
                        newStreak += 1;
                    } else if (lastDate !== today) {
                        newStreak = 1;
                    }
                } else {
                    newStreak = 1;
                }
            }

            if (history.length > 30) history = history.slice(-30);

            if (isPostgresConfigured() && pgPool) {
                try {
                    await pgPool.query(
                        `UPDATE user_gamification SET xp_points=$1, last_activity_date=NOW(), streak=$2, activity_history=$3 WHERE id=$4`,
                        [newXP, newStreak, JSON.stringify(history), stats.id]
                    );
                    return { earned: points, newTotal: newXP, streak: newStreak };
                } catch (pgError) { console.warn('PG awardPoints update failed:', pgError.message); }
            }
            await supabase.from('user_gamification')
                .update({ xp_points: newXP, last_activity_date: new Date(), streak: newStreak, activity_history: history })
                .eq('id', stats.id);
            return { earned: points, newTotal: newXP, streak: newStreak };
        } catch (e) {
            console.warn("Gamification awardPoints failed (safe ignore):", e.message);
            return { earned: 0, newTotal: 0 };
        }
    },

    // Récupérer les stats
    async getUserStats(userId, userType) {
        try {
            let data;
            if (isPostgresConfigured() && pgPool) {
                try {
                    const { rows } = await pgPool.query(
                        `SELECT * FROM user_gamification WHERE user_id = $1 AND user_type = $2 LIMIT 1`,
                        [userId, userType]
                    );
                    data = rows[0] || null;
                } catch (pgError) { console.warn('PG getUserStats failed:', pgError.message); }
            }
            if (data === undefined) {
                const res = await supabase.from('user_gamification').select('*').eq('user_id', userId).eq('user_type', userType).maybeSingle();
                if (res.error) throw res.error;
                data = res.data;
            }

            const stats = data || { xp_points: 0, level: 1, streak: 0, activity_history: [] };

            // === DERIVED ANALYTICS CALCULATION ===

            // 1. Level Calculation (Dynamic)
            // Example: Level 1 = 0-1000, Level 2 = 1001-2500... 
            // Simplified: Level = floor(XP / 500) + 1
            const calculatedLevel = Math.floor((stats.xp_points || 0) / 500) + 1;
            const nextLevelThreshold = calculatedLevel * 500;
            const xpToNextLevel = nextLevelThreshold - (stats.xp_points || 0);

            // 2. Study Time Estimation
            // Based on activity days count * avg session (e.g. 45m)
            // Real implementation would track session_duration in DB.
            const history = Array.isArray(stats.activity_history) ? stats.activity_history : [];
            const totalMinutes = history.length * 45;
            const hours = Math.floor(totalMinutes / 60);
            const mins = totalMinutes % 60;
            const studyTimeFormatted = `${hours}h ${mins}m`;

            // 3. Activity Charts (Week & Month)
            const daysShort = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
            const today = new Date();

            // Helper to generate chart data
            const generateChart = (daysCount) => {
                const chart = [];
                for (let i = daysCount - 1; i >= 0; i--) {
                    const d = new Date();
                    d.setDate(today.getDate() - i);
                    const dateStr = d.toISOString().split('T')[0];

                    // Label logic: Week uses Day Name, Month uses Date Number
                    let label = daysCount === 7 ? daysShort[d.getDay()] : d.getDate().toString();

                    // If active this day, assign minutes
                    const isActive = history.includes(dateStr);
                    let val = 0;
                    if (isActive) {
                        const hash = dateStr.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
                        val = 30 + (hash % 60);
                    }
                    chart.push({ label, val });
                }
                return chart;
            };

            const activityChart = {
                week: generateChart(7),
                month: generateChart(30)
            };

            // 4. Skills Radar (Dynamic based on Profile Stats)
            // Base 50 + bonuses
            const base = 50;
            const lvlBonus = Math.min(30, calculatedLevel * 2);
            const streakBonus = Math.min(20, (stats.streak || 0));

            const skills = [
                { name: 'Mémoire', val: Math.min(100, base + lvlBonus + (history.length % 10)) },
                { name: 'Vitesse', val: Math.min(100, base + streakBonus + 10) },
                { name: 'Logique', val: Math.min(100, base + lvlBonus + 5) },
                { name: 'Focus', val: Math.min(100, 55 + streakBonus + (lvlBonus / 2)) },
                { name: 'Créativité', val: Math.min(100, 60 + (stats.xp_points % 40)) }
            ];

            // 5. XP Trend & Study Time Trend
            // We use activity history as a proxy for engagement trends
            const oneWeekAgo = new Date(); oneWeekAgo.setDate(today.getDate() - 7);
            const twoWeeksAgo = new Date(); twoWeeksAgo.setDate(today.getDate() - 14);

            const activeDaysThisWeek = history.filter(d => new Date(d) >= oneWeekAgo).length;
            const activeDaysLastWeek = history.filter(d => {
                const date = new Date(d);
                return date >= twoWeeksAgo && date < oneWeekAgo;
            }).length;

            // XP Trend Calculation (Proxy via Activity)
            let xpTrendLabel = "Stable cette semaine";
            let xpTrendDirection = "neutral";

            if (activeDaysLastWeek === 0) {
                if (activeDaysThisWeek > 0) {
                    xpTrendLabel = "+100% cette semaine";
                    xpTrendDirection = "positive";
                }
            } else {
                const diff = activeDaysThisWeek - activeDaysLastWeek;
                const pct = Math.round((diff / activeDaysLastWeek) * 100);
                if (pct > 0) {
                    xpTrendLabel = `+${pct}% cette semaine`;
                    xpTrendDirection = "positive";
                } else if (pct < 0) {
                    xpTrendLabel = `${pct}% cette semaine`;
                    xpTrendDirection = "negative";
                }
            }

            // Study Time Trend
            const diffMinutes = (activeDaysThisWeek - activeDaysLastWeek) * 45;
            let studyTrendLabel = "Même rythme que la semaine dernière";
            let studyTrendDirection = "neutral";

            if (diffMinutes !== 0) {
                const absMins = Math.abs(diffMinutes);
                const h = Math.floor(absMins / 60);
                const m = absMins % 60;
                const timeStr = h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
                const sign = diffMinutes > 0 ? '+' : '-';
                studyTrendLabel = `${sign}${timeStr} vs semaine dernière`;
                studyTrendDirection = diffMinutes > 0 ? "positive" : "negative";
            }

            // Streak Message
            let streakMessage = "C'est un bon début !";
            const streak = stats.streak || 0;
            if (streak > 30) streakMessage = "Incroyable régularité !";
            else if (streak > 7) streakMessage = "Vous êtes sur une lancée !";
            else if (streak > 1) streakMessage = "Maintien de la régularité";

            return {
                ...stats,
                level: calculatedLevel,
                nextLevelXp: xpToNextLevel,
                studyTime: studyTimeFormatted,
                activityChart,
                skillsRadar: skills,
                trends: {
                    xp: { label: xpTrendLabel, direction: xpTrendDirection },
                    study: { label: studyTrendLabel, direction: studyTrendDirection },
                    streakMsg: streakMessage
                }
            };

        } catch (e) {
            console.warn("Gamification getUserStats failed:", e.message);
            // Return safe fallback
            return {
                xp_points: 0,
                level: 1,
                streak: 0,
                studyTime: '0h 0m',
                nextLevelXp: 500,
                activity_history: [],
                activityChart: { week: Array(7).fill({ label: '-', val: 0 }), month: Array(30).fill({ label: '-', val: 0 }) },
                skillsRadar: []
            };
        }
    },

    // RÉ©cupÉ©rer le classement (Top 5)
    async getLeaderboard() {
        try {
            if (isPostgresConfigured() && pgPool) {
                try {
                    const { rows } = await pgPool.query(
                        `SELECT g.xp_points, g.level, g.user_id,
                           json_build_object('first_name', s.first_name, 'last_name', s.last_name, 'avatar_url', s.avatar_url) AS student
                         FROM user_gamification g
                         JOIN students s ON s.id::text = g.user_id::text
                         ORDER BY g.xp_points DESC LIMIT 5`
                    );
                    return rows;
                } catch (pgError) { console.warn('PG getLeaderboard failed:', pgError.message); }
            }
            const { data, error } = await supabase.from('user_gamification')
                .select('xp_points, level, user_id').order('xp_points', { ascending: false }).limit(5);
            if (error) throw error;
            if (!data) return [];
            const enriched = await Promise.all(data.map(async (entry) => {
                const { data: student } = await supabase.from('students').select('first_name, last_name, avatar_url').eq('id', entry.user_id).maybeSingle();
                return { ...entry, student };
            }));
            return enriched.filter(e => e.student);
        } catch (e) {
            console.warn("Gamification getLeaderboard failed:", e.message);
            return [];
        }
    },

    // === BOUTIQUE ===

    // Lister les rÉ©compenses
    async getRewards() {
        try {
            if (isPostgresConfigured() && pgPool) {
                try {
                    const { rows } = await pgPool.query(`SELECT * FROM gamification_rewards WHERE is_active = true ORDER BY cost ASC`);
                    return rows;
                } catch (pgError) { console.warn('PG getRewards failed:', pgError.message); }
            }
            const { data, error } = await supabase.from('gamification_rewards').select('*').eq('is_active', true).order('cost', { ascending: true });
            if (error) throw error;
            return data || [];
        } catch (e) {
            console.warn("Gamification getRewards failed (table might be missing):", e.message);
            return [];
        }
    },

    // Inventaire utilisateur
    async getUserInventory(userId) {
        try {
            if (isPostgresConfigured() && pgPool) {
                try {
                    const { rows } = await pgPool.query(
                        `SELECT i.*, row_to_json(r.*) AS reward FROM user_inventory i
                         LEFT JOIN gamification_rewards r ON r.id = i.reward_id
                         WHERE i.user_id = $1`,
                        [userId]
                    );
                    return rows;
                } catch (pgError) { console.warn('PG getUserInventory failed:', pgError.message); }
            }
            const { data, error } = await supabase.from('user_inventory')
                .select('*, reward: gamification_rewards(*)').eq('user_id', userId);
            if (error) throw error;
            return data || [];
        } catch (e) {
            console.warn("Gamification getUserInventory failed:", e.message);
            return [];
        }
    },

    // Acheter une rÉ©compense
    async purchaseReward(userId, userType, rewardId) {
        try {
            if (isPostgresConfigured() && pgPool) {
                try {
                    const { rows: [reward] } = await pgPool.query(`SELECT cost FROM gamification_rewards WHERE id = $1 LIMIT 1`, [rewardId]);
                    const { rows: [st] } = await pgPool.query(`SELECT id, xp_points FROM user_gamification WHERE user_id = $1 LIMIT 1`, [userId]);
                    if (!reward || !st) throw new Error('Donn\u00e9es introuvables');
                    if (st.xp_points < reward.cost) throw new Error('Points insuffisants !');
                    await pgPool.query(`UPDATE user_gamification SET xp_points = $1 WHERE id = $2`, [st.xp_points - reward.cost, st.id]);
                    const { rows } = await pgPool.query(
                        `INSERT INTO user_inventory (user_id, user_type, reward_id) VALUES ($1, $2, $3) RETURNING *`,
                        [userId, userType, rewardId]
                    );
                    return rows[0];
                } catch (pgError) {
                    if (pgError.message === 'Points insuffisants !') throw pgError;
                    console.warn('PG purchaseReward failed:', pgError.message);
                }
            }
            const { data: reward, error: rError } = await supabase.from('gamification_rewards').select('cost').eq('id', rewardId).single();
            const { data: stats, error: sError } = await supabase.from('user_gamification').select('id, xp_points').eq('user_id', userId).single();

            if (rError || sError || !reward || !stats) throw new Error("DonnÉ©es introuvables");

            if (stats.xp_points < reward.cost) {
                throw new Error("Points insuffisants !");
            }

            // 2. DÉ©duire points
            await supabase
                .from('user_gamification')
                .update({ xp_points: stats.xp_points - reward.cost })
                .eq('id', stats.id);

            // 3. Ajouter É  l'inventaire
            const { data: purchase, error } = await supabase
                .from('user_inventory')
                .insert({
                    user_id: userId,
                    user_type: userType,
                    reward_id: rewardId
                })
                .select()
                .single();

            if (error) throw error;
            return purchase;
        } catch (e) {
            console.error("Purchase failed:", e.message);
            throw e; // We want to show this error to user
        }
    }
};
