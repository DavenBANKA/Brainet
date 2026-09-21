import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

async function fetchStudentsCount() {
  const { count, error } = await supabase
    .from('students')
    .select('*', { count: 'exact', head: true });
  if (error) throw error;
  return typeof count === 'number' ? count : 0;
}

/*
 * Note : le flux SSE `/api/public/signups-stream` est désormais terminé dans la
 * passerelle Go (gateway/), qui interroge `/signups-count` ci-dessous et diffuse
 * à tous les clients. L'ancien endpoint SSE Node (et son EventEmitter) a été retiré.
 */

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
