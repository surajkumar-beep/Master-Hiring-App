import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useData from '../components/useData.js';
import {
  Avatar, Part, Records, educationColumns, experienceColumns,
} from '../components/Parts.jsx';
import { api } from '../services/api.js';

export default function Candidates() {
  const [filters, setFilters] = useState({ q: '', location: '' });
  const [search, setSearch] = useState('');
  const { data, error, setError } = useData(`/candidates?${search}`);
  const navigate = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    setSearch(new URLSearchParams(filters).toString());
  };

  const message = async (userId) => {
    try {
      const result = await api('/messages/conversations', { user_id: userId });
      navigate(`/dashboard/messages?c=${result.data.id}`);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="stack">
      <section className="block">
        <h3>Find candidates</h3>
        <form className="grid-form" onSubmit={submit}>
          {[
            ['q', 'Name, headline or skill', 'e.g. React'],
            ['location', 'Location', 'e.g. Hyderabad'],
          ].map(([name, title, placeholder]) => (
            <label className="field" key={name}>
              <span>{title}</span>
              <input
                placeholder={placeholder}
                value={filters[name]}
                onChange={(e) => setFilters({ ...filters, [name]: e.target.value })}
              />
            </label>
          ))}
          <div className="wide">
            <button className="btn">Search</button>
          </div>
        </form>
      </section>

      {error && <p className="error">{error}</p>}
      {data?.length === 0 && <p className="muted">No visible candidates match your search.</p>}

      {data?.map((person) => (
        <article className="entry" key={person.id}>
          <div className="person-head">
            <Avatar name={person.full_name} />
            <div>
              <h3>{person.full_name}</h3>
              <p className="muted">
                {[person.headline, person.location].filter(Boolean).join(' · ')}
              </p>
            </div>
            <button className="btn" onClick={() => message(person.id)}>Message</button>
          </div>

          <Part title="About">
            <p className="job-text justify">{person.about || 'Not added'}</p>
          </Part>
          <Part title="Skills">
            <div className="tags">
              {person.skills.map((skill) => (
                <span className="tag" key={skill}>{skill}</span>
              ))}
            </div>
          </Part>
          <Part title="Education">
            <Records items={person.education} columns={educationColumns} />
          </Part>
          <Part title="Experience">
            <Records items={person.experience} columns={experienceColumns} empty="Fresher" />
          </Part>
        </article>
      ))}
    </div>
  );
}