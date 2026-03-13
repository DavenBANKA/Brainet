import express from 'express';
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const router = express.Router();

// GET /api/announcements - Get all active announcements (filtered by current time and recurrence)
router.get('/', async (req, res) => {
    try {
        const now = new Date();
        const currentTime = now.toTimeString().split(' ')[0]; // Format: HH:MM:SS
        const currentDay = now.getDay(); // 0 = Sunday, 6 = Saturday
        const currentDate = now.toISOString().split('T')[0]; // YYYY-MM-DD
        const currentDayTimestamp = Math.floor(now.getTime() / (1000 * 60 * 60 * 24));

        let data;
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT * FROM system_announcements WHERE is_active = true ORDER BY priority DESC, created_at DESC`
                );
                data = rows;
            } catch (pgError) {
                console.warn('PG error fetching announcements:', pgError.message);
                const result = await supabase.from('system_announcements').select('*').eq('is_active', true).order('priority', { ascending: false }).order('created_at', { ascending: false });
                if (result.error) throw result.error;
                data = result.data || [];
            }
        } else {
            const result = await supabase.from('system_announcements').select('*').eq('is_active', true).order('priority', { ascending: false }).order('created_at', { ascending: false });
            if (result.error) throw result.error;
            data = result.data || [];
        }

        // Filter by time and recurrence
        const filtered = data.filter(announcement => {
            // Check time range
            const currentMinutes = now.getHours() * 60 + now.getMinutes();

            if (announcement.start_time) {
                const [h, m] = announcement.start_time.split(':').map(Number);
                const startMinutes = h * 60 + m;
                if (currentMinutes < startMinutes) return false;
            }

            if (announcement.end_time) {
                const [h, m] = announcement.end_time.split(':').map(Number);
                const endMinutes = h * 60 + m;
                if (currentMinutes > endMinutes) return false;
            }

            // Check recurrence
            const recurrenceType = announcement.recurrence_type || 'daily';

            switch (recurrenceType) {
                case 'none':
                    return true;

                case 'daily':
                    return true;

                case 'interval_days':
                    const startDate = new Date(announcement.created_at);
                    const startDayTimestamp = Math.floor(startDate.getTime() / (1000 * 60 * 60 * 24));
                    const daysDiff = currentDayTimestamp - startDayTimestamp;
                    const interval = announcement.recurrence_interval || 1;
                    return daysDiff % interval === 0;

                case 'weekly':
                    if (!announcement.recurrence_days || announcement.recurrence_days.length === 0) return true;
                    return announcement.recurrence_days.includes(currentDay);

                case 'monthly':
                    const dayOfMonth = now.getDate();
                    const targetDay = announcement.recurrence_interval || 1;
                    return dayOfMonth === targetDay;

                default:
                    return true;
            }
        });

        res.json(filtered);
    } catch (error) {
        console.error('Error fetching announcements:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET /api/announcements/all - Get all announcements (admin only)
router.get('/all', async (req, res) => {
    try {
        let data;
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT * FROM system_announcements ORDER BY priority DESC, created_at DESC`
                );
                data = rows;
            } catch (pgError) {
                console.warn('PG error fetching all announcements:', pgError.message);
                const result = await supabase.from('system_announcements').select('*').order('priority', { ascending: false }).order('created_at', { ascending: false });
                if (result.error) throw result.error;
                data = result.data || [];
            }
        } else {
            const result = await supabase.from('system_announcements').select('*').order('priority', { ascending: false }).order('created_at', { ascending: false });
            if (result.error) throw result.error;
            data = result.data || [];
        }
        res.json(data);
    } catch (error) {
        console.error('Error fetching all announcements:', error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/announcements - Create new announcement
router.post('/', async (req, res) => {
    try {
        const { message, start_time, end_time, priority, is_active, recurrence_type, recurrence_interval, recurrence_days } = req.body;

        let data;
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `INSERT INTO system_announcements
                     (message, start_time, end_time, priority, is_active, recurrence_type, recurrence_interval, recurrence_days)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                     RETURNING *`,
                    [
                        message,
                        start_time || null,
                        end_time || null,
                        priority || 0,
                        is_active !== undefined ? is_active : true,
                        recurrence_type || 'daily',
                        recurrence_interval || 1,
                        recurrence_days || null
                    ]
                );
                data = rows[0];
            } catch (pgError) {
                console.warn('PG error creating announcement:', pgError.message);
                const result = await supabase.from('system_announcements').insert({ message, start_time: start_time || null, end_time: end_time || null, priority: priority || 0, is_active: is_active !== undefined ? is_active : true, recurrence_type: recurrence_type || 'daily', recurrence_interval: recurrence_interval || 1, recurrence_days: recurrence_days || null }).select().single();
                if (result.error) throw result.error;
                data = result.data;
            }
        } else {
            const result = await supabase.from('system_announcements').insert({ message, start_time: start_time || null, end_time: end_time || null, priority: priority || 0, is_active: is_active !== undefined ? is_active : true, recurrence_type: recurrence_type || 'daily', recurrence_interval: recurrence_interval || 1, recurrence_days: recurrence_days || null }).select().single();
            if (result.error) throw result.error;
            data = result.data;
        }

        res.status(201).json(data);
    } catch (error) {
        console.error('Error creating announcement:', error);
        res.status(500).json({ error: error.message });
    }
});

// PUT /api/announcements/:id - Update announcement
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { message, start_time, end_time, priority, is_active, recurrence_type, recurrence_interval, recurrence_days } = req.body;

        const updateData = {
            updated_at: new Date().toISOString()
        };

        if (message !== undefined) updateData.message = message;
        if (start_time !== undefined) updateData.start_time = start_time || null;
        if (end_time !== undefined) updateData.end_time = end_time || null;
        if (priority !== undefined) updateData.priority = priority;
        if (is_active !== undefined) updateData.is_active = is_active;
        if (recurrence_type !== undefined) updateData.recurrence_type = recurrence_type;
        if (recurrence_interval !== undefined) updateData.recurrence_interval = recurrence_interval;
        if (recurrence_days !== undefined) updateData.recurrence_days = recurrence_days;

        let data;
        if (isPostgresConfigured() && pgPool) {
            try {
                const setClauses = ['updated_at = NOW()'];
                const params = [];
                let idx = 1;
                if (message !== undefined)              { setClauses.push(`message = $${idx++}`);              params.push(message); }
                if (start_time !== undefined)           { setClauses.push(`start_time = $${idx++}`);           params.push(start_time || null); }
                if (end_time !== undefined)             { setClauses.push(`end_time = $${idx++}`);             params.push(end_time || null); }
                if (priority !== undefined)             { setClauses.push(`priority = $${idx++}`);             params.push(priority); }
                if (is_active !== undefined)            { setClauses.push(`is_active = $${idx++}`);            params.push(is_active); }
                if (recurrence_type !== undefined)      { setClauses.push(`recurrence_type = $${idx++}`);      params.push(recurrence_type); }
                if (recurrence_interval !== undefined)  { setClauses.push(`recurrence_interval = $${idx++}`);  params.push(recurrence_interval); }
                if (recurrence_days !== undefined)      { setClauses.push(`recurrence_days = $${idx++}`);      params.push(recurrence_days); }
                params.push(id);
                const { rows } = await pgPool.query(
                    `UPDATE system_announcements SET ${setClauses.join(', ')} WHERE id = $${idx} RETURNING *`,
                    params
                );
                data = rows[0];
            } catch (pgError) {
                console.warn('PG error updating announcement:', pgError.message);
                const result = await supabase.from('system_announcements').update(updateData).eq('id', id).select().single();
                if (result.error) throw result.error;
                data = result.data;
            }
        } else {
            const result = await supabase.from('system_announcements').update(updateData).eq('id', id).select().single();
            if (result.error) throw result.error;
            data = result.data;
        }

        res.json(data);
    } catch (error) {
        console.error('Error updating announcement:', error);
        res.status(500).json({ error: error.message });
    }
});

// DELETE /api/announcements/:id - Delete announcement
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (isPostgresConfigured() && pgPool) {
            try {
                await pgPool.query('DELETE FROM system_announcements WHERE id = $1', [id]);
            } catch (pgError) {
                console.warn('PG error deleting announcement:', pgError.message);
                const result = await supabase.from('system_announcements').delete().eq('id', id);
                if (result.error) throw result.error;
            }
        } else {
            const result = await supabase.from('system_announcements').delete().eq('id', id);
            if (result.error) throw result.error;
        }

        res.json({ message: 'Announcement deleted successfully' });
    } catch (error) {
        console.error('Error deleting announcement:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
