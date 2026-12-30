import { firebaseAuth } from './firebase.js';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function api(path, data, method) {
  const token = await firebaseAuth.currentUser?.getIdToken();
  const isFile = data instanceof FormData;
  let response;

  try {
    response = await fetch(BASE_URL + path, {
      method: method || (data ? 'POST' : 'GET'),
      headers: {
        ...(!isFile && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: isFile ? data : data && JSON.stringify(data),
    });
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running');
  }

  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(body?.message || `The request failed (${response.status})`);
  }
  return body;
}