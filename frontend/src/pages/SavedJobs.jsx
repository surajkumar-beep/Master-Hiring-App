import { useSearchParams } from 'react-router-dom';
import useData from '../components/useData.js';
import { JobCard, JobDetails } from '../components/Jobs.jsx';

function List() {
  const { data, error, reload } = useData('/jobs/saved');

  if (!data) return <p className="muted">{error || 'Loading...'}</p>;

  return (
    <div className="stack">
      {!data.length && <p className="muted">Save a job from Find jobs to see it here.</p>}
      {data.map((job) => (
        <JobCard key={job.id} job={job} reload={reload} />
      ))}
    </div>
  );
}

export default function SavedJobs() {
  const [params] = useSearchParams();
  const id = params.get('job');
  return id ? <JobDetails id={id} /> : <List />;
}