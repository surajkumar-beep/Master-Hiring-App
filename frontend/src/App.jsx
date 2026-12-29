import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { firebaseAuth } from './services/firebase.js';
import { api } from './services/api.js';
import { AuthShell, Forgot, ChooseRole } from './pages/AuthPages.jsx';
import Dashboard from './pages/Dashboard.jsx';

export default function App() {
  const [session, setSession] = useState({ loading: true });
  const { pathname } = useLocation();

  useEffect(() => onAuthStateChanged(firebaseAuth, async (user) => {
    if (!user) return setSession({});
    setSession({ loading: true });
    try {
      const { data } = await api('/auth/me');
      setSession({ user, profile: data });
    } catch (e) {
      setSession({ user, error: e.message });
    }
  }), []);

  const { loading, user, profile, error } = session;
  const logout = () => signOut(firebaseAuth);

  if (loading) return <main className="auth"><div className="spinner" aria-label="Loading" /></main>;

  if (!user)
    return (
      <Routes>
        <Route path="/forgot" element={<Forgot />} />
        <Route path="*" element={['/login', '/register'].includes(pathname)
          ? <AuthShell /> : <Navigate to="/login" replace />} />
      </Routes>
    );

  if (error)
    return (
      <main className="auth">
        <p className="error">{error}</p>
        <button className="btn" onClick={logout}>Sign out</button>
      </main>
    );

  if (!profile) return <ChooseRole onDone={(data) => setSession({ user, profile: data })} />;
  return <Dashboard profile={profile} onLogout={logout} />;
}