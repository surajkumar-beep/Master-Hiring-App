import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useData from '../components/useData.js';
import RecordForm from '../components/RecordForm.jsx';
import Row, { label, dateTime } from '../components/Row.jsx';
import { api } from '../services/api.js';

const nameOf = (item) => `${item.full_name} - ${item.job_title} (${item.email})`;

function Scheduler({ interviews, editing, onDone }) {
  const applications = useData('/applications');
  const [params] = useSearchParams();
  const [version, setVersion] = useState(0);

  if (!applications.data) {
    return <p className="muted">{applications.error || 'Loading...'}</p>;
  }

  const busy = interviews
    .filter((i) => ['SCHEDULED', 'RESCHEDULED'].includes(i.status))
    .map((i) => i.application_id);

  const eligible = applications.data.filter(
    (a) => ['SHORTLISTED', 'INTERVIEW'].includes(a.status) && !busy.includes(a.id)
  );
  const names = editing ? [nameOf(editing)] : eligible.map(nameOf);

  if (!names.length) {
    return (
      <section className="block">
        <h3>Schedule an interview</h3>
        <p className="muted">Shortlist a candidate in Applications first.</p>
      </section>
    );
  }

  const when = editing ? new Date(editing.scheduled_at) : null;
  const requested = eligible.find((a) => a.id === params.get('application'));

  const initial = editing
    ? {
        ...editing,
        candidate: names[0],
        date: when.toLocaleDateString('en-CA'),
        time: when.toTimeString().slice(0, 5),
      }
    : { candidate: requested ? nameOf(requested) : names[0], mode: 'Online' };

  const fields = [
    ['candidate', 'Candidate *', 'select', names],
    ['mode', 'Mode *', 'select', ['Online', 'In person', 'Phone']],
    ['date', 'Date *', 'date'],
    ['time', 'Time *', 'time'],
    ['meeting_link', 'Meeting link (online)', 'url'],
    ['venue', 'Venue (in person)'],
    ['notes', 'Notes for the candidate', 'textarea'],
  ];

  const save = async (values) => {
    const application = eligible.find((a) => nameOf(a) === values.candidate);
    await api(
      editing ? `/interviews/${editing.id}` : '/interviews',
      {
        ...values,
        application_id: application?.id,
        scheduled_at: new Date(`${values.date}T${values.time}`).toISOString(),
      },
      editing ? 'PUT' : 'POST'
    );
    await onDone();
    await applications.reload();
    setVersion((old) => old + 1);
  };

  return (
    <section className="block">
      <h3>{editing ? 'Reschedule interview' : 'Schedule an interview'}</h3>
      <RecordForm
        key={editing?.id || `${version}-${names.join()}`}
        fields={fields}
        initial={initial}
        label={editing ? 'Reschedule' : 'Schedule'}
        onSave={save}
      />
    </section>
  );
}

export default function Interviews({ profile }) {
  const { data, error, setError, reload } = useData('/interviews');
  const [editing, setEditing] = useState(null);
  const isRecruiter = profile.role === 'RECRUITER';

  if (!data) return <p className={error ? 'error' : 'muted'}>{error || 'Loading...'}</p>;

  const done = async () => {
    await reload();
    setEditing(null);
  };

  const change = async (id, status) => {
    if (status === 'CANCELLED' && !window.confirm('Cancel this interview?')) return;
    setError('');
    try {
      await api(`/interviews/${id}/status`, { status }, 'PUT');
      await reload();
    } catch (e) {
      window.alert(e.message);
    }
  };

  const reschedule = (interview) => {
    setEditing(interview);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="stack">
      {isRecruiter && <Scheduler interviews={data} editing={editing} onDone={done} />}
      {editing && (
        <button className="text-btn" onClick={() => setEditing(null)}>Cancel rescheduling</button>
      )}
      {error && <p className="error">{error}</p>}
      {!data.length && <p className="muted">No interviews yet.</p>}

      {data.map((item) => (
        <article className="entry" key={item.id}>
          <h3>{isRecruiter ? item.full_name : item.job_title}</h3>
          <Row
            items={[
              isRecruiter ? ['Job', item.job_title] : ['Company', item.company],
              ['Date and time', dateTime(item.scheduled_at)],
              ['Mode', item.mode],
              ['Status', label(item.status)],
            ]}
          />
          {item.venue && <p>Venue: {item.venue}</p>}
          {item.notes && <p className="job-text">{item.notes}</p>}

          {['SCHEDULED', 'RESCHEDULED'].includes(item.status) && (
            <div className="entry-actions">
              {item.meeting_link && (
                <a className="text-btn" href={item.meeting_link} target="_blank" rel="noreferrer">
                  Join meeting
                </a>
              )}
              {isRecruiter && (
                <>
                  <button className="text-btn" onClick={() => reschedule(item)}>
                    Reschedule
                  </button>
                  <button className="text-btn" onClick={() => change(item.id, 'COMPLETED')}>
                    Mark completed
                  </button>
                  <button className="text-btn" onClick={() => change(item.id, 'CANCELLED')}>
                    Cancel interview
                  </button>
                </>
              )}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}