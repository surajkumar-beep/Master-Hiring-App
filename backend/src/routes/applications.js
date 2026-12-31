import { Router } from 'express';
import { createClient } from '@supabase/supabase-js';
import { query, transaction } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { NEXT, setStatus, closeInterviews } from '../utils/applicationStatus.js';
import { fail } from '../utils/otp.js';

export const applications = Router();

const seeker = requireUser('SEEKER');
const recruiter = requireUser('RECRUITER');
const both = requireUser('SEEKER', 'RECRUITER');

const bucket = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)
  .storage.from('resumes');

const CANDIDATE = `,
  p.phone, p.headline, p.location, p.about,
  p.portfolio_url, p.linkedin_url, p.github_url,
  ARRAY(SELECT s.name FROM user_skills us JOIN skills s ON s.id = us.skill_id
    WHERE us.user_id = a.seeker_id ORDER BY s.name) AS skills,
  (SELECT json_agg(e ORDER BY e.start_date DESC) FROM educations e
    WHERE e.user_id = a.seeker_id) AS education,
  (SELECT json_agg(x ORDER BY x.start_date DESC) FROM experiences x
    WHERE x.user_id = a.seeker_id) AS experience,
  (SELECT json_agg(c2 ORDER BY c2.issued_on DESC) FROM certifications c2
    WHERE c2.user_id = a.seeker_id) AS certificates`;

applications.get('/', both, async (req, res) => {
  const isRecruiter = req.user.role === 'RECRUITER';
  const { rows } = await query(
    `SELECT a.id, a.job_id, a.status, a.created_at, j.title AS job_title,
       c.name AS company, u.full_name, u.email, r.title AS resume_title,
       (SELECT json_agg(json_build_object('status', h.status, 'at', h.created_at)
          ORDER BY h.created_at)
        FROM application_status_history h WHERE h.application_id = a.id) AS history
       ${isRecruiter ? CANDIDATE : ''}
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN users u ON u.id = a.seeker_id
     JOIN resumes r ON r.id = a.resume_id
     LEFT JOIN seeker_profiles p ON p.user_id = a.seeker_id
     WHERE ${isRecruiter ? 'j.recruiter_id' : 'a.seeker_id'} = $1
     ORDER BY a.created_at DESC`,
    [req.user.id]
  );

  const data = rows.map((row) => {
    if (!isRecruiter) return row;
    if (row.status === 'WITHDRAWN') {
      const { id, job_id, status, created_at, job_title, full_name, history } = row;
      return { id, job_id, status, created_at, job_title, full_name, history, next: [] };
    }
    return { ...row, next: NEXT[row.status] || [] };
  });

  res.json({ success: true, data });
});

applications.post('/', seeker, async (req, res) => {
  const { job_id, resume_id } = req.body;
  if (!resume_id) throw fail(400, 'Choose a resume');

  await transaction(async (db) => {
    const resume = await db.query('SELECT id FROM resumes WHERE id = $1 AND user_id = $2', [
      resume_id,
      req.user.id,
    ]);
    if (!resume.rows[0]) throw fail(400, 'This resume was not found');

    const job = await db.query(
      `SELECT id FROM jobs WHERE id = $1 AND status = 'PUBLISHED'
       AND deadline >= CURRENT_DATE AND deleted_at IS NULL`,
      [job_id]
    );
    if (!job.rows[0]) throw fail(400, 'This job is no longer accepting applications');

    const { rows } = await db.query(
      `INSERT INTO applications (job_id, seeker_id, resume_id) VALUES ($1, $2, $3)
       ON CONFLICT (job_id, seeker_id) DO UPDATE
         SET resume_id = $3, status = 'APPLIED', created_at = now()
         WHERE applications.status = 'WITHDRAWN'
       RETURNING id`,
      [job_id, req.user.id, resume_id]
    );
    if (!rows[0]) throw fail(409, 'You have already applied for this job');
    await setStatus(db, rows[0].id, 'APPLIED', req.user.id);
  });

  res.status(201).json({ success: true });
});

applications.put('/:id/withdraw', seeker, async (req, res) => {
  await transaction(async (db) => {
    const { rows } = await db.query(
      'SELECT status FROM applications WHERE id = $1 AND seeker_id = $2 FOR UPDATE',
      [req.params.id, req.user.id]
    );
    if (!rows[0]) throw fail(404, 'Application not found');
    if (!NEXT[rows[0].status]) throw fail(400, 'This application can no longer be withdrawn');

    await setStatus(db, req.params.id, 'WITHDRAWN', req.user.id);
    await closeInterviews(db, req.params.id, 'CANCELLED');
  });
  res.json({ success: true });
});

applications.put('/:id/status', recruiter, async (req, res) => {
  const { status } = req.body;

  await transaction(async (db) => {
    const { rows } = await db.query(
      `SELECT a.status FROM applications a JOIN jobs j ON j.id = a.job_id
       WHERE a.id = $1 AND j.recruiter_id = $2 FOR UPDATE OF a`,
      [req.params.id, req.user.id]
    );
    if (!rows[0]) throw fail(404, 'Application not found');
    if (!NEXT[rows[0].status]?.includes(status)) {
      throw fail(400, 'This status change is not allowed. Refresh the page');
    }

    await setStatus(db, req.params.id, status, req.user.id);
    if (status === 'REJECTED') await closeInterviews(db, req.params.id, 'CANCELLED');
    if (status === 'SELECTED') await closeInterviews(db, req.params.id, 'COMPLETED');
  });
  res.json({ success: true });
});

applications.get('/:id/resume', recruiter, async (req, res) => {
  const { rows } = await query(
    `SELECT r.file_path, r.title FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN resumes r ON r.id = a.resume_id
     WHERE a.id = $1 AND j.recruiter_id = $2 AND a.status <> 'WITHDRAWN'`,
    [req.params.id, req.user.id]
  );
  if (!rows[0]) throw fail(404, 'Resume not available');

  const { data, error } = await bucket.createSignedUrl(rows[0].file_path, 60, {
    download: rows[0].title,
  });
  if (error) throw fail(502, 'Could not get the resume');
  res.json({ success: true, data: { url: data.signedUrl } });
});