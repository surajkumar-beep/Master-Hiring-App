import { Router } from 'express';
import { query, transaction } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { selectJobs } from '../utils/jobSql.js';
import { fail } from '../utils/otp.js';

export const manageJobs = Router();
manageJobs.use(requireUser('RECRUITER'));

const FIELDS = [
  'title', 'description', 'responsibilities', 'qualifications', 'location', 'work_mode',
  'job_type', 'salary_min', 'salary_max', 'experience_min', 'experience_max', 'deadline',
];

async function saveJob(req, res) {
  const experience = String(req.body.experience ?? '')
    .trim()
    .match(/^(\d{1,2})(?:\s*-\s*(\d{1,2}))?$/);
  if (!experience) throw fail(400, 'Experience must be like 0, 2 or 1-2');

  const min = Number(experience[1]);
  const max = Number(experience[2] ?? experience[1]);
  if (max < min) throw fail(400, 'In the experience range, write the smaller number first');

  const input = { ...req.body, experience_min: min, experience_max: max };
  const values = FIELDS.map((field) => String(input[field] ?? '').trim());
  const skills = [
    ...new Set(
      String(req.body.skills ?? '')
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean)
    ),
  ].slice(0, 15);

  if (values.some((value) => !value) || !skills.length) throw fail(400, 'Fill all the fields');

  await transaction(async (db) => {
    const company = await db.query(
      'SELECT company_id FROM recruiter_profiles WHERE user_id = $1',
      [req.user.id]
    );
    const companyId = company.rows[0]?.company_id;
    if (!companyId) throw fail(400, 'Create your company first');

    const category = await db.query(
      'SELECT id FROM job_categories WHERE name = $1 AND is_active',
      [req.body.category]
    );
    if (!category.rows[0]) throw fail(400, 'Choose an active category');

    let jobId = req.params.id;
    if (jobId) {
      const updates = FIELDS.map((field, i) => `${field} = $${i + 4}`).join(', ');
      const updated = await db.query(
        `UPDATE jobs SET category_id = $3, ${updates}
         WHERE id = $1 AND recruiter_id = $2 AND deleted_at IS NULL`,
        [jobId, req.user.id, category.rows[0].id, ...values]
      );
      if (!updated.rowCount) throw fail(404, 'Job not found');
      await db.query('DELETE FROM job_skills WHERE job_id = $1', [jobId]);
    } else {
      const marks = FIELDS.map((_, i) => `$${i + 4}`).join(', ');
      const created = await db.query(
        `INSERT INTO jobs (company_id, recruiter_id, category_id, ${FIELDS.join(', ')})
         VALUES ($1, $2, $3, ${marks}) RETURNING id`,
        [companyId, req.user.id, category.rows[0].id, ...values]
      );
      jobId = created.rows[0].id;
    }

    for (const name of skills) {
      const skill = await db.query(
        `INSERT INTO skills (name) VALUES ($1)
         ON CONFLICT (lower(name)) DO UPDATE SET name = skills.name RETURNING id`,
        [name]
      );
      await db.query(
        'INSERT INTO job_skills (job_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [jobId, skill.rows[0].id]
      );
    }
  });

  res.json({ success: true });
}

manageJobs.get('/', async (req, res) => {
  const { rows } = await query(
    `${selectJobs()} WHERE j.recruiter_id = $1 AND j.deleted_at IS NULL
     ORDER BY j.created_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

manageJobs.post('/', saveJob);
manageJobs.put('/:id', saveJob);

manageJobs.put('/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!['PUBLISHED', 'CLOSED'].includes(status)) throw fail(400, 'Invalid status');

  const { rowCount } = await query(
    `UPDATE jobs SET status = $3::varchar,
       published_at = CASE WHEN $3::varchar = 'PUBLISHED' THEN now() ELSE published_at END
     WHERE id = $1 AND recruiter_id = $2 AND deleted_at IS NULL
       AND ($3::varchar = 'CLOSED' OR deadline >= CURRENT_DATE)`,
    [req.params.id, req.user.id, status]
  );
  if (!rowCount) throw fail(400, 'Set a future deadline before publishing');
  res.json({ success: true });
});

manageJobs.delete('/:id', async (req, res) => {
  await query('UPDATE jobs SET deleted_at = now() WHERE id = $1 AND recruiter_id = $2', [
    req.params.id,
    req.user.id,
  ]);
  res.json({ success: true });
});