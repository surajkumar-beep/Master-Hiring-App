import { useState } from 'react';
import useData from '../components/useData.js';
import RecordForm from '../components/RecordForm.jsx';
import { api } from '../services/api.js';
import { Briefcase, Tag, MapPin, Calendar, CircleDot } from 'lucide-react';

export default function ManageJobs() {
  const { data, error, setError, reload } = useData('/manage-jobs');
  const categories = useData('/categories');
  const [editing, setEditing] = useState(null);
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState('');

  if (!data || !categories.data) {
    return <p className="muted">{error || categories.error || 'Loading...'}</p>;
  }

  const names = categories.data.map((category) => category.name);

  const fields = [
    ['title', 'Job title *'],
    ['category', 'Category *', 'select', names],
    ['location', 'Location *'],
    ['work_mode', 'Work mode *', 'select', ['Remote', 'On-site', 'Hybrid']],
    ['job_type', 'Employment type *', 'select', ['Full time', 'Part time', 'Internship', 'Contract']],
    ['experience', 'Experience (years) *'],
    ['salary_min', 'Minimum yearly salary (₹) *', 'number'],
    ['salary_max', 'Maximum yearly salary (₹) *', 'number'],
    ['deadline', 'Apply before *', 'date'],
    ['skills', 'Skills, separated by commas *'],
    ['description', 'Description *', 'textarea'],
    ['responsibilities', 'Responsibilities *', 'textarea'],
    ['qualifications', 'Qualifications *', 'textarea'],
  ];

  const initial = editing
    ? {
        ...editing,
        skills: editing.skills.join(', '),
        experience:
            editing.experience_max > editing.experience_min
            ? `${editing.experience_min}-${editing.experience_max}`
            : String(editing.experience_min),
        }
    : { category: names[0], work_mode: 'Remote', job_type: 'Full time' };

  const save = async (values) => {
    await api(
      editing ? `/manage-jobs/${editing.id}` : '/manage-jobs',
      values,
      editing ? 'PUT' : 'POST'
    );
    await reload();
    setNotice(editing ? 'Job updated' : 'Job saved as a draft. Publish it below.');
    setEditing(null);
    setVersion((old) => old + 1);
  };

  const act = async (path, body, method) => {
    setNotice('');
    setError('');
    try {
        await api(path, body, method);
        await reload();
    } catch (e) {
        setError(e.message);
        window.alert(e.message);
    }
  };

  const edit = (job) => {
    setNotice('');
    setEditing(job);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="stack">
      <section className="block">
        <h3>{editing ? 'Edit job' : 'Post a job'}</h3>
        {notice && <p role="status">{notice}</p>}
        <RecordForm
          key={editing?.id || version}
          fields={fields}
          initial={initial}
          label={editing ? 'Update job' : 'Save draft'}
          onSave={save}
        />
        {editing && (
          <button className="text-btn" onClick={() => setEditing(null)}>Cancel edit</button>
        )}
      </section>

      <section className="block">
        <h3>Your jobs</h3>
        {error && <p className="error">{error}</p>}
        {!data.length && <p className="muted">No jobs yet.</p>}
        {data.map((job) => (
          <div className="entry" key={job.id}>
          <dl className="facts manage-facts">
            {[
                ['Job title', job.title, Briefcase],
                ['Category', job.category, Tag],
                ['Location', job.location, MapPin],
                [
                'Apply before',
                new Date(`${job.deadline}T00:00:00`).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                }),
                Calendar,
                ],
                ['Status', job.state, CircleDot],
            ].map(([label, value, Icon]) => (
                <div key={label}>
                <dt>
                    <Icon size={14} />
                    {label}
                </dt>
                <dd>{value}</dd>
                </div>
            ))}
          </dl>
            <div className="entry-actions">
              <button className="text-btn" onClick={() => edit(job)}>Edit</button>
              {job.state !== 'PUBLISHED' && (
                <button
                  className="text-btn"
                  onClick={() => act(`/manage-jobs/${job.id}/status`, { status: 'PUBLISHED' }, 'PUT')}
                >
                  Publish
                </button>
              )}
              {job.state === 'PUBLISHED' && (
                <button
                  className="text-btn"
                  onClick={() => act(`/manage-jobs/${job.id}/status`, { status: 'CLOSED' }, 'PUT')}
                >
                  Close
                </button>
              )}
              <button
                className="text-btn"
                onClick={() =>
                  window.confirm('Delete this job?') &&
                  act(`/manage-jobs/${job.id}`, undefined, 'DELETE')
                }
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}