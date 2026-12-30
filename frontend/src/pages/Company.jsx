import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import useData from '../components/useData.js';
import RecordForm from '../components/RecordForm.jsx';
import { api } from '../services/api.js';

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

function LogoUpload({ saved, hasLogo, reload }) {
  const [result, setResult] = useState({ text: '', failed: false });
  const [busy, setBusy] = useState(false);
  const uploaded = Boolean(result.text) && !result.failed;

  useEffect(() => {
    if (!uploaded) return undefined;
    const timer = setTimeout(() => setResult({ text: '', failed: false }), 3000);
    return () => clearTimeout(timer);
  }, [uploaded]);

  const upload = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return setResult({ text: 'Choose a JPG, PNG or WEBP image', failed: true });
    }
    if (file.size > 5 * 1024 * 1024) {
      return setResult({ text: 'The image must be 5 MB or smaller', failed: true });
    }

    const form = new FormData();
    form.append('logo', file);
    setBusy(true);
    setResult({ text: '', failed: false });
    try {
      await api('/company/logo', form);
      await reload();
      setResult({ text: 'Logo uploaded', failed: false });
    } catch (error) {
      setResult({ text: error.message, failed: true });
    }
    setBusy(false);
  };

  return (
    <div className="logo-row">
      <label className={`logo-upload ${saved ? '' : 'disabled'}`}>
        <Upload size={18} />
        {busy ? 'Uploading...' : hasLogo && !uploaded ? 'Update logo' : 'Upload logo'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={upload}
          disabled={!saved || busy}
        />
      </label>
      {uploaded && <span className="logo-done" role="status">{result.text}</span>}
      {!saved && <small>Save the company details first, then upload the logo.</small>}
      {result.failed && <small className="field-error" role="alert">{result.text}</small>}
    </div>
  );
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
              .filter(([, , type]) => type !== 'textarea' && type !== 'custom')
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
  const saved = Boolean(company.id);

  const fields = [
    ['name', 'Company name *'],
    ['industry', 'Industry *'],
    ['location', 'Location *'],
    ['size', 'Company size *', 'select', ['1-10', '11-50', '51-200', '201-1000', '1000+']],
    ['website', 'Website *', 'url'],
    ['logo', 'Logo image', 'custom', (
        <LogoUpload saved={saved} hasLogo={isLink(company.logo_url)} reload={reload} />
    )],
    ['description', 'Description *', 'textarea'],
  ];

  return (
    <div className="stack">
      {error && <p className="error">{error}</p>}

      <DetailSection
        title="Company details"
        fields={fields}
        item={company}
        saved={saved}
        initial={{ ...company, size: company.size || '1-10' }}
        path="/company"
        reload={reload}
      >
        <div className="company-head">
          {isLink(company.logo_url) ? (
            <img
              key={company.logo_url}
              className="company-logo"
              src={company.logo_url}
              alt={`${company.name} logo`}
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          ) : (
            <span />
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