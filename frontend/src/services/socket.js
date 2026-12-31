import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { firebaseAuth } from './firebase.js';

const URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api$/, '');

export const socket = io(URL, {
  autoConnect: false,
  auth: async (send) => send({ token: await firebaseAuth.currentUser?.getIdToken() }),
});

export function useSocket(event, handler) {
  useEffect(() => {
    socket.on(event, handler);
    return () => {
      socket.off(event, handler);
    };
  }, [event, handler]);
}