import { Router } from 'express';
import { query } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { selectJobs } from '../utils/jobSql.js';
import { fail } from '../utils/otp.js';

export const jobs = Router();
jobs.use(requireUser('SEEKER'));

const OPEN = "j.status = 'PUBLISHED' AND j.deadline >= CURRENT_DATE";
const SAVED = 'EXISTS (SELECT 1 FROM saved_jobs sj WHERE sj.job_id = j.id AND sj.user_id = $1) AS saved';

jobs.get('/', async (req, res) => {
  const params = [req.user.id];
  const add = (value) => `$${params.push(value)}`;
  const where = [OPEN, 'j.deleted_at IS NULL'];
  const text = (name) => String(req.query[name] ?? '').trim();
  const number = (name) => (/^\d{1,9}$/.test(text(name)) ? Number(text(name)) : null);
  let rank = '0';

  if (text('q')) {
    const exact = add(text('q'));
    const like = add(`%${text('q')}%`);
    const vector = "to_tsvector('english', j.title || ' ' || j.description)";
    const search = `websearch_to_tsquery('english', ${exact})`;
    where.push(`(${vector} @@ ${search} OR j.title ILIKE ${like} OR c.name ILIKE ${like}
      OR EXISTS (SELECT 1 FROM job_skills js JOIN skills s ON s.id = js.skill_id
        WHERE js.job_id = j.id AND s.name ILIKE ${like}))`);
    rank = `ts_rank(${vector}, ${search}) + (j.title ILIKE ${like})::int`;
  }

  if (text('location')) where.push(`j.location ILIKE ${add(`%${text('location')}%`)}`);
  if (text('category')) where.push(`cat.name = ${add(text('category'))}`);
  if (text('work_mode')) where.push(`j.work_mode = ${add(text('work_mode'))}`);
  if (text('job_type')) where.push(`j.job_type = ${add(text('job_type'))}`);
  if (number('salary') !== null) where.push(`j.salary_max >= ${add(number('salary'))}`);
  if (number('experience') !== null) where.push(`j.experience_min <= ${add(number('experience'))}`);
  if (number('days') !== null) {
    where.push(`j.published_at >= now() - make_interval(days => ${add(number('days'))})`);
  }

  const orders = {
    relevance: `${rank} DESC, j.published_at DESC`,
    salary: 'j.salary_max DESC, j.published_at DESC',
    latest: 'j.published_at DESC',
  };
  const order = Object.hasOwn(orders, text('sort')) ? orders[text('sort')] : orders.latest;
  const page = Math.max(1, number('page') || 1);

  const { rows } = await query(
    `${selectJobs(`, ${SAVED}, count(*) OVER()::int AS total`)}
     WHERE ${where.join(' AND ')}
     ORDER BY ${order}
     LIMIT 10 OFFSET ${add((page - 1) * 10)}`,
    params
  );
  res.json({ success: true, data: { jobs: rows, total: rows[0]?.total || 0, page } });
});

jobs.get('/saved', async (req, res) => {
  const { rows } = await query(
    `${selectJobs(', true AS saved')}
     JOIN saved_jobs mine ON mine.job_id = j.id AND mine.user_id = $1
     WHERE j.deleted_at IS NULL ORDER BY mine.created_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

jobs.get('/:id', async (req, res) => {
  const { rows } = await query(
    `${selectJobs(`, ${SAVED}`)}
     WHERE j.id = $2 AND j.deleted_at IS NULL AND ((${OPEN}) OR EXISTS
       (SELECT 1 FROM saved_jobs x WHERE x.job_id = j.id AND x.user_id = $1))`,
    [req.user.id, req.params.id]
  );
  if (!rows[0]) throw fail(404, 'Job not found');
  res.json({ success: true, data: rows[0] });
});

jobs.post('/:id/save', async (req, res) => {
  await query(
    `INSERT INTO saved_jobs (user_id, job_id)
     SELECT $1, j.id FROM jobs j WHERE j.id = $2 AND j.deleted_at IS NULL AND ${OPEN}
     ON CONFLICT DO NOTHING`,
    [req.user.id, req.params.id]
  );
  res.json({ success: true });
});

jobs.delete('/:id/save', async (req, res) => {
  await query('DELETE FROM saved_jobs WHERE user_id = $1 AND job_id = $2', [
    req.user.id,
    req.params.id,
  ]);
  res.json({ success: true });
});