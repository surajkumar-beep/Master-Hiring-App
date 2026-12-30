import { Router } from 'express';
import { query } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { fail } from '../utils/otp.js';

export const profile = Router();
profile.use(requireUser('SEEKER'));

const DETAILS = ['phone', 'headline', 'location', 'about', 'portfolio_url', 'linkedin_url', 'github_url'];

const SECTIONS = {
  educations: ['institute', 'degree', 'field', 'start_date', 'end_date', 'grade'],
  experiences: ['company_name', 'title', 'start_date', 'end_date', 'description'],
  certifications: ['name', 'issuer', 'issued_on', 'url'],
};

const pick = (body, fields) => fields.map((field) => body[field] || null);
const marks = (fields, from) => fields.map((_, i) => `$${i + from}`).join(', ');

const columnsOf = (section) => {
  if (!Object.hasOwn(SECTIONS, section)) throw fail(404, 'Not found');
  return SECTIONS[section];
};

profile.get('/', async (req, res) => {
  const list = async (sql) => (await query(sql, [req.user.id])).rows;
  const [details, educations, experiences, certifications, skills] = await Promise.all([
    list('SELECT * FROM seeker_profiles WHERE user_id = $1'),
    list('SELECT * FROM educations WHERE user_id = $1 ORDER BY created_at DESC'),
    list('SELECT * FROM experiences WHERE user_id = $1 ORDER BY created_at DESC'),
    list('SELECT * FROM certifications WHERE user_id = $1 ORDER BY created_at DESC'),
    list(`SELECT s.id, s.name, u.level FROM user_skills u
          JOIN skills s ON s.id = u.skill_id
          WHERE u.user_id = $1 ORDER BY s.name`),
  ]);
  res.json({
    success: true,
    data: { details: details[0] || {}, educations, experiences, certifications, skills },
  });
});

profile.put('/details', async (req, res) => {
  const updates = DETAILS.map((field) => `${field} = EXCLUDED.${field}`).join(', ');
  await query(
    `INSERT INTO seeker_profiles (user_id, ${DETAILS.join(', ')})
     VALUES ($1, ${marks(DETAILS, 2)})
     ON CONFLICT (user_id) DO UPDATE SET ${updates}, updated_at = now()`,
    [req.user.id, ...pick(req.body, DETAILS)]
  );
  res.json({ success: true });
});

profile.post('/skills', async (req, res) => {
  const name = req.body.name?.trim();
  if (!name) throw fail(400, 'Enter a skill');
  const { rows } = await query(
    `INSERT INTO skills (name) VALUES ($1)
     ON CONFLICT (lower(name)) DO UPDATE SET name = skills.name
     RETURNING id`,
    [name]
  );
  await query(
    `INSERT INTO user_skills (user_id, skill_id, level) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, skill_id) DO UPDATE SET level = $3`,
    [req.user.id, rows[0].id, req.body.level || 'Beginner']
  );
  res.json({ success: true });
});

profile.delete('/skills/:id', async (req, res) => {
  await query('DELETE FROM user_skills WHERE user_id = $1 AND skill_id = $2', [
    req.user.id,
    req.params.id,
  ]);
  res.json({ success: true });
});

profile.post('/:section', async (req, res) => {
  const fields = columnsOf(req.params.section);
  await query(
    `INSERT INTO ${req.params.section} (user_id, ${fields.join(', ')})
     VALUES ($1, ${marks(fields, 2)})`,
    [req.user.id, ...pick(req.body, fields)]
  );
  res.status(201).json({ success: true });
});

profile.put('/:section/:id', async (req, res) => {
  const fields = columnsOf(req.params.section);
  const updates = fields.map((field, i) => `${field} = $${i + 3}`).join(', ');
  await query(`UPDATE ${req.params.section} SET ${updates} WHERE id = $1 AND user_id = $2`, [
    req.params.id,
    req.user.id,
    ...pick(req.body, fields),
  ]);
  res.json({ success: true });
});

profile.delete('/:section/:id', async (req, res) => {
  columnsOf(req.params.section);
  await query(`DELETE FROM ${req.params.section} WHERE id = $1 AND user_id = $2`, [
    req.params.id,
    req.user.id,
  ]);
  res.json({ success: true });
});