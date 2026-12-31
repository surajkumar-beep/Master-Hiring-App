import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Bell, LogOut, ChevronLeft, Inbox } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { MENUS, STATS } from '../config/menus.js';
import { PAGES } from './registry.js';

export default function Dashboard({ profile, onLogout }) {
  const { slug = '' } = useParams();
  const [closed, setClosed] = useState(false);
  const [bell, setBell] = useState(false);

  const menu = MENUS[profile.role];
  const page = menu.findIndex((item) => item[1] === slug);
  if (page < 0) return <Navigate to="/dashboard" replace />;
  const Page = PAGES[slug];
  const name = profile.full_name;
  const initials = name.split(' ').slice(0, 2).map((word) => word[0]).join('').toUpperCase();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className={`shell ${closed ? 'closed' : ''}`}>
      <aside className="sidebar">
        <div className="logo">
          <b>MH</b>
          <span>Master Hiring</span>
          <button className="icon-btn" onClick={() => setClosed(!closed)} aria-label="Toggle sidebar">
            <ChevronLeft size={18} />
          </button>
        </div>
        <nav style={{ '--active': page }}>
          <i className="indicator" />
          {menu.map(([label, path, Icon], i) => (
            <Link
              key={label}
              title={label}
              to={`/dashboard/${path}`}
              className={i === page ? 'active' : ''}
              onClick={() => setBell(false)}
            >
              <Icon size={20} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <button className="logout" onClick={onLogout} title="Log out">
          <LogOut size={20} />
          <span>Log out</span>
        </button>
      </aside>

      <div className="content">
        <header className="topbar">
          <strong>{menu[page][0]}</strong>
          <div className="actions">
            <Link className="home-text" to="/">Home</Link>
            <button className="icon-btn" onClick={() => setBell(!bell)} aria-label="Notifications">
              <Bell size={18} />
            </button>
            {bell && <div className="dropdown">No notifications yet</div>}
            <ThemeToggle fallback="dark" />
            <div className="chip">
              <b>{initials}</b>
              <span>{name}</span>
            </div>
          </div>
        </header>

        <main className="page" key={page}>
          {page === 0 && (
            <>
              <p className="muted">{greeting}</p>
              <h1>Welcome back, {name.split(' ')[0]}</h1>
              <div className="stats">
                {STATS[profile.role].map(([label, Icon], i) => (
                  <div className="stat" key={label} style={{ '--i': i }}>
                    <div>
                      <b className="tile"><Icon size={20} /></b>
                      {label}
                    </div>
                    <strong>0</strong>
                  </div>
                ))}
              </div>
            </>
          )}
          {Page ? (
            <Page profile={profile} />
            ) : (
            <section className="panel">
                <b className="empty-icon"><Inbox /></b>
                <h3>{page === 0 ? 'All caught up' : `${menu[page][0]} is coming soon`}</h3>
                <p className="muted">
                {page === 0 ? 'Nothing needs your attention right now.' : 'We will build this in a later step.'}
                </p>
            </section>
            )}
        </main>
      </div>
    </div>
  );
}