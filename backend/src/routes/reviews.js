import { Router } from 'express';
import { query } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { fail } from '../utils/otp.js';

export const reviews = Router();
const anyone = requireUser('SEEKER', 'RECRUITER');
const seeker = requireUser('SEEKER');

const SUMMARY = `SELECT c.id, c.name, c.industry, c.location, c.website, c.description,
  c.logo_url, c.is_verified,
  (SELECT round(avg(rating), 1)::float FROM company_reviews
    WHERE company_id = c.id AND NOT is_hidden) AS rating,
  (SELECT count(*)::int FROM company_reviews
    WHERE company_id = c.id AND NOT is_hidden) AS total
  FROM companies c`;

reviews.get('/companies', anyone, async (req, res) => {
  const mine =
    req.user.role === 'RECRUITER'
      ? 'WHERE c.id = (SELECT company_id FROM recruiter_profiles WHERE user_id = $1)'
      : 'WHERE $1::uuid IS NOT NULL';
  const { rows } = await query(`${SUMMARY} ${mine} ORDER BY c.name`, [req.user.id]);
  res.json({ success: true, data: rows });
});

reviews.get('/companies/:id', anyone, async (req, res) => {
  const company = await query(`${SUMMARY} WHERE c.id = $1`, [req.params.id]);
  if (!company.rows[0]) throw fail(404, 'Company not found');

  const list = await query(
    `SELECT r.id, r.rating, r.review, r.created_at, u.full_name, r.user_id = $2 AS mine
     FROM company_reviews r JOIN users u ON u.id = r.user_id
     WHERE r.company_id = $1 AND NOT r.is_hidden ORDER BY r.created_at DESC`,
    [req.params.id, req.user.id]
  );
  const openJobs = await query(
    `SELECT id, title, location FROM jobs WHERE company_id = $1 AND status = 'PUBLISHED'
     AND deadline >= CURRENT_DATE AND deleted_at IS NULL ORDER BY published_at DESC`,
    [req.params.id]
  );
  res.json({
    success: true,
    data: { company: company.rows[0], reviews: list.rows, jobs: openJobs.rows },
  });
});

reviews.post('/companies/:id', seeker, async (req, res) => {
  const rating = Number(req.body.rating);
  const text = String(req.body.review ?? '').trim();
  if (![1, 2, 3, 4, 5].includes(rating)) throw fail(400, 'Choose a rating from 1 to 5');
  if (text.length < 10) throw fail(400, 'Write at least 10 characters in your review');

  const applied = await query(
    `SELECT 1 FROM applications a JOIN jobs j ON j.id = a.job_id
     WHERE a.seeker_id = $1 AND j.company_id = $2 LIMIT 1`,
    [req.user.id, req.params.id]
  );
  if (!applied.rowCount) {
    throw fail(403, 'You can review a company after applying to one of its jobs');
  }

  await query(
    `INSERT INTO company_reviews (company_id, user_id, rating, review)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (company_id, user_id) DO UPDATE SET rating = $3, review = $4`,
    [req.params.id, req.user.id, rating, text]
  );
  res.json({ success: true });
});

reviews.delete('/:id', seeker, async (req, res) => {
  await query('DELETE FROM company_reviews WHERE id = $1 AND user_id = $2 AND NOT is_hidden', [
    req.params.id,
    req.user.id,
  ]);
  res.json({ success: true });
});