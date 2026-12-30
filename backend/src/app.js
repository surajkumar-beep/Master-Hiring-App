import express from 'express';
import cors from 'cors';
import { query } from './config/db.js';
import { auth } from './routes/auth.js';
import { profile } from './routes/profile.js';
import { company } from './routes/company.js';
import { resumes } from './routes/resumes.js';
export const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use('/api/auth', auth);
app.use('/api/profile', profile);
app.use('/api/company', company);
app.use('/api/resumes', resumes);
app.get('/api/health', async (req, res) => {
  const { rows } = await query('SELECT current_database() AS database');
  res.json({ success: true, data: rows[0] });
});

app.use((error, req, res, next) => {
  const badInput = ['22001', '22003', '22007', '22008', '22P02', '23502', '23514'];
  let status = error.status;
  let message = error.message;

  if (badInput.includes(error.code)) {
    status = 400;
    message = 'Check the values you entered';
  } else if (error.code === '23505') {
    status = 409;
    message = 'This already exists';
  } else if (error.name === 'MulterError') {
    status = 400;
    message = 'The file must be 5 MB or smaller';
  }

  if (!status) console.error(error);
  res.status(status || 500).json({
    success: false,
    message: status ? message : 'Something went wrong on the server',
  });
});