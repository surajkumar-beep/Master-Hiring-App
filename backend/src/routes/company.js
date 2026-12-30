import { Router } from 'express';
import crypto from 'node:crypto';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import { query, transaction } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { fail } from '../utils/otp.js';

export const company = Router();
company.use(requireUser('RECRUITER'));

const bucket = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)
  .storage.from('logos');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const FIELDS = ['name', 'industry', 'location', 'size', 'website', 'description'];
const RECRUITER = ['designation', 'department', 'phone'];

const clean = (body, fields) =>
  fields.map((field) => {
    const value = String(body[field] ?? '').trim();
    if (!value) throw fail(400, `The ${field} field is required`);
    return value;
  });

const imageType = (buffer) => {
  if (buffer.subarray(0, 3).toString('hex') === 'ffd8ff') return ['jpg', 'image/jpeg'];
  if (buffer.subarray(0, 4).toString('hex') === '89504e47') return ['png', 'image/png'];
  if (
    buffer.toString('latin1', 0, 4) === 'RIFF' &&
    buffer.toString('latin1', 8, 12) === 'WEBP'
  ) {
    return ['webp', 'image/webp'];
  }
  return null;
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

company.post('/logo', upload.single('logo'), async (req, res) => {
  const { rows } = await query(
    `SELECT c.id, c.logo_url FROM recruiter_profiles r
     JOIN companies c ON c.id = r.company_id WHERE r.user_id = $1`,
    [req.user.id]
  );
  if (!rows[0]) throw fail(400, 'Save the company details before uploading a logo');

  const type = req.file && imageType(req.file.buffer);
  if (!type) throw fail(400, 'The logo must be a JPG, PNG or WEBP image');

  const path = `${rows[0].id}/${crypto.randomUUID()}.${type[0]}`;
  const { error } = await bucket.upload(path, req.file.buffer, { contentType: type[1] });
  if (error) {
    console.error(error);
    throw fail(502, 'Could not upload the logo. Check that the logos bucket exists');
  }

  const url = bucket.getPublicUrl(path).data.publicUrl;
  await query('UPDATE companies SET logo_url = $2 WHERE id = $1', [rows[0].id, url]);

  const oldPath = rows[0].logo_url?.split('/object/public/logos/')[1];
  if (oldPath) await bucket.remove([oldPath]);

  res.json({ success: true });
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
  if (!/^https?:\/\//i.test(values[FIELDS.indexOf('website')])) {
    throw fail(400, 'The website must start with http:// or https://');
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