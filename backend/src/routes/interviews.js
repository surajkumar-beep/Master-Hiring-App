import { Router } from 'express';
import { query, transaction } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { setStatus } from '../utils/applicationStatus.js';
import { fail } from '../utils/otp.js';

export const interviews = Router();

const recruiter = requireUser('RECRUITER');
const both = requireUser('SEEKER', 'RECRUITER');
const ACTIVE = "('SCHEDULED', 'RESCHEDULED')";

const OWNED = `application_id IN (SELECT a.id FROM applications a
  JOIN jobs j ON j.id = a.job_id WHERE j.recruiter_id = $2)`;

function details(body) {
  const when = new Date(body.scheduled_at);
  const link = String(body.meeting_link ?? '').trim();
  const venue = String(body.venue ?? '').trim();

  if (Number.isNaN(when.getTime())) throw fail(400, 'Choose the interview date and time');
  if (when <= new Date()) throw fail(400, 'The interview must be at a future date and time');
  if (!['Online', 'In person', 'Phone'].includes(body.mode)) throw fail(400, 'Choose a mode');
  if (body.mode === 'Online' && !/^https?:\/\//i.test(link)) {
    throw fail(400, 'Add the meeting link for an online interview');
  }
  if (body.mode === 'In person' && !venue) throw fail(400, 'Add the venue');

  return [
    when,
    body.mode,
    body.mode === 'Online' ? link : null,
    body.mode === 'In person' ? venue : null,
    String(body.notes ?? '').trim() || null,
  ];
}

interviews.get('/', both, async (req, res) => {
  const column = req.user.role === 'RECRUITER' ? 'j.recruiter_id' : 'a.seeker_id';
  const { rows } = await query(
    `SELECT i.*, j.title AS job_title, c.name AS company, u.full_name, u.email
     FROM interviews i
     JOIN applications a ON a.id = i.application_id
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN users u ON u.id = a.seeker_id
     WHERE ${column} = $1 ORDER BY i.scheduled_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, data: rows });
});

interviews.post('/', recruiter, async (req, res) => {
  const values = details(req.body);

  await transaction(async (db) => {
    const { rows } = await db.query(
      `SELECT a.id, a.status FROM applications a JOIN jobs j ON j.id = a.job_id
       WHERE a.id = $1 AND j.recruiter_id = $2 FOR UPDATE OF a`,
      [req.body.application_id, req.user.id]
    );
    if (!['SHORTLISTED', 'INTERVIEW'].includes(rows[0]?.status)) {
      throw fail(400, 'Shortlist the candidate before scheduling an interview');
    }

    const active = await db.query(
      `SELECT 1 FROM interviews WHERE application_id = $1 AND status IN ${ACTIVE}`,
      [rows[0].id]
    );
    if (active.rowCount) {
      throw fail(409, 'This candidate already has an interview. Reschedule it instead');
    }

    await db.query(
      `INSERT INTO interviews (application_id, scheduled_at, mode, meeting_link, venue, notes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [rows[0].id, ...values]
    );
    if (rows[0].status !== 'INTERVIEW') {
      await setStatus(db, rows[0].id, 'INTERVIEW', req.user.id);
    }
  });

  res.status(201).json({ success: true });
});

interviews.put('/:id', recruiter, async (req, res) => {
  const { rowCount } = await query(
    `UPDATE interviews SET scheduled_at = $3, mode = $4, meeting_link = $5, venue = $6,
       notes = $7, status = 'RESCHEDULED'
     WHERE id = $1 AND status IN ${ACTIVE} AND ${OWNED}`,
    [req.params.id, req.user.id, ...details(req.body)]
  );
  if (!rowCount) throw fail(400, 'This interview can no longer be rescheduled');
  res.json({ success: true });
});

interviews.put('/:id/status', recruiter, async (req, res) => {
  const { status } = req.body;
  if (!['COMPLETED', 'CANCELLED'].includes(status)) throw fail(400, 'Invalid status');

  const { rowCount } = await query(
    `UPDATE interviews SET status = $3::varchar
     WHERE id = $1 AND status IN ${ACTIVE} AND ${OWNED}
       AND ($3::varchar = 'CANCELLED' OR scheduled_at <= now())`,
    [req.params.id, req.user.id, status]
  );
  if (!rowCount) {
    throw fail(400, 'You can mark an interview completed only after its scheduled time');
  }
  res.json({ success: true });
});