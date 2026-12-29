import express from 'express';
import cors from 'cors';
import { query } from './config/db.js';
import { auth } from './routes/auth.js';

export const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use('/api/auth', auth);

app.get('/api/health', async (req, res) => {
  const { rows } = await query('SELECT current_database() AS database');
  res.json({ success: true, data: rows[0] });
});

app.use((error, req, res, next) => {
  if (!error.status) console.error(error);
  res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : 'Something went wrong on the server',
  });
});