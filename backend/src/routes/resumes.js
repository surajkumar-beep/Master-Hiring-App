import { Router } from 'express';
import crypto from 'node:crypto';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import { query, transaction } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { fail } from '../utils/otp.js';

export const resumes = Router();
resumes.use(requireUser('SEEKER'));

const bucket = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)
  .storage.from('resumes');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const TYPES = {
  pdf: { magic: '%PDF', mime: 'application/pdf' },
  docx: {
    magic: 'PK\u0003\u0004',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
};

const findOwn = async (req) => {
  const { rows } = await query('SELECT * FROM resumes WHERE id = $1 AND user_id = $2', [
    req.params.id,
    req.user.id,
  ]);
  if (!rows[0]) throw fail(404, 'Resume not found');
  return rows[0];
};

resumes.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT id, title, file_size, is_default, created_at FROM resumes
     WHERE user_id = $1 ORDER BY created_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

resumes.post('/', upload.single('file'), async (req, res) => {
  const file = req.file;
  const name = Buffer.from(file?.originalname || '', 'latin1').toString('utf8');
  const extension = name.split('.').pop().toLowerCase();
  const type = Object.hasOwn(TYPES, extension) ? TYPES[extension] : null;

  if (!file || !type || file.buffer.subarray(0, 4).toString('latin1') !== type.magic) {
    throw fail(400, 'Upload a PDF or DOCX file');
  }

  const count = await query('SELECT count(*)::int AS total FROM resumes WHERE user_id = $1', [
    req.user.id,
  ]);
  if (count.rows[0].total >= 5) throw fail(400, 'You can keep up to 5 resumes');

  const path = `${req.user.id}/${crypto.randomUUID()}.${extension}`;
  const { error } = await bucket.upload(path, file.buffer, { contentType: type.mime });
  if (error) {
    console.error(error);
    throw fail(502, 'Could not store the file');
  }

  await query(
    `INSERT INTO resumes (user_id, title, file_path, file_size, is_default)
     VALUES ($1, $2, $3, $4,
       NOT EXISTS (SELECT 1 FROM resumes WHERE user_id = $1 AND is_default))`,
    [req.user.id, name.slice(-255), path, file.size]
  );
  res.status(201).json({ success: true });
});

resumes.get('/:id/link', async (req, res) => {
  const resume = await findOwn(req);
  const { data, error } = await bucket.createSignedUrl(resume.file_path, 60, {
    download: resume.title,
  });
  if (error) throw fail(502, 'Could not get the file');
  res.json({ success: true, data: { url: data.signedUrl } });
});

resumes.put('/:id/default', async (req, res) => {
  const resume = await findOwn(req);
  await transaction(async (db) => {
    await db.query('UPDATE resumes SET is_default = false WHERE user_id = $1', [req.user.id]);
    await db.query('UPDATE resumes SET is_default = true WHERE id = $1', [resume.id]);
  });
  res.json({ success: true });
});

resumes.delete('/:id', async (req, res) => {
  const resume = await findOwn(req);
  const used = await query('SELECT 1 FROM applications WHERE resume_id = $1 LIMIT 1', [resume.id]);
  if (used.rowCount) {
    throw fail(409, 'This resume was sent with a job application, so it cannot be deleted');
  }
  const { error } = await bucket.remove([resume.file_path]);
  if (error) throw fail(502, 'Could not delete the file');

  await query('DELETE FROM resumes WHERE id = $1', [resume.id]);
  if (resume.is_default) {
    await query(
      `UPDATE resumes SET is_default = true WHERE id =
       (SELECT id FROM resumes WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1)`,
      [req.user.id]
    );
  }
  res.json({ success: true });
});