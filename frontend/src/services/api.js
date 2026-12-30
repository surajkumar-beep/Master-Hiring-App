import { firebaseAuth } from './firebase.js';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function api(path, data, method) {
  const token = await firebaseAuth.currentUser?.getIdToken();
  const isFile = data instanceof FormData;
  const response = await fetch(BASE_URL + path, {
    method: method || (data ? 'POST' : 'GET'),
    headers: {
      ...(!isFile && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: isFile ? data : data && JSON.stringify(data),
  });

  const body = await response.json();
  if (!response.ok) throw new Error(body.message);
  return body;
}