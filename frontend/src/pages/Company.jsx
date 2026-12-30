import useData from '../components/useData.js';
import RecordForm from '../components/RecordForm.jsx';
import { api } from '../services/api.js';

const COMPANY = [
  ['name', 'Company name *'],
  ['industry', 'Industry *'],
  ['location', 'Location *'],
  ['size', 'Company size *', 'select', ['1-10', '11-50', '51-200', '201-1000', '1000+']],
  ['website', 'Website *', 'url'],
  ['logo_url', 'Logo image link *', 'url'],
  ['description', 'Description *', 'textarea'],
];

const RECRUITER = [
  ['designation', 'Designation *'],
  ['department', 'Department *'],
  ['phone', 'Phone *', 'tel'],
];

const isLink = (value) => /^https?:\/\//i.test(value || '');

function show(value, type) {
  if (!value) return 'Not added';
  if (type === 'url' && isLink(value)) {
    return (
      <a href={value} target="_blank" rel="noreferrer">
        {value}
      </a>
    );
  }
  return value;
}

function DetailSection({ title, fields, item, saved, initial, path, reload, children }) {
  const save = async (values) => {
    await api(path, values, 'PUT');
    await reload();
  };

  return (
    <section className="block">
      <h3>{title}</h3>

      {saved && (
        <div className="entry">
          {children}
          <dl>
            {fields
              .filter(([, , type]) => type !== 'textarea')
              .map(([name, label, type]) => (
                <div key={name}>
                  <dt>{label.replace(' *', '')}</dt>
                  <dd>{show(item[name], type)}</dd>
                </div>
              ))}
          </dl>
        </div>
      )}

      <RecordForm fields={fields} initial={initial} onSave={save} />
    </section>
  );
}

export default function Company() {
  const { data, error, reload } = useData('/company');

  if (!data) return <p className="muted">{error || 'Loading...'}</p>;

  const { company, recruiter } = data;

  return (
    <div className="stack">
      {error && <p className="error">{error}</p>}

      <DetailSection
        title="Company details"
        fields={COMPANY}
        item={company}
        saved={Boolean(company.id)}
        initial={{ ...company, size: company.size || '1-10' }}
        path="/company"
        reload={reload}
      >
        <div className="company-head">
          {isLink(company.logo_url) && (
            <img className="company-logo" src={company.logo_url} alt="" />
          )}
          <span className="tag">
            {company.is_verified ? 'Verified company' : 'Waiting for admin verification'}
          </span>
        </div>
      </DetailSection>

      <DetailSection
        title="Your details"
        fields={RECRUITER}
        item={recruiter}
        saved={Boolean(recruiter.designation)}
        initial={recruiter}
        path="/company/recruiter"
        reload={reload}
      />
    </div>
  );
}