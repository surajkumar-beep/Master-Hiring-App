import { Link } from 'react-router-dom';
import useData from '../components/useData.js';
import { dateTime } from '../components/Row.jsx';
import { useSocket } from '../services/socket.js';
import { api } from '../services/api.js';

export default function Notifications() {
  const { data, error, setError, reload } = useData('/notifications');
  useSocket('notification', reload);

  if (!data) return <p className={error ? 'error' : 'muted'}>{error || 'Loading...'}</p>;

  const update = async (path, body) => {
    try {
      await api(path, body, 'PUT');
      await reload();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="stack">
      <section className="block">
        <h3>Notifications</h3>
        {error && <p className="error">{error}</p>}
        <label className="check">
          <input
            type="checkbox"
            checked={data.email}
            onChange={(e) => update('/notifications/settings', { email: e.target.checked })}
          />
          Send me email notifications
        </label>
        <button className="text-btn" onClick={() => update('/notifications/read', {})}>
          Mark all as read
        </button>
      </section>

      {!data.items.length && <p className="muted">No notifications yet.</p>}
      {data.items.map((item) => (
        <article className={`entry ${item.is_read ? '' : 'unread'}`} key={item.id}>
          <h3>{item.title}</h3>
          <p>{item.message}</p>
          <small>{dateTime(item.created_at)}</small>
          <div className="entry-actions">
            {!item.is_read && (
              <button
                className="text-btn"
                onClick={() => update('/notifications/read', { id: item.id })}
              >
                Mark as read
              </button>
            )}
            <Link className="text-btn" to={item.link}>Open</Link>
          </div>
        </article>
      ))}
    </div>
  );
}