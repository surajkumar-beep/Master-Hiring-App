import useData from '../components/useData.js';
import Row, { dateTime } from '../components/Row.jsx';
import { api } from '../services/api.js';

export default function Reports() {
  const { data, error, setError, reload } = useData('/reports');

  if (!data) return <p className={error ? 'error' : 'muted'}>{error || 'Loading...'}</p>;

  const act = async (id, action) => {
    if (action === 'REMOVE' && !window.confirm('Remove this content?')) return;
    try {
      await api(`/reports/${id}`, { action }, 'PUT');
      await reload();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="stack">
      {error && <p className="error">{error}</p>}
      {!data.length && <p className="muted">No open reports.</p>}
      {data.map((report) => (
        <article className="entry" key={report.id}>
          <h3>Reported {report.type.toLowerCase()}</h3>
          <Row
            items={[
              ['Content', report.content],
              ['Reason', report.reason],
              ['Reported by', report.reporter],
              ['Date', dateTime(report.created_at)],
            ]}
          />
          <div className="entry-actions">
            <button className="text-btn" onClick={() => act(report.id, 'DISMISS')}>Dismiss</button>
            <button className="text-btn" onClick={() => act(report.id, 'REMOVE')}>
              Remove content
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}