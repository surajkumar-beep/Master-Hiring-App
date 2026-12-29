import { firebaseAuth } from './firebase.js';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function api(path, data) {
  const token = await firebaseAuth.currentUser?.getIdToken();
  const response = await fetch(BASE_URL + path, {
    method: data ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: data && JSON.stringify(data),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message);
  return body;
}