import { Router } from 'express';
import { query } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';

export const candidates = Router();
const seeker = requireUser('SEEKER');
const recruiter = requireUser('RECRUITER');

candidates.get('/visibility', seeker, async (req, res) => {
  const { rows } = await query('SELECT is_searchable FROM seeker_profiles WHERE user_id = $1', [
    req.user.id,
  ]);
  res.json({ success: true, data: { visible: rows[0]?.is_searchable || false } });
});

candidates.put('/visibility', seeker, async (req, res) => {
  await query(
    `INSERT INTO seeker_profiles (user_id, is_searchable) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET is_searchable = $2`,
    [req.user.id, Boolean(req.body.visible)]
  );
  res.json({ success: true });
});

candidates.get('/', recruiter, async (req, res) => {
  const q = `%${String(req.query.q ?? '').trim()}%`;
  const location = `%${String(req.query.location ?? '').trim()}%`;

  const { rows } = await query(
    `SELECT u.id, u.full_name, p.headline, p.location, p.about,
       ARRAY(SELECT s.name FROM user_skills us JOIN skills s ON s.id = us.skill_id
         WHERE us.user_id = u.id ORDER BY s.name) AS skills,
       (SELECT json_agg(e ORDER BY e.start_date DESC) FROM educations e
            WHERE e.user_id = u.id) AS education,
       (SELECT json_agg(x ORDER BY x.start_date DESC) FROM experiences x
            WHERE x.user_id = u.id) AS experience
     FROM users u JOIN seeker_profiles p ON p.user_id = u.id
     WHERE p.is_searchable AND u.status = 'ACTIVE'
       AND COALESCE(p.location, '') ILIKE $2
       AND (u.full_name ILIKE $1 OR COALESCE(p.headline, '') ILIKE $1
         OR EXISTS (SELECT 1 FROM user_skills us JOIN skills s ON s.id = us.skill_id
           WHERE us.user_id = u.id AND s.name ILIKE $1))
     ORDER BY u.full_name LIMIT 50`,
    [q, location]
  );
  res.json({ success: true, data: rows });
});