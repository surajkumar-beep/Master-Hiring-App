import { Router } from 'express';
import { query } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { fail } from '../utils/otp.js';

export const categories = Router();
const anyone = requireUser('SEEKER', 'RECRUITER', 'ADMIN');
const admin = requireUser('ADMIN');

categories.get('/', anyone, async (req, res) => {
  const { rows } = await query(
    'SELECT * FROM job_categories WHERE is_active OR $1 ORDER BY name',
    [req.user.role === 'ADMIN']
  );
  res.json({ success: true, data: rows });
});

categories.post('/', admin, async (req, res) => {
  const name = req.body.name?.trim();
  if (!name) throw fail(400, 'Enter a category name');
  await query('INSERT INTO job_categories (name) VALUES ($1)', [name]);
  res.status(201).json({ success: true });
});

categories.put('/:id', admin, async (req, res) => {
  const name = req.body.name?.trim();
  if (!name) throw fail(400, 'Enter a category name');
  await query('UPDATE job_categories SET name = $2, is_active = $3 WHERE id = $1', [
    req.params.id,
    name,
    Boolean(req.body.is_active),
  ]);
  res.json({ success: true });
});