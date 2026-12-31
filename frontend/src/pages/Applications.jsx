import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useData from '../components/useData.js';
import Select from '../components/Select.jsx';
import Row, { label, dateTime } from '../components/Row.jsx';
import {
  Avatar, Part, Records, day, isLink, educationColumns, experienceColumns,
} from '../components/Parts.jsx';
import { api } from '../services/api.js';

const STATUSES = [
  'APPLIED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'REJECTED', 'WITHDRAWN',
];

const ACTIONS = {
  UNDER_REVIEW: 'Mark under review',
  SHORTLISTED: 'Shortlist',
  SELECTED: 'Select',
  REJECTED: 'Reject',
};

function Candidate({ item }) {
  const links = [
    ['Portfolio', item.portfolio_url],
    ['LinkedIn', item.linkedin_url],
    ['GitHub', item.github_url],
  ].filter(([, url]) => isLink(url));

  return (
    <>
      <Part title="Contact details">
        <Row
          items={[
            ['Email', item.email],
            ['Phone', item.phone],
            ['Location', item.location],
            ['Headline', item.headline],
          ]}
        />
      </Part>
      <Part title="About me">
        <p className="job-text justify">{item.about || 'Not added'}</p>
      </Part>
      <Part title="Skills">
        <div className="tags">
          {item.skills?.map((skill) => (
            <span className="tag" key={skill}>{skill}</span>
          ))}
        </div>
      </Part>
      <Part title="Education">
        <Records items={item.education} columns={educationColumns} />
      </Part>
      <Part title="Experience">
        <Records items={item.experience} columns={experienceColumns} empty="Fresher" />
      </Part>
      <Part title="Certificates">
        <Records
          items={item.certificates}
          columns={(c) => [
            ['Certificate name', c.name],
            ['Issued by', c.issuer],
            ['Issue date', day(c.issued_on)],
            [
              'Certificate link',
              isLink(c.url) && (
                <a href={c.url} target="_blank" rel="noreferrer">View certificate</a>
              ),
            ],
          ]}
        />
      </Part>
      <Part title="Get to know more about me">
        {!links.length && <p className="muted">No online platforms added</p>}
        <div className="platforms">
          {links.map(([name, url]) => (
            <a className="tag" key={name} href={url} target="_blank" rel="noreferrer">
              {name}
            </a>
          ))}
        </div>
      </Part>
    </>
  );
}

export default function Applications({ profile }) {
  const { data, error, setError, reload } = useData('/applications');
  const [filter, setFilter] = useState('');
  const [params, setParams] = useSearchParams();
  const isRecruiter = profile.role === 'RECRUITER';

  if (!data) return <p className={error ? 'error' : 'muted'}>{error || 'Loading...'}</p>;

  const selected = isRecruiter ? data.find((item) => item.id === params.get('view')) : null;
  const list = data.filter((item) => !filter || item.status === filter);

  const run = async (task) => {
    setError('');
    try {
      await task();
      await reload();
    } catch (e) {
      setError(e.message);
      window.alert(e.message);
    }
  };

  const download = (id) =>
    run(async () => {
      const { data: link } = await api(`/applications/${id}/resume`);
      window.location.assign(link.url);
    });

  const change = (id, status) => {
    if (status === 'REJECTED' && !window.confirm('Reject this application?')) return;
    run(() => api(`/applications/${id}/status`, { status }, 'PUT'));
  };

  const withdraw = (id) => {
    if (!window.confirm('Withdraw this application?')) return;
    run(() => api(`/applications/${id}/withdraw`, {}, 'PUT'));
  };

  const open = (id) => {
    setParams({ view: id });
    window.scrollTo(0, 0);
  };

  const card = (item) => (
    <article className="entry" key={item.id}>
      {isRecruiter ? (
        <div className="review-head">
          <Avatar name={item.full_name} />
          <h3>{item.full_name}</h3>
        </div>
      ) : (
        <h3>{item.job_title}</h3>
      )}
      <Row
        items={[
          isRecruiter ? ['Job', item.job_title] : ['Company', item.company],
          ['Applied on', dateTime(item.created_at)],
          ['Status', label(item.status)],
          isRecruiter ? ['Location', item.location] : ['Resume', item.resume_title],
        ]}
      />

      {isRecruiter && !selected && (
        <div className="tags">
          {item.skills?.map((skill) => (
            <span className="tag" key={skill}>{skill}</span>
          ))}
        </div>
      )}

      {selected && item.status !== 'WITHDRAWN' && <Candidate item={item} />}

      {(!isRecruiter || selected) && (
        <Part title="Application timeline">
          <ol className="timeline">
            {item.history?.map((step) => (
              <li className="tag" key={step.at}>
                {label(step.status)} · {dateTime(step.at)}
              </li>
            ))}
          </ol>
        </Part>
      )}

      <div className="entry-actions">
        {isRecruiter && !selected && (
          <button className="text-btn" onClick={() => open(item.id)}>View details</button>
        )}
        {selected && item.status !== 'WITHDRAWN' && (
          <button className="text-btn" onClick={() => download(item.id)}>Download resume</button>
        )}
        {selected &&
          item.next.map((status) => (
            <button className="text-btn" key={status} onClick={() => change(item.id, status)}>
              {ACTIONS[status]}
            </button>
          ))}
        {selected && ['SHORTLISTED', 'INTERVIEW'].includes(item.status) && (
          <Link className="text-btn" to={`/dashboard/interviews?application=${item.id}`}>
            Schedule interview
          </Link>
        )}
        {!isRecruiter && !['SELECTED', 'REJECTED', 'WITHDRAWN'].includes(item.status) && (
          <button className="text-btn" onClick={() => withdraw(item.id)}>Withdraw</button>
        )}
      </div>
    </article>
  );

  if (selected) {
    return (
      <div className="stack">
        <button className="text-btn" onClick={() => setParams({})}>Back to applications</button>
        {error && <p className="error">{error}</p>}
        {card(selected)}
      </div>
    );
  }

  return (
    <div className="stack">
      <section className="block">
        <h3>{isRecruiter ? 'Applications received' : 'My applications'}</h3>
        <div className="field">
          <span>Filter by status</span>
          <Select
            label="Filter by status"
            value={filter}
            options={[['', 'All statuses'], ...STATUSES.map((s) => [s, label(s)])]}
            onChange={setFilter}
          />
        </div>
      </section>
      {error && <p className="error">{error}</p>}
      {!list.length && <p className="muted">No applications to show.</p>}
      {list.map(card)}
    </div>
  );
}