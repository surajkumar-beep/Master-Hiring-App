import { Router } from 'express';
import { query } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { emit } from '../utils/realtime.js';

export const notifications = Router();
notifications.use(requireUser('SEEKER', 'RECRUITER', 'ADMIN'));

notifications.get('/', async (req, res) => {
  const items = await query(
    'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
    [req.user.id]
  );
  const count = await query(
    'SELECT count(*)::int AS unread FROM notifications WHERE user_id = $1 AND NOT is_read',
    [req.user.id]
  );
  const user = await query('SELECT email_notifications FROM users WHERE id = $1', [req.user.id]);
  res.json({
    success: true,
    data: {
      items: items.rows,
      unread: count.rows[0].unread,
      email: user.rows[0].email_notifications,
    },
  });
});

notifications.put('/read', async (req, res) => {
  await query(
    `UPDATE notifications SET is_read = true
     WHERE user_id = $1 AND ($2::uuid IS NULL OR id = $2::uuid)`,
    [req.user.id, req.body.id || null]
  );
  emit(req.user.id, 'notification');
  res.json({ success: true });
});

notifications.put('/settings', async (req, res) => {
  await query('UPDATE users SET email_notifications = $2 WHERE id = $1', [
    req.user.id,
    Boolean(req.body.email),
  ]);
  res.json({ success: true });
});