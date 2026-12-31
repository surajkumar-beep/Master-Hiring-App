import { query } from '../config/db.js';
import { notify } from '../utils/notify.js';

const ID = '([0-9a-f-]{36})';

const applicationInfo = async (id) =>
  (
    await query(
      `SELECT a.seeker_id, j.recruiter_id, j.title FROM applications a
       JOIN jobs j ON j.id = a.job_id WHERE a.id = $1`,
      [id]
    )
  ).rows[0];

const toSeeker = async (applicationId, title, text, link) => {
  const info = await applicationInfo(applicationId);
  await notify(info.seeker_id, { title, message: `${info.title}: ${text}`, link });
};

const interviewSeeker = async (interviewId, title, text) => {
  const { rows } = await query('SELECT application_id FROM interviews WHERE id = $1', [
    interviewId,
  ]);
  await toSeeker(rows[0].application_id, title, text, '/dashboard/interviews');
};

const RULES = [
  [
    'POST',
    /^\/api\/applications$/,
    async (req) => {
      const { rows } = await query('SELECT recruiter_id, title FROM jobs WHERE id = $1', [
        req.body.job_id,
      ]);
      await notify(rows[0].recruiter_id, {
        title: 'New application',
        message: `A candidate applied for ${rows[0].title}`,
        link: '/dashboard/applications',
      });
    },
  ],
  [
    'PUT',
    new RegExp(`^/api/applications/${ID}/status$`),
    async (req, id) => {
      const status = req.body.status.replace('_', ' ').toLowerCase();
      await toSeeker(id, 'Application update', `your status is now ${status}`, '/dashboard/applications');
    },
  ],
  [
    'PUT',
    new RegExp(`^/api/applications/${ID}/withdraw$`),
    async (req, id) => {
      const info = await applicationInfo(id);
      await notify(info.recruiter_id, {
        title: 'Application withdrawn',
        message: `A candidate withdrew from ${info.title}`,
        link: '/dashboard/applications',
      });
    },
  ],
  [
    'POST',
    /^\/api\/interviews$/,
    (req) =>
      toSeeker(req.body.application_id, 'Interview scheduled', 'check the date and time', '/dashboard/interviews'),
  ],
  [
    'PUT',
    new RegExp(`^/api/interviews/${ID}$`),
    (req, id) => interviewSeeker(id, 'Interview rescheduled', 'check the new date and time'),
  ],
  [
    'PUT',
    new RegExp(`^/api/interviews/${ID}/status$`),
    (req, id) =>
      interviewSeeker(id, 'Interview update', `your interview is ${req.body.status.toLowerCase()}`),
  ],
  [
    'PUT',
    new RegExp(`^/api/manage-jobs/${ID}/status$`),
    async (req, id) => {
      if (req.body.status !== 'PUBLISHED') return;
      const { rows } = await query(
        `SELECT DISTINCT us.user_id, j.title FROM job_skills js
         JOIN user_skills us ON us.skill_id = js.skill_id
         JOIN jobs j ON j.id = js.job_id
         WHERE js.job_id = $1 LIMIT 100`,
        [id]
      );
      for (const row of rows) {
        await notify(row.user_id, {
          title: 'New job for you',
          message: `${row.title} matches your skills`,
          link: `/dashboard/find-jobs?job=${id}`,
          email: false,
        });
      }
    },
  ],
];

export function events(req, res, next) {
  res.on('finish', () => {
    if (res.statusCode >= 400) return;
    const path = req.originalUrl.split('?')[0];
    for (const [method, pattern, handle] of RULES) {
      const match = req.method === method && path.match(pattern);
      if (match) handle(req, match[1]).catch((error) => console.error(error));
    }
  });
  next();
}