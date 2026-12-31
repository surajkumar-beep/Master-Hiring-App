import useData from './useData.js';
import { api } from '../services/api.js';

export default function Visibility() {
  const { data, error, setError, reload } = useData('/candidates/visibility');

  const change = async (e) => {
    try {
      await api('/candidates/visibility', { visible: e.target.checked }, 'PUT');
      await reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="block">
      <h3>Recruiter search</h3>
      <label className="check">
        <input type="checkbox" checked={data?.visible || false} onChange={change} />
        Let recruiters find my profile (email and phone stay hidden)
      </label>
      {error && <p className="error">{error}</p>}
    </section>
  );
}