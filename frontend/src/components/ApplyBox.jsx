import { useState } from 'react';
import { Link } from 'react-router-dom';
import useData from './useData.js';
import Select from './Select.jsx';
import { label } from './Row.jsx';
import { api } from '../services/api.js';

export default function ApplyBox({ job }) {
  const resumes = useData('/resumes');
  const applications = useData('/applications');
  const [chosen, setChosen] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const loadError = resumes.error || applications.error;
  if (!resumes.data || !applications.data) {
    return <p className={loadError ? 'error' : 'muted'}>{loadError || 'Loading...'}</p>;
  }

  const applied = applications.data.find(
    (item) => item.job_id === job.id && item.status !== 'WITHDRAWN'
  );
  const resumeId =
    chosen || resumes.data.find((resume) => resume.is_default)?.id || resumes.data[0]?.id;

  const apply = async () => {
    setBusy(true);
    setMessage('');
    try {
      await api('/applications', { job_id: job.id, resume_id: resumeId });
      await applications.reload();
    } catch (e) {
      setMessage(e.message);
    }
    setBusy(false);
  };

  const content = () => {
    if (applied) {
      return (
        <p>
          You applied for this job. Status: <strong>{label(applied.status)}</strong>.{' '}
          <Link to="/dashboard/applications">Track it</Link>
        </p>
      );
    }
    if (job.state !== 'PUBLISHED') return <p>Applications are closed.</p>;
    if (!resumes.data.length) {
      return (
        <p>
          <Link to="/dashboard/resumes">Upload a resume</Link> to apply for this job.
        </p>
      );
    }
    return (
      <div className="apply-row">
        <Select
          label="Resume"
          value={resumeId}
          options={resumes.data.map((resume) => [resume.id, resume.title])}
          onChange={setChosen}
        />
        <button className="btn" onClick={apply} disabled={busy}>
          {busy ? 'Applying...' : 'Apply now'}
        </button>
      </div>
    );
  };

  return (
    <section className="block">
      <h3>Apply</h3>
      {content()}
      {message && <p className="error" role="alert">{message}</p>}
    </section>
  );
}