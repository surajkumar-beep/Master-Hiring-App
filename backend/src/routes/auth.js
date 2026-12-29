import { Router } from 'express';
import { query } from '../config/db.js';
import { adminAuth } from '../config/firebase.js';
import { sendOtp, verifyOtp, fail } from '../utils/otp.js';

export const auth = Router();

const ROLES = ['SEEKER', 'RECRUITER'];
const STRONG = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/;
const NOT_REGISTERED = 'This email is not registered with Master Hiring';

const clean = (email) => String(email || '').trim().toLowerCase();

const findFirebaseUser = (email) =>
  adminAuth.getUserByEmail(email).catch((error) => {
    if (error.code === 'auth/user-not-found') return null;
    throw error;
  });

async function findRegisteredUser(email) {
  const { rows } = await query(
    "SELECT id FROM users WHERE email = $1 AND status = 'ACTIVE'",
    [email]
  );
  return rows[0] ? findFirebaseUser(email) : null;
}

async function requireToken(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    req.token = await adminAuth.verifyIdToken(token);
  } catch {
    throw fail(401, 'Please sign in again');
  }
  if (!req.token.email_verified) throw fail(403, 'Email is not verified');
  next();
}

const saveUser = (uid, email, name, role) =>
  query(
    `INSERT INTO users (firebase_uid, email, full_name, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET firebase_uid = $1, updated_at = now()
     RETURNING id, email, full_name, role, status`,
    [uid, email, name, role]
  );

auth.post('/register/send-otp', async (req, res) => {
  const email = clean(req.body.email);
  if (!email.includes('@')) throw fail(400, 'Enter a valid email');
  if (await findFirebaseUser(email)) throw fail(409, 'User already present');
  await sendOtp(email, 'REGISTER');
  res.json({ success: true });
});

auth.post('/register', async (req, res) => {
  const { name, password, role, otp } = req.body;
  const email = clean(req.body.email);

  if (!name?.trim() || !STRONG.test(password || '') || !ROLES.includes(role)) {
    throw fail(400, 'Fill all fields with a strong password');
  }
  if (await findFirebaseUser(email)) throw fail(409, 'User already present');

  await verifyOtp(email, 'REGISTER', otp);

  const user = await adminAuth.createUser({
    email,
    password,
    displayName: name.trim(),
    emailVerified: true,
  });

  try {
    await saveUser(user.uid, email, name.trim(), role);
  } catch (error) {
    await adminAuth.deleteUser(user.uid);
    throw error;
  }

  res.status(201).json({ success: true });
});

auth.post('/forgot/send-otp', async (req, res) => {
  const email = clean(req.body.email);
  if (!(await findRegisteredUser(email))) throw fail(404, NOT_REGISTERED);
  await sendOtp(email, 'RESET');
  res.json({ success: true });
});

auth.post('/forgot/reset', async (req, res) => {
  const { otp, password } = req.body;
  const email = clean(req.body.email);

  if (!STRONG.test(password || '')) throw fail(400, 'Password is too weak');

  const user = await findRegisteredUser(email);
  if (!user) throw fail(404, NOT_REGISTERED);

  await verifyOtp(email, 'RESET', otp);
  await adminAuth.updateUser(user.uid, { password, emailVerified: true });
  res.json({ success: true });
});

auth.get('/me', requireToken, async (req, res) => {
  const { rows } = await query(
    'SELECT id, email, full_name, role, status FROM users WHERE firebase_uid = $1',
    [req.token.uid]
  );
  if (rows[0]?.status === 'BLOCKED') throw fail(403, 'This account is blocked');
  res.json({ success: true, data: rows[0] || null });
});

auth.post('/complete-profile', requireToken, async (req, res) => {
  const { role } = req.body;
  if (!ROLES.includes(role)) throw fail(400, 'Choose a role');
  const { uid, email, name } = req.token;
  const { rows } = await saveUser(uid, clean(email), name || email, role);
  res.json({ success: true, data: rows[0] });
});