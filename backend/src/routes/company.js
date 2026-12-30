import { Router } from 'express';
import { query, transaction } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { fail } from '../utils/otp.js';

export const company = Router();
company.use(requireUser('RECRUITER'));

const FIELDS = ['name', 'industry', 'location', 'size', 'website', 'logo_url', 'description'];
const RECRUITER = ['designation', 'department', 'phone'];

const clean = (body, fields) => {
  const values = fields.map((field) => String(body[field] ?? '').trim());
  if (values.some((value) => !value)) throw fail(400, 'Fill all the fields');
  return values;
};

company.get('/', async (req, res) => {
  const recruiter = (
    await query('SELECT * FROM recruiter_profiles WHERE user_id = $1', [req.user.id])
  ).rows[0] || {};
  const found = (
    await query('SELECT * FROM companies WHERE id = $1', [recruiter.company_id])
  ).rows[0];
  res.json({ success: true, data: { recruiter, company: found || {} } });
});

company.put('/recruiter', async (req, res) => {
  await query(
    `INSERT INTO recruiter_profiles (user_id, designation, department, phone)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id) DO UPDATE SET designation = $2, department = $3, phone = $4`,
    [req.user.id, ...clean(req.body, RECRUITER)]
  );
  res.json({ success: true });
});

company.put('/', async (req, res) => {
  const values = clean(req.body, FIELDS);
  const links = [values[FIELDS.indexOf('website')], values[FIELDS.indexOf('logo_url')]];
  if (!links.every((link) => /^https?:\/\//i.test(link))) {
    throw fail(400, 'Links must start with http:// or https://');
  }

  await transaction(async (db) => {
    await db.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [req.user.id]);
    const { rows } = await db.query(
      'SELECT company_id FROM recruiter_profiles WHERE user_id = $1',
      [req.user.id]
    );

    if (rows[0]?.company_id) {
      const updates = FIELDS.map((field, i) => `${field} = $${i + 2}`).join(', ');
      await db.query(`UPDATE companies SET ${updates} WHERE id = $1`, [
        rows[0].company_id,
        ...values,
      ]);
      return;
    }

    const marks = FIELDS.map((_, i) => `$${i + 1}`).join(', ');
    const created = await db.query(
      `INSERT INTO companies (${FIELDS.join(', ')}) VALUES (${marks}) RETURNING id`,
      values
    );
    await db.query(
      `INSERT INTO recruiter_profiles (user_id, company_id) VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE SET company_id = $2`,
      [req.user.id, created.rows[0].id]
    );
  });

  res.json({ success: true });
});