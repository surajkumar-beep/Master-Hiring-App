import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle.jsx';

const CATEGORIES = [
  'Software Development', 'Data Science', 'Marketing', 'Finance',
  'Human Resources', 'UI/UX Design', 'Cybersecurity', 'Business Analysis',
];

const STAGES = ['Applied', 'Under review', 'Shortlisted', 'Interview', 'Selected'];

const STEPS = [
  ['Create your account', 'Verify your email and choose whether you are hiring or looking.'],
  ['Complete your profile', 'Add your skills and resume, or set up your company.'],
  ['Apply or hire', 'Follow every application from the first step to the decision.'],
];

function Reveal({ className = '', children, ...props }) {
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('seen');
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} className={`reveal ${className}`} {...props}>
      {children}
    </section>
  );
}

export default function Home({ signedIn }) {
  const navigate = useNavigate();

  const search = (e) => {
    e.preventDefault();
    const values = new URLSearchParams(new FormData(e.target));
    navigate(signedIn ? `/dashboard/find-jobs?${values}` : '/register');
  };

  return (
    <div className="home">
      <header className="home-bar">
        <Link className="brand" to="/">Master Hiring</Link>
        <div className="top-links">
          <a href="#categories">Categories</a>
          <a href="#how">How it works</a>
          <ThemeToggle fallback="light" />
          {signedIn ? (
            <Link className="btn" to="/dashboard">Dashboard</Link>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link className="btn" to="/register">Create account</Link>
            </>
          )}
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <h1>Find the right job, or the right person for it.</h1>
          <p>One place to search, apply, interview and hire.</p>
          <form className="search" onSubmit={search}>
            <label>
              <Search size={18} />
              <input name="q" placeholder="Job title or skill" aria-label="Job title or skill" />
            </label>
            <label>
              <MapPin size={18} />
              <input name="location" placeholder="Location" aria-label="Location" />
            </label>
            <button className="btn">Find jobs</button>
          </form>
        </div>
        <ol className="track" aria-label="Stages of an application">
          {STAGES.map((stage, i) => (
            <li key={stage} style={{ '--i': i }}>{stage}</li>
          ))}
        </ol>
      </section>

      <Reveal id="categories" className="categories">
        <h2>Explore by category</h2>
        <div className="marquee">
          <div>
            {[...CATEGORIES, ...CATEGORIES].map((category, i) => (
              <Link key={i} to={signedIn ? '/dashboard' : '/register'}>{category}</Link>
            ))}
          </div>
        </div>
      </Reveal>

      <Reveal id="how" className="how">
        <h2>How it works</h2>
        <ol>
          {STEPS.map(([title, text], i) => (
            <li key={title} style={{ '--i': i }}>
              <b>{i + 1}</b>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </Reveal>

      <Reveal className="hire">
        <h2>Hiring for your team?</h2>
        <p>Post jobs, review applicants and schedule interviews.</p>
        <Link className="btn" to={signedIn ? '/dashboard' : '/register'}>Start hiring</Link>
      </Reveal>
    </div>
  );
}

export function NotFound() {
  return (
    <main className="auth">
      <h1>Page not found</h1>
      <p>This address does not exist on Master Hiring.</p>
      <Link className="btn" to="/">Go to home</Link>
    </main>
  );
}