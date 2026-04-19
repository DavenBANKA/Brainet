import express from 'express';
import { supabase } from '../config/supabase.js';
import { signupCountEvents } from '../services/signupCountBroadcaster.js';

const router = express.Router();

async function fetchStudentsCount() {
  const { count, error } = await supabase
    .from('students')
    .select('*', { count: 'exact', head: true });
  if (error) throw error;
  return typeof count === 'number' ? count : 0;
}

/**
 * GET /api/public/signups-stream
 * Server-Sent Events : pousse le compteur à chaque nouvelle inscription (+ ping keep-alive).
 */
router.get('/signups-stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  const send = async () => {
    try {
      const count = await fetchStudentsCount();
      res.write(`data: ${JSON.stringify({ count, t: Date.now() })}\n\n`);
    } catch (e) {
      res.write(`event: error\ndata: ${JSON.stringify({ message: e.message })}\n\n`);
    }
  };

  await send();

  const onChanged = () => {
    send();
  };
  signupCountEvents.on('changed', onChanged);

  const ping = setInterval(() => {
    res.write(': ping\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(ping);
    signupCountEvents.off('changed', onChanged);
  });
});

/**
 * GET /api/public/signups-count
 * Compte public des lignes `students` (comptes créés côté app).
 * Sans authentification — pour affichages type « live counter ».
 */
router.get('/signups-count', async (req, res) => {
  try {
    const count = await fetchStudentsCount();

    res.set('Cache-Control', 'no-store');
    res.json({
      count,
      updatedAt: new Date().toISOString(),
    });
  } catch (e) {
    console.error('[GET /api/public/signups-count]', e);
    res.status(500).json({ error: 'Impossible de récupérer le compteur' });
  }
});

export default router;
