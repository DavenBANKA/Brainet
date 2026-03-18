import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const ensurePostgres = () => {
  if (!isPostgresConfigured() || !pgPool) {
    throw new Error('PostgreSQL non configure');
  }
};

export const gamificationService = {
  ACTIONS: {
    LOGIN: 10,
    POST_CREATION: 50,
    COMMENT: 20,
    LIKE_RECEIVED: 5,
    COURSE_COMPLETION: 500,
    MODULE_COMPLETION: 100
  },

  async awardPoints(userId, userType, actionType) {
    try {
      ensurePostgres();
      const points = this.ACTIONS[actionType] || 0;
      if (points === 0) return;

      const { rows } = await pgPool.query(
        `SELECT * FROM user_gamification WHERE user_id = $1 AND user_type = $2 LIMIT 1`,
        [userId, userType]
      );

      let stats = rows[0];
      if (!stats) {
        const { rows: ins } = await pgPool.query(
          `INSERT INTO user_gamification (user_id, user_type, xp_points, streak, activity_history)
           VALUES ($1, $2, 0, 1, $3)
           RETURNING *`,
          [userId, userType, JSON.stringify([new Date().toISOString().split('T')[0]])]
        );
        stats = ins[0];
      }

      const newXP = (stats.xp_points || 0) + points;
      const today = new Date().toISOString().split('T')[0];
      let newStreak = stats.streak || 0;
      let history = Array.isArray(stats.activity_history) ? stats.activity_history : [];

      if (!history.includes(today)) {
        history.push(today);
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

      await pgPool.query(
        `UPDATE user_gamification
         SET xp_points = $1,
             last_activity_date = NOW(),
             streak = $2,
             activity_history = $3
         WHERE id = $4`,
        [newXP, newStreak, JSON.stringify(history), stats.id]
      );

      return { earned: points, newTotal: newXP, streak: newStreak };
    } catch (e) {
      console.warn('Gamification awardPoints failed (safe ignore):', e.message);
      return { earned: 0, newTotal: 0 };
    }
  },

  async getUserStats(userId, userType) {
    try {
      ensurePostgres();
      const { rows } = await pgPool.query(
        `SELECT * FROM user_gamification WHERE user_id = $1 AND user_type = $2 LIMIT 1`,
        [userId, userType]
      );
      const stats = rows[0] || { xp_points: 0, level: 1, streak: 0, activity_history: [] };

      const calculatedLevel = Math.floor((stats.xp_points || 0) / 500) + 1;
      const nextLevelThreshold = calculatedLevel * 500;
      const xpToNextLevel = nextLevelThreshold - (stats.xp_points || 0);

      const history = Array.isArray(stats.activity_history) ? stats.activity_history : [];
      const totalMinutes = history.length * 45;
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      const studyTimeFormatted = `${hours}h ${mins}m`;

      const daysShort = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
      const today = new Date();

      const generateChart = (daysCount) => {
        const chart = [];
        for (let i = daysCount - 1; i >= 0; i--) {
          const d = new Date();
          d.setDate(today.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          const label = daysCount === 7 ? daysShort[d.getDay()] : d.getDate().toString();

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

      const base = 50;
      const lvlBonus = Math.min(30, calculatedLevel * 2);
      const streakBonus = Math.min(20, (stats.streak || 0));

      const skills = [
        { name: 'Memoire', val: Math.min(100, base + lvlBonus + (history.length % 10)) },
        { name: 'Vitesse', val: Math.min(100, base + streakBonus + 10) },
        { name: 'Logique', val: Math.min(100, base + lvlBonus + 5) },
        { name: 'Focus', val: Math.min(100, 55 + streakBonus + (lvlBonus / 2)) },
        { name: 'Creativite', val: Math.min(100, 60 + (stats.xp_points % 40)) }
      ];

      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(today.getDate() - 7);
      const twoWeeksAgo = new Date();
      twoWeeksAgo.setDate(today.getDate() - 14);

      const activeDaysThisWeek = history.filter(d => new Date(d) >= oneWeekAgo).length;
      const activeDaysLastWeek = history.filter(d => {
        const date = new Date(d);
        return date >= twoWeeksAgo && date < oneWeekAgo;
      }).length;

      let xpTrendLabel = 'Stable cette semaine';
      let xpTrendDirection = 'neutral';

      if (activeDaysLastWeek === 0) {
        if (activeDaysThisWeek > 0) {
          xpTrendLabel = '+100% cette semaine';
          xpTrendDirection = 'positive';
        }
      } else {
        const diff = activeDaysThisWeek - activeDaysLastWeek;
        const pct = Math.round((diff / activeDaysLastWeek) * 100);
        if (pct > 0) {
          xpTrendLabel = `+${pct}% cette semaine`;
          xpTrendDirection = 'positive';
        } else if (pct < 0) {
          xpTrendLabel = `${pct}% cette semaine`;
          xpTrendDirection = 'negative';
        }
      }

      const diffMinutes = (activeDaysThisWeek - activeDaysLastWeek) * 45;
      let studyTrendLabel = 'Meme rythme que la semaine derniere';
      let studyTrendDirection = 'neutral';

      if (diffMinutes !== 0) {
        const absMins = Math.abs(diffMinutes);
        const h = Math.floor(absMins / 60);
        const m = absMins % 60;
        const timeStr = h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
        const sign = diffMinutes > 0 ? '+' : '-';
        studyTrendLabel = `${sign}${timeStr} vs semaine derniere`;
        studyTrendDirection = diffMinutes > 0 ? 'positive' : 'negative';
      }

      let streakMessage = "C'est un bon debut !";
      const streak = stats.streak || 0;
      if (streak > 30) streakMessage = 'Incroyable regularite !';
      else if (streak > 7) streakMessage = 'Vous etes sur une lancee !';
      else if (streak > 1) streakMessage = 'Maintien de la regularite';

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
      console.warn('Gamification getUserStats failed:', e.message);
      return {
        xp_points: 0,
        level: 1,
        streak: 0,
        studyTime: '0h 0m',
        nextLevelXp: 500,
        activity_history: [],
        activityChart: {
          week: Array(7).fill({ label: '-', val: 0 }),
          month: Array(30).fill({ label: '-', val: 0 })
        },
        skillsRadar: []
      };
    }
  },

  async getLeaderboard() {
    try {
      ensurePostgres();
      const { rows } = await pgPool.query(
        `SELECT g.xp_points, g.level, g.user_id,
           json_build_object('first_name', s.first_name, 'last_name', s.last_name, 'avatar_url', s.avatar_url) AS student
         FROM user_gamification g
         JOIN students s ON s.id::text = g.user_id::text
         ORDER BY g.xp_points DESC
         LIMIT 5`
      );
      return rows;
    } catch (e) {
      console.warn('Gamification getLeaderboard failed:', e.message);
      return [];
    }
  },

  async getRewards() {
    try {
      ensurePostgres();
      const { rows } = await pgPool.query(
        `SELECT * FROM gamification_rewards WHERE is_active = true ORDER BY cost ASC`
      );
      return rows;
    } catch (e) {
      console.warn('Gamification getRewards failed (table might be missing):', e.message);
      return [];
    }
  },

  async getUserInventory(userId) {
    try {
      ensurePostgres();
      const { rows } = await pgPool.query(
        `SELECT i.*, row_to_json(r.*) AS reward
         FROM user_inventory i
         LEFT JOIN gamification_rewards r ON r.id = i.reward_id
         WHERE i.user_id = $1`,
        [userId]
      );
      return rows;
    } catch (e) {
      console.warn('Gamification getUserInventory failed:', e.message);
      return [];
    }
  },

  async purchaseReward(userId, userType, rewardId) {
    ensurePostgres();

    try {
      const { rows: [reward] } = await pgPool.query(
        `SELECT cost FROM gamification_rewards WHERE id = $1 LIMIT 1`,
        [rewardId]
      );
      const { rows: [st] } = await pgPool.query(
        `SELECT id, xp_points FROM user_gamification WHERE user_id = $1 LIMIT 1`,
        [userId]
      );

      if (!reward || !st) throw new Error('Donnees introuvables');
      if (st.xp_points < reward.cost) throw new Error('Points insuffisants !');

      await pgPool.query(`UPDATE user_gamification SET xp_points = $1 WHERE id = $2`, [st.xp_points - reward.cost, st.id]);
      const { rows } = await pgPool.query(
        `INSERT INTO user_inventory (user_id, user_type, reward_id) VALUES ($1, $2, $3) RETURNING *`,
        [userId, userType, rewardId]
      );

      return rows[0];
    } catch (e) {
      console.error('Purchase failed:', e.message);
      throw e;
    }
  }
};
