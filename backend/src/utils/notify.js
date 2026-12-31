import { query } from '../config/db.js';
import { emit } from './realtime.js';

const escape = (text) =>
  String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

async function sendEmail(email, title, message) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Master Hiring', email: process.env.BREVO_SENDER_EMAIL },
      to: [{ email }],
      subject: title,
      htmlContent: `<h3>${escape(title)}</h3><p>${escape(message)}</p>`,
    }),
  });
  if (!response.ok) console.error(await response.text());
}

export async function notify(userId, { title, message, link, email = true }) {
  const { rows } = await query('SELECT email, email_notifications FROM users WHERE id = $1', [
    userId,
  ]);
  if (!rows[0]) return;

  await query(
    'INSERT INTO notifications (user_id, title, message, link) VALUES ($1, $2, $3, $4)',
    [userId, title, message.slice(0, 500), link]
  );
  emit(userId, 'notification');

  if (email && rows[0].email_notifications) {
    await sendEmail(rows[0].email, title, message);
  }
}