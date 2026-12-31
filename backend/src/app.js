import express from 'express';
import cors from 'cors';
import { query } from './config/db.js';
import { auth } from './routes/auth.js';
import { profile } from './routes/profile.js';
import { company } from './routes/company.js';
import { resumes } from './routes/resumes.js';
import { categories } from './routes/categories.js';
import { manageJobs } from './routes/manageJobs.js';
import { jobs } from './routes/jobs.js';
import { applications } from './routes/applications.js';
import { interviews } from './routes/interviews.js';
import { events } from './middleware/events.js';
import { notifications } from './routes/notifications.js';
import { messages } from './routes/messages.js';
import { candidates } from './routes/candidates.js';
import { reviews } from './routes/reviews.js';
import { reports } from './routes/reports.js';
export const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use(events);
app.use('/api/auth', auth);
app.use('/api/profile', profile);
app.use('/api/company', company);
app.use('/api/resumes', resumes);
app.use('/api/categories', categories);
app.use('/api/manage-jobs', manageJobs);
app.use('/api/jobs', jobs);
app.use('/api/applications', applications);
app.use('/api/interviews', interviews);
app.use('/api/notifications', notifications);
app.use('/api/messages', messages);
app.use('/api/candidates', candidates);
app.use('/api/reviews', reviews);
app.use('/api/reports', reports);
app.get('/api/health', async (req, res) => {
  const { rows } = await query('SELECT current_database() AS database');
  res.json({ success: true, data: rows[0] });
});

app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'This feature was not found on the server' });
});

const DATABASE_ERRORS = {
  22001: [400, 'One of the values is too long'],
  22003: [400, 'One of the numbers is too large'],
  22007: [400, 'Enter a valid date'],
  22008: [400, 'Enter a valid date'],
  '22P02': [400, 'One of the values has the wrong format'],
  23502: [400, 'A required value is missing'],
  23503: [409, 'This item is linked to other records'],
  23505: [409, 'This already exists'],
  23514: [400, 'A value is outside the allowed range. Check salary, experience and choices'],
};

app.use((error, req, res, next) => {
  let status = error.status;
  let message = error.message;

  if (DATABASE_ERRORS[error.code]) {
    [status, message] = DATABASE_ERRORS[error.code];
    if (error.constraint === 'companies_name_unique') {
      message = 'A company with this name already exists';
    }
    if (error.constraint === 'job_categories_name_unique') {
      message = 'This category already exists';
    }
  } else if (error.name === 'MulterError') {
    status = 400;
    message = 'The file must be 5 MB or smaller';
  }

  if (!status) console.error(error);
  res.status(status || 500).json({
    success: false,
    message: status ? message : 'Something went wrong on the server. Check the backend terminal',
  });
});