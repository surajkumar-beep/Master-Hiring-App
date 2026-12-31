import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, Briefcase, IndianRupee, Clock, Calendar, Building2 } from 'lucide-react';
import useData from './useData.js';
import { api } from '../services/api.js';
import ApplyBox from './ApplyBox.jsx';
import ReportButton from './ReportButton.jsx';

const money = (value) => `₹${value.toLocaleString('en-IN')}`;

const date = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const experience = (job) =>
  job.experience_max > job.experience_min
    ? `${job.experience_min}-${job.experience_max} years`
    : `${job.experience_min} years`;

const lines = (text) =>
  text
    .split('\n')
    .map((line) => line.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean);

function SaveButton({ job, reload, className = 'text-btn' }) {
  const [message, setMessage] = useState('');

  const toggle = async () => {
    setMessage('');
    try {
      await api(`/jobs/${job.id}/save`, undefined, job.saved ? 'DELETE' : 'POST');
      await reload();
    } catch (e) {
      setMessage(e.message);
    }
  };

  return (
    <>
      {message && <span className="error">{message}</span>}
      <button className={className} onClick={toggle}>
        {job.saved ? 'Remove from saved' : 'Save job'}
      </button>
    </>
  );
}

function Facts({ job }) {
  const facts = [
    ['Company', job.company, Building2],
    ['Location', `${job.location} (${job.work_mode})`, MapPin],
    ['Type', job.job_type, Briefcase],
    ['Salary a year', `${money(job.salary_min)} - ${money(job.salary_max)}`, IndianRupee],
    ['Experience', experience(job), Clock],
    ['Apply before', date(job.deadline), Calendar],
  ];

  return (
    <dl className="facts">
      {facts.map(([label, value, Icon]) => (
        <div key={label}>
          <dt>
            <Icon size={14} />
            {label}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const Skills = ({ job }) => (
  <div className="tags">
    {job.skills.map((skill) => (
      <span className="tag" key={skill}>{skill}</span>
    ))}
  </div>
);

export function JobCard({ job, reload }) {
  const [params, setParams] = useSearchParams();

  const view = () => {
    const next = new URLSearchParams(params);
    next.set('job', job.id);
    setParams(next);
    window.scrollTo(0, 0);
  };

  return (
    <article className="entry">
      <h3>{job.title}</h3>
      {job.state !== 'PUBLISHED' && <p className="error">This job is no longer open</p>}
      <Facts job={job} />
      <Skills job={job} />
      <div className="entry-actions">
        <SaveButton job={job} reload={reload} />
        <button className="text-btn" onClick={view}>View details</button>
      </div>
    </article>
  );
}

export function JobDetails({ id }) {
  const { data: job, error, reload } = useData(`/jobs/${id}`);
  const [params, setParams] = useSearchParams();

  const back = () => {
    const next = new URLSearchParams(params);
    next.delete('job');
    setParams(next);
  };

  return (
    <div className="stack job-detail">
      <button className="text-btn" onClick={back}>Back to jobs</button>
      {!job && <p className={error ? 'error' : 'muted'}>{error || 'Loading...'}</p>}

      {job && (
        <>
          <section className="block job-hero">
            <div>
              <span className="tag">{job.category}</span>
              <h2>{job.title}</h2>
              <p>{job.company}</p>
              {job.state !== 'PUBLISHED' && <p className="error">This job is no longer open</p>}
            </div>
            <SaveButton job={job} reload={reload} className="btn" />
          </section>

          <ApplyBox job={job} />
          <ReportButton target={{ job_id: job.id }} />
          <section className="block">
            <h3>Overview</h3>
            <Facts job={job} />
          </section>

          <section className="block">
            <h3>Required skills</h3>
            <Skills job={job} />
          </section>

          <section className="block">
            <h3>Description</h3>
            <p className="job-text">{job.description}</p>
          </section>

          <div className="job-columns">
            {[
              ['Responsibilities', job.responsibilities],
              ['Qualifications', job.qualifications],
            ].map(([title, text]) => (
              <section className="block" key={title}>
                <h3>{title}</h3>
                <ul>
                  {lines(text).map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <section className="block">
            <h3>About the company</h3>
            <p className="job-text">{job.company_about}</p>
            {/^https?:\/\//i.test(job.website || '') && (
              <a href={job.website} target="_blank" rel="noreferrer">Visit company website</a>
            )}
          </section>
        </>
      )}
    </div>
  );
}