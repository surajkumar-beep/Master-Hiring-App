import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { firebaseAuth } from './services/firebase.js';
import { api } from './services/api.js';
import { AuthShell, Forgot, ChooseRole } from './pages/AuthPages.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Home, { NotFound } from './pages/Home.jsx';
import { House } from 'lucide-react';

const HomeLink = () => (
  <>
    <Link className="home-link" to="/">Master Hiring</Link>
    <Link className="icon-btn home-btn" to="/" aria-label="Home">
      <House size={18} />
    </Link>
  </>
);
export default function App() {
  const [session, setSession] = useState({ loading: true });
  const { pathname } = useLocation();

  useEffect(
    () =>
      onAuthStateChanged(firebaseAuth, async (user) => {
        if (!user) return setSession({});
        setSession({ loading: true });
        try {
          const { data } = await api('/auth/me');
          setSession({ user, profile: data });
        } catch (e) {
          setSession({ user, error: e.message });
        }
      }),
    []
  );

  const { loading, user, profile, error } = session;
  const logout = () => signOut(firebaseAuth);
  const isAuthPage = pathname === '/login' || pathname === '/register';

  if (loading) {
    return (
      <main className="auth">
        <div className="spinner" aria-label="Loading" />
      </main>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/forgot" element={<><HomeLink /><Forgot /></>} />
        <Route path="/dashboard/*" element={<Navigate to="/login" replace />} />
        <Route path="*" element={isAuthPage ? <><HomeLink /><AuthShell /></> : <NotFound />} />
      </Routes>
    );
  }

  if (error) {
    return (
      <main className="auth">
        <p className="error">{error}</p>
        <button className="btn" onClick={logout}>Sign out</button>
      </main>
    );
  }

  if (!profile) return <ChooseRole onDone={(data) => setSession({ user, profile: data })} />;

  return (
    <Routes>
      <Route path="/" element={<Home signedIn />} />
      <Route path="/dashboard/:slug?" element={<Dashboard profile={profile} onLogout={logout} />} />
      {['/login', '/register', '/forgot'].map((path) => (
        <Route key={path} path={path} element={<Navigate to="/dashboard" replace />} />
      ))}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}