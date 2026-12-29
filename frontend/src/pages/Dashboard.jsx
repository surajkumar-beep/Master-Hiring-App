import { useState } from 'react';
import {
  LayoutDashboard, Briefcase, FileText, Bookmark, User, MessageSquare, Bell, LogOut,
  ChevronLeft, Building2, Users, Calendar, BarChart3, ShieldAlert, Inbox,
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle.jsx';

const MENUS = {
  SEEKER: [
    ['Dashboard', LayoutDashboard], ['Find jobs', Briefcase], ['Applications', FileText],
    ['Saved jobs', Bookmark], ['Messages', MessageSquare], ['Profile', User],
  ],
  RECRUITER: [
    ['Dashboard', LayoutDashboard], ['Company', Building2], ['Manage jobs', Briefcase],
    ['Applications', FileText], ['Messages', MessageSquare], ['Analytics', BarChart3],
  ],
  ADMIN: [
    ['Dashboard', LayoutDashboard], ['Users', Users], ['Companies', Building2],
    ['Jobs', Briefcase], ['Reports', ShieldAlert], ['Analytics', BarChart3],
  ],
};

const STATS = {
  SEEKER: [
    ['Applications', FileText], ['Saved jobs', Bookmark],
    ['Interviews', Calendar], ['Messages', MessageSquare],
  ],
  RECRUITER: [
    ['Active jobs', Briefcase], ['Applications', FileText],
    ['Shortlisted', Users], ['Interviews', Calendar],
  ],
  ADMIN: [
    ['Users', Users], ['Companies', Building2], ['Jobs', Briefcase], ['Reports', ShieldAlert],
  ],
};

export default function Dashboard({ profile, onLogout }) {
  const [page, setPage] = useState(0);
  const [closed, setClosed] = useState(false);
  const [bell, setBell] = useState(false);

  const menu = MENUS[profile.role];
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
          {menu.map(([label, Icon], i) => (
            <button key={label} title={label} className={i === page ? 'active' : ''} onClick={() => setPage(i)}>
              <Icon size={20} />
              <span>{label}</span>
            </button>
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
          <section className="panel">
            <b className="empty-icon"><Inbox /></b>
            <h3>{page === 0 ? 'All caught up' : `${menu[page][0]} is coming soon`}</h3>
            <p className="muted">
              {page === 0 ? 'Nothing needs your attention right now.' : 'We will build this in a later step.'}
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}