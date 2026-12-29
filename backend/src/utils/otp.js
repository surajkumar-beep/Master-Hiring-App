import crypto from 'node:crypto';
import { query } from '../config/db.js';

export const fail = (status, message) => Object.assign(new Error(message), { status });

const hash = (otp) =>
  crypto.createHmac('sha256', process.env.OTP_SECRET).update(otp).digest('hex');

export async function sendOtp(email, purpose) {
  const otp = String(crypto.randomInt(100000, 1000000));

  // A new code is allowed only after 60 seconds
  const saved = await query(
    `INSERT INTO email_otps (email, purpose, otp_hash, expires_at)
     VALUES ($1, $2, $3, now() + interval '10 minutes')
     ON CONFLICT (email, purpose) DO UPDATE
       SET otp_hash = $3, expires_at = now() + interval '10 minutes',
           attempts = 0, created_at = now()
       WHERE email_otps.created_at < now() - interval '60 seconds'
     RETURNING email`,
    [email, purpose, hash(otp)]
  );
  if (!saved.rowCount) throw fail(429, 'Wait a minute before asking for a new code');

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Master Hiring', email: process.env.BREVO_SENDER_EMAIL },
      to: [{ email }],
      subject: 'Your Master Hiring code',
      htmlContent: `<p>Your code is <b>${otp}</b>. It expires in 10 minutes.</p>`,
    }),
  });
  if (!response.ok) {
    console.error(await response.text());
    await query('DELETE FROM email_otps WHERE email = $1 AND purpose = $2', [email, purpose]);
    throw fail(502, 'Could not send the email');
  }
}

export async function verifyOtp(email, purpose, otp) {
  const { rows } = await query(
    `UPDATE email_otps SET attempts = attempts + 1
     WHERE email = $1 AND purpose = $2 AND expires_at > now() AND attempts < 5
     RETURNING otp_hash`,
    [email, purpose]
  );
  if (!rows[0] || rows[0].otp_hash !== hash(String(otp))) throw fail(400, 'Wrong or expired code');
  await query('DELETE FROM email_otps WHERE email = $1 AND purpose = $2', [email, purpose]);
}