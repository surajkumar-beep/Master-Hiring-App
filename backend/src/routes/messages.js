import { Router } from 'express';
import { query } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { emit, isOnline } from '../utils/realtime.js';
import { notify } from '../utils/notify.js';
import { fail } from '../utils/otp.js';

export const messages = Router();
messages.use(requireUser('SEEKER', 'RECRUITER'));

const sides = (user) =>
  user.role === 'RECRUITER' ? ['recruiter_id', 'seeker_id'] : ['seeker_id', 'recruiter_id'];

const APPLIED = `SELECT a.seeker_id, j.recruiter_id FROM applications a
  JOIN jobs j ON j.id = a.job_id WHERE a.status <> 'WITHDRAWN'`;

const findOwn = async (req) => {
  const { rows } = await query(
    'SELECT * FROM conversations WHERE id = $1 AND $2 IN (recruiter_id, seeker_id)',
    [req.params.id, req.user.id]
  );
  if (!rows[0]) throw fail(404, 'Conversation not found');
  return rows[0];
};

messages.get('/contacts', async (req, res) => {
  const [mine, other] = sides(req.user);
  const { rows } = await query(
    `SELECT DISTINCT u.id, u.full_name FROM (${APPLIED}) x
     JOIN users u ON u.id = x.${other} WHERE x.${mine} = $1 ORDER BY u.full_name`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

messages.get('/conversations', async (req, res) => {
  const [mine, other] = sides(req.user);
  const { rows } = await query(
    `SELECT c.id, c.updated_at, u.id AS user_id, u.full_name,
       (SELECT body FROM messages WHERE conversation_id = c.id
        ORDER BY created_at DESC LIMIT 1) AS last_message,
       (SELECT count(*)::int FROM messages WHERE conversation_id = c.id
        AND sender_id <> $1 AND NOT is_read) AS unread
     FROM conversations c JOIN users u ON u.id = c.${other}
     WHERE c.${mine} = $1 ORDER BY c.updated_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

messages.post('/conversations', async (req, res) => {
  const [mine, other] = sides(req.user);
  const otherId = req.body.user_id;

  let allowed = await query(
    `SELECT 1 FROM (${APPLIED}) x WHERE x.${mine} = $1 AND x.${other} = $2 LIMIT 1`,
    [req.user.id, otherId]
  );
  if (!allowed.rowCount && req.user.role === 'RECRUITER') {
    allowed = await query(
      'SELECT 1 FROM seeker_profiles WHERE user_id = $1 AND is_searchable',
      [otherId]
    );
  }
  if (!allowed.rowCount) throw fail(403, 'You cannot message this person');

  const { rows } = await query(
    `INSERT INTO conversations (${mine}, ${other}) VALUES ($1, $2)
     ON CONFLICT (recruiter_id, seeker_id) DO UPDATE SET updated_at = now()
     RETURNING id`,
    [req.user.id, otherId]
  );
  res.json({ success: true, data: rows[0] });
});

messages.get('/conversations/:id', async (req, res) => {
  await findOwn(req);
  await query(
    'UPDATE messages SET is_read = true WHERE conversation_id = $1 AND sender_id <> $2',
    [req.params.id, req.user.id]
  );
  const { rows } = await query(
    `SELECT id, body, created_at, sender_id = $2 AS mine FROM messages
     WHERE conversation_id = $1 ORDER BY created_at`,
    [req.params.id, req.user.id]
  );
  res.json({ success: true, data: rows });
});

messages.post('/conversations/:id', async (req, res) => {
  const body = String(req.body.body ?? '').trim();
  if (!body) throw fail(400, 'Type a message first');
  if (body.length > 2000) throw fail(400, 'A message can have up to 2000 characters');

  const conversation = await findOwn(req);
  const otherId = conversation[sides(req.user)[1]];

  await query('INSERT INTO messages (conversation_id, sender_id, body) VALUES ($1, $2, $3)', [
    conversation.id,
    req.user.id,
    body,
  ]);
  await query('UPDATE conversations SET updated_at = now() WHERE id = $1', [conversation.id]);

  emit(otherId, 'message');
  notify(otherId, {
    title: 'New message',
    message: body.slice(0, 100),
    link: `/dashboard/messages?c=${conversation.id}`,
    email: !isOnline(otherId),
  }).catch((error) => console.error(error));

  res.status(201).json({ success: true });
});