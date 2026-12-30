import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { X } from 'lucide-react';
import { firebaseAuth, google } from '../services/firebase.js';
import { api } from '../services/api.js';
import ThemeToggle from '../components/ThemeToggle.jsx';
import Select from '../components/Select.jsx';

const STRONG = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/;

const friendly = (error) =>
  ({
    'auth/invalid-credential': 'Wrong email or password',
    'auth/popup-closed-by-user': 'Google sign-in was cancelled',
    'auth/account-exists-with-different-credential': 'Sign in with your password for this email',
  })[error.code] || error.message;

function useForm() {
  const [values, setValues] = useState({ role: 'SEEKER' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [weak, setWeak] = useState(false);

  const set = (name, value) => setValues((old) => ({ ...old, [name]: value }));

  const bind = (name) => ({
    name,
    value: values[name] || '',
    onChange: (e) => set(name, e.target.value),
  });

  const run = async (task) => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await task();
    } catch (e) {
      setError(friendly(e));
    }
    setBusy(false);
  };

  const popup = weak && <WeakPassword onClose={() => setWeak(false)} />;

  return { values, set, bind, run, error, notice, setNotice, busy, popup, setWeak };
}

const WeakPassword = ({ onClose }) =>
  createPortal(
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="alertdialog" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <h3>Weak password</h3>
        <p>
          Password must be 8 to 72 characters and include one letter, one number and one special
          character.
        </p>
        <button type="button" className="btn pill" onClick={onClose}>
          Got it
        </button>
      </div>
    </div>,
    document.body
  );

const PLACEHOLDERS = {
  'Full name': 'Enter your full name',
  Email: 'Enter your email',
  '6-digit code': 'Enter the 6-digit code',
};

const Field = ({ label, ...props }) => (
  <label className="field">
    <span>{label}</span>
    <input required placeholder={PLACEHOLDERS[label]} {...props} />
  </label>
);

const CodeField = ({ form }) => (
  <Field
    label="6-digit code"
    inputMode="numeric"
    autoComplete="one-time-code"
    maxLength={6}
    value={form.values.otp || ''}
    onChange={(e) => form.set('otp', e.target.value.replace(/\D/g, ''))}
  />
);

function Password({ label = 'Password', ...props }) {
  const [show, setShow] = useState(false);
  return (
    <label className="field">
      <span>{label}</span>
      <div className="password">
        <input
            required
            type={show ? 'text' : 'password'}
            placeholder={label === 'Password' ? 'Enter your password' : 'Enter a new password'}
            {...props}
            />
        <button type="button" onClick={() => setShow(!show)}>
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
    </label>
  );
}

const RoleSelect = ({ value, onChange }) => (
  <div className="field">
    <span>I am a</span>
    <Select
      label="I am a"
      value={value}
      options={[['SEEKER', 'Job seeker'], ['RECRUITER', 'Recruiter']]}
      onChange={(role) => onChange({ target: { value: role } })}
    />
  </div>
);

const Messages = ({ form }) => (
  <>
    {form.error && <p className="error" role="alert">{form.error}</p>}
    {form.notice && <p className="muted" role="status">{form.notice}</p>}
  </>
);

function LoginForm() {
  const form = useForm();
  const { values, bind, run, busy } = form;

  const submit = (e) => {
    e.preventDefault();
    run(() => signInWithEmailAndPassword(firebaseAuth, values.email, values.password));
  };

  return (
    <form className="form" onSubmit={submit}>
      <h1>Sign in</h1>
      <Messages form={form} />
      <Field label="Email" type="email" {...bind('email')} />
      <Password {...bind('password')} />
      <Link className="forgot" to="/forgot">Forgot password?</Link>
      <button className="btn" disabled={busy}>
        {busy ? 'Signing in...' : 'Sign in'}
      </button>
      <div className="divider">or continue with</div>
      <button
        type="button"
        className="btn outline"
        disabled={busy}
        onClick={() => run(() => signInWithPopup(firebaseAuth, google))}
      >
        Google
      </button>
      <p className="switch">
        New to Master Hiring? <Link to="/register">Create an account</Link>
      </p>
    </form>
  );
}

function RegisterForm() {
  const form = useForm();
  const { values, set, bind, run, busy, popup, setWeak, setNotice } = form;
  const [verifying, setVerifying] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const sendCode = async () => {
    await api('/auth/register/send-otp', { email: values.email });
    setSentTo(values.email);
  };

  const start = (e) => {
    e.preventDefault();
    if (!STRONG.test(values.password || '')) return setWeak(true);
    run(async () => {
      if (values.email !== sentTo) await sendCode();
      setVerifying(true);
    });
  };

  const verify = (e) => {
    e.preventDefault();
    run(async () => {
      await api('/auth/register', values);
      await signInWithEmailAndPassword(firebaseAuth, values.email.trim(), values.password);
    });
  };

  const resend = () =>
    run(async () => {
      await sendCode();
      setNotice('A new code was sent');
    });

  const change = () => {
    set('otp', '');
    setVerifying(false);
  };

  if (verifying) {
    return (
      <form key="verify" className="form" onSubmit={verify}>
        <h1>Verify email</h1>
        <p className="muted">A 6-digit code has been sent to {values.email}.</p>
        <Messages form={form} />
        <CodeField form={form} />
        <button className="btn" disabled={busy || values.otp?.length !== 6}>
          {busy ? 'Please wait...' : 'Verify and continue'}
        </button>
        <p className="links">
          <button type="button" onClick={resend} disabled={busy}>Resend code</button>
          <button type="button" onClick={change}>Change details</button>
        </p>
      </form>
    );
  }

  return (
    <form key="details" className="form" onSubmit={start}>
      <h1>Create account</h1>
      <Messages form={form} />
      <Field label="Full name" {...bind('name')} />
      <Field label="Email" type="email" {...bind('email')} />
      <Password {...bind('password')} />
      <RoleSelect {...bind('role')} />
      <button className="btn" disabled={busy}>
        {busy ? 'Please wait...' : 'Create account'}
      </button>
      <p className="switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
      {popup}
    </form>
  );
}

export function AuthShell() {
  const register = useLocation().pathname === '/register';
  const points = register
    ? [
        'Build a profile and upload your resume',
        'Post jobs and review applicants',
        'Track every application in one place',
      ]
    : [
        'Job matches based on your skills',
        'Interviews and messages together',
        'Clear status for every application',
      ];

  return (
    <main className="auth">
      <ThemeToggle fallback="light" className="floating" />
      <div className={`auth-card ${register ? 'swap' : ''}`}>
        <section className="form-side">
          {register ? <RegisterForm key="r" /> : <LoginForm key="l" />}
        </section>
        <aside className="brand-side">
          <div className="brand-box" key={String(register)}>
            <h2>Master <em>Hiring</em></h2>
            <h3>{register ? 'Start your next move.' : 'Pick up where you left off.'}</h3>
            <ul>
              {points.map((point, i) => (
                <li key={point} style={{ '--i': i }}>{point}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}

export function Forgot() {
  const form = useForm();
  const { values, set, bind, run, busy, popup, setWeak, setNotice } = form;
  const [verifying, setVerifying] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const navigate = useNavigate();

  const sendCode = async () => {
    await api('/auth/forgot/send-otp', { email: values.email });
    setSentTo(values.email);
  };

  const submit = (e) => {
    e.preventDefault();
    if (verifying && !STRONG.test(values.password || '')) return setWeak(true);
    run(async () => {
      if (!verifying) {
        if (values.email !== sentTo) await sendCode();
        setVerifying(true);
      } else {
        await api('/auth/forgot/reset', values);
        navigate('/login');
      }
    });
  };

  const resend = () =>
    run(async () => {
      await sendCode();
      setNotice('A new code was sent');
    });

  const change = () => {
    set('otp', '');
    setVerifying(false);
  };

  return (
    <main className="auth">
      <ThemeToggle fallback="light" className="floating" />
      <form key={String(verifying)} className="small-card form" onSubmit={submit}>
        <h1>{verifying ? 'Verify email' : 'Forgot password'}</h1>
        {verifying && <p className="muted">A 6-digit code has been sent to {values.email}.</p>}
        <Messages form={form} />
        {verifying ? (
          <>
            <CodeField form={form} />
            <Password label="New password" {...bind('password')} />
          </>
        ) : (
          <Field label="Email" type="email" {...bind('email')} />
        )}
        <button className="btn pill" disabled={busy || (verifying && values.otp?.length !== 6)}>
          {busy ? 'Please wait...' : verifying ? 'Change password' : 'Send OTP'}
        </button>
        {verifying && (
          <p className="links">
            <button type="button" onClick={resend} disabled={busy}>Resend code</button>
            <button type="button" onClick={change}>Change email</button>
          </p>
        )}
        <p className="switch">
          <Link to="/login">Back to login</Link>
        </p>
      </form>
      {popup}
    </main>
  );
}

export function ChooseRole({ onDone }) {
  const form = useForm();
  const { values, bind, run, busy } = form;

  return (
    <main className="auth">
      <ThemeToggle fallback="light" className="floating" />
      <div className="small-card form">
        <h1>One last step</h1>
        <Messages form={form} />
        <RoleSelect {...bind('role')} />
        <button
          className="btn pill"
          disabled={busy}
          onClick={() => run(async () => onDone((await api('/auth/complete-profile', values)).data))}
        >
          Continue
        </button>
        <button className="btn outline" onClick={() => signOut(firebaseAuth)}>
          Sign out
        </button>
      </div>
    </main>
  );
}