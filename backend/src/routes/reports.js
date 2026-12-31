import { Router } from 'express';
import { query } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { fail } from '../utils/otp.js';

export const reports = Router();
const anyone = requireUser('SEEKER', 'RECRUITER');
const admin = requireUser('ADMIN');

reports.post('/', anyone, async (req, res) => {
  const { review_id = null, job_id = null } = req.body;
  const reason = String(req.body.reason ?? '').trim();
  if (reason.length < 5 || reason.length > 500) {
    throw fail(400, 'Write a reason between 5 and 500 characters');
  }
  if (!review_id === !job_id) throw fail(400, 'Choose what to report');

  await query(
    `INSERT INTO reports (reporter_id, review_id, job_id, reason) VALUES ($1, $2, $3, $4)
     ON CONFLICT DO NOTHING`,
    [req.user.id, review_id, job_id, reason]
  );
  res.status(201).json({ success: true });
});

reports.get('/', admin, async (req, res) => {
  const { rows } = await query(
    `SELECT p.id, p.reason, p.created_at, u.full_name AS reporter,
       CASE WHEN p.job_id IS NULL THEN 'Review' ELSE 'Job' END AS type,
       COALESCE(j.title, r.review) AS content
     FROM reports p JOIN users u ON u.id = p.reporter_id
     LEFT JOIN jobs j ON j.id = p.job_id
     LEFT JOIN company_reviews r ON r.id = p.review_id
     WHERE p.status = 'OPEN' ORDER BY p.created_at`
  );
  res.json({ success: true, data: rows });
});

reports.put('/:id', admin, async (req, res) => {
  const remove = req.body.action === 'REMOVE';
  const { rows } = await query(
    `UPDATE reports SET status = $2 WHERE id = $1 AND status = 'OPEN' RETURNING *`,
    [req.params.id, remove ? 'REMOVED' : 'DISMISSED']
  );
  if (!rows[0]) throw fail(404, 'This report is already handled');

  if (remove && rows[0].job_id) {
    await query('UPDATE jobs SET deleted_at = now() WHERE id = $1', [rows[0].job_id]);
  }
  if (remove && rows[0].review_id) {
    await query('UPDATE company_reviews SET is_hidden = true WHERE id = $1', [rows[0].review_id]);
  }
  res.json({ success: true });
});