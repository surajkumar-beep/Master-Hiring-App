import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useData from '../components/useData.js';
import Select from '../components/Select.jsx';
import { JobCard, JobDetails } from '../components/Jobs.jsx';

const INPUTS = [
  ['q', 'Keyword', 'Title, company or skill', 'text'],
  ['location', 'Location', 'e.g. Hyderabad', 'text'],
  ['salary', 'Expected yearly salary (₹)', 'e.g. 400000', 'number'],
  ['experience', 'Your experience (years)', 'e.g. 0', 'number'],
];

const options = (first, list) => [['', first], ...list.map((item) => [item, item])];

function Search() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState(Object.fromEntries(params));
  const categories = useData('/categories');
  const { data, error, reload } = useData(`/jobs?${params}`);

  const set = (name, value) => setFilters((old) => ({ ...old, [name]: value }));

  const apply = (values) => {
    setParams(Object.fromEntries(Object.entries(values).filter(([, value]) => value)));
  };

  const search = (e) => {
    e.preventDefault();
    apply({ ...filters, page: '' });
  };

  const clearAll = () => {
    setFilters({});
    setParams({});
  };

  const selects = [
    ['category', 'Category', options('All categories', (categories.data || []).map((c) => c.name))],
    ['work_mode', 'Work mode', options('Any work mode', ['Remote', 'On-site', 'Hybrid'])],
    ['job_type', 'Employment type', options('Any type', ['Full time', 'Part time', 'Internship', 'Contract'])],
    ['days', 'Posted', [['', 'Any time'], ['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days']]],
    ['sort', 'Sort by', [['', 'Latest'], ['relevance', 'Relevance'], ['salary', 'Highest salary']]],
  ];

  const page = data?.page || 1;

  return (
    <div className="stack">
      <section className="block">
        <h3>Find jobs</h3>
        <form className="grid-form" onSubmit={search}>
          {INPUTS.map(([name, label, placeholder, type]) => (
            <label className="field" key={name}>
              <span>{label}</span>
              <input
                type={type}
                min="0"
                placeholder={placeholder}
                value={filters[name] || ''}
                onChange={(e) => set(name, e.target.value)}
              />
            </label>
          ))}
          {selects.map(([name, label, list]) => (
            <div className="field" key={name}>
              <span>{label}</span>
              <Select
                label={label}
                value={filters[name] || ''}
                options={list}
                onChange={(value) => set(name, value)}
              />
            </div>
          ))}
          <div className="wide form-end">
            <button className="btn">Search</button>
            <button type="button" className="text-btn" onClick={clearAll}>Clear filters</button>
          </div>
        </form>
      </section>

      {error && <p className="error">{error}</p>}
      {data && <p className="muted">{data.total} jobs found</p>}
      {data?.jobs.map((job) => (
        <JobCard key={job.id} job={job} reload={reload} />
      ))}

      {data && data.total > 10 && (
        <div className="pager">
          <button
            className="btn outline"
            disabled={page === 1}
            onClick={() => apply({ ...Object.fromEntries(params), page: String(page - 1) })}
          >
            Previous
          </button>
          <span>Page {page} of {Math.ceil(data.total / 10)}</span>
          <button
            className="btn outline"
            disabled={page * 10 >= data.total}
            onClick={() => apply({ ...Object.fromEntries(params), page: String(page + 1) })}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default function FindJobs() {
  const [params] = useSearchParams();
  const id = params.get('job');
  return id ? <JobDetails id={id} /> : <Search />;
}