import { adminAuth } from '../config/firebase.js';
import { query } from '../config/db.js';
import { fail } from '../utils/otp.js';

export const requireUser = (...roles) => async (req, res, next) => {
  let token;
  try {
    token = await adminAuth.verifyIdToken(req.headers.authorization?.split(' ')[1]);
  } catch {
    throw fail(401, 'Please sign in again');
  }

  const { rows } = await query(
    'SELECT id, role, status FROM users WHERE firebase_uid = $1',
    [token.uid]
  );
  const user = rows[0];

  if (!user || user.status !== 'ACTIVE' || !roles.includes(user.role)) {
    throw fail(403, 'You are not allowed to do this');
  }

  req.user = user;
  next();
};