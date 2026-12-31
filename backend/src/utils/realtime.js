import { Server } from 'socket.io';
import { adminAuth } from '../config/firebase.js';
import { query } from '../config/db.js';

let io;

export function initSocket(server) {
  io = new Server(server, { cors: { origin: process.env.CLIENT_URL } });

  io.use(async (socket, next) => {
    try {
      const token = await adminAuth.verifyIdToken(socket.handshake.auth.token);
      const { rows } = await query(
        "SELECT id FROM users WHERE firebase_uid = $1 AND status = 'ACTIVE'",
        [token.uid]
      );
      if (!token.email_verified || !rows[0]) return next(new Error('Not allowed'));
      socket.join(`user:${rows[0].id}`);
      next();
    } catch {
      next(new Error('Not allowed'));
    }
  });
}

export const emit = (userId, event, data) => io?.to(`user:${userId}`).emit(event, data);

export const isOnline = (userId) => Boolean(io?.sockets.adapter.rooms.has(`user:${userId}`));