import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, Briefcase, Star, BadgeCheck, ExternalLink } from 'lucide-react';
import useData from '../components/useData.js';
import RecordForm from '../components/RecordForm.jsx';
import ReportButton from '../components/ReportButton.jsx';
import Row, { dateTime } from '../components/Row.jsx';
import { Avatar, isLink } from '../components/Parts.jsx';
import { api } from '../services/api.js';

const stars = (rating) => '★'.repeat(Math.round(rating));

const score = (company) =>
  company.total ? `${stars(company.rating)} ${company.rating} (${company.total})` : 'No reviews';

const Logo = ({ company }) =>
  isLink(company.logo_url) ? (
    <img className="company-logo" src={company.logo_url} alt={`${company.name} logo`} />
  ) : (
    <Avatar name={company.name} />
  );

function Details({ id, profile, back }) {
  const { data, error, setError, reload } = useData(`/reviews/companies/${id}`);

  if (!data) return <p className={error ? 'error' : 'muted'}>{error || 'Loading...'}</p>;

  const { company, reviews, jobs } = data;
  const mine = reviews.find((review) => review.mine);
  const isSeeker = profile.role === 'SEEKER';

  const remove = async () => {
    if (!window.confirm('Delete your review?')) return;
    try {
      await api(`/reviews/${mine.id}`, undefined, 'DELETE');
      await reload();
    } catch (e) {
      setError(e.message);
    }
  };

  const facts = [
    ['Industry', company.industry, Briefcase],
    ['Location', company.location, MapPin],
    ['Rating', score(company), Star],
    ['Verification', company.is_verified ? 'Verified' : 'Not verified yet', BadgeCheck],
  ];

  return (
    <div className="stack job-detail">
      <button className="text-btn" onClick={back}>Back to companies</button>
      {error && <p className="error">{error}</p>}

      <section className="block company-hero">
        <Logo company={company} />
        <div>
          <h2>{company.name}</h2>
          <p className="muted">{company.industry}</p>
        </div>
        {isLink(company.website) && (
          <a className="btn" href={company.website} target="_blank" rel="noreferrer">
            Website <ExternalLink size={16} />
          </a>
        )}
      </section>

      <section className="block">
        <h3>Overview</h3>
        <dl className="facts two">
          {facts.map(([name, value, Icon]) => (
            <div key={name}>
              <dt>
                <Icon size={14} />
                {name}
              </dt>
              <dd>{value || 'Not added'}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="block">
        <h3>About the company</h3>
        <p className="job-text justify">{company.description}</p>
      </section>

      <section className="block">
        <h3>Active jobs</h3>
        {!jobs.length && <p className="muted">No open jobs.</p>}
        <div className="job-grid">
          {jobs.map((job) => {
            const content = (
              <>
                <strong>{job.title}</strong>
                <span>
                  <MapPin size={14} /> {job.location}
                </span>
              </>
            );
            return isSeeker ? (
              <Link className="job-tile" key={job.id} to={`/dashboard/find-jobs?job=${job.id}`}>
                {content}
              </Link>
            ) : (
              <div className="job-tile" key={job.id}>{content}</div>
            );
          })}
        </div>
      </section>

      {isSeeker && (
        <section className="block">
          <h3>{mine ? 'Update your review' : 'Write a review'}</h3>
          <RecordForm
            key={mine?.id || 'new'}
            fields={[
              ['rating', 'Rating (out of 5) *', 'select', ['5', '4', '3', '2', '1']],
              ['review', 'Your experience *', 'textarea'],
            ]}
            initial={mine ? { rating: String(mine.rating), review: mine.review } : { rating: '5' }}
            label={mine ? 'Update' : 'Submit'}
            onSave={async (values) => {
              await api(`/reviews/companies/${id}`, values);
              await reload();
            }}
          />
        </section>
      )}

      <section className="block">
        <h3>Reviews</h3>
        {!reviews.length && <p className="muted">No reviews yet.</p>}
        {reviews.map((review) => (
          <div className="entry" key={review.id}>
            <div className="review-head">
              <Avatar name={review.full_name} />
              <div>
                <strong>{review.full_name}</strong>
                <small>{dateTime(review.created_at)}</small>
              </div>
              <span className="stars" aria-label={`${review.rating} out of 5`}>
                {stars(review.rating)}
              </span>
            </div>
            <p className="job-text">{review.review}</p>
            <div className="entry-actions">
              {review.mine ? (
                <button className="text-btn" onClick={remove}>Delete</button>
              ) : (
                <ReportButton target={{ review_id: review.id }} />
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

export default function CompanyReviews({ profile }) {
  const { data, error } = useData('/reviews/companies');
  const [params, setParams] = useSearchParams();
  const id = params.get('company');

  if (id) return <Details id={id} profile={profile} back={() => setParams({})} />;
  if (!data) return <p className={error ? 'error' : 'muted'}>{error || 'Loading...'}</p>;

  return (
    <div className="stack">
      {!data.length && <p className="muted">No companies yet.</p>}
      {data.map((company) => (
        <article className="entry" key={company.id}>
          <div className="review-head">
            <Logo company={company} />
            <h3>{company.name}</h3>
          </div>
          <Row
            items={[
              ['Industry', company.industry],
              ['Location', company.location],
              ['Rating', score(company)],
              ['Verified', company.is_verified ? 'Yes' : 'Not yet'],
            ]}
          />
          <div className="entry-actions">
            <button className="text-btn" onClick={() => setParams({ company: company.id })}>
              View company
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}