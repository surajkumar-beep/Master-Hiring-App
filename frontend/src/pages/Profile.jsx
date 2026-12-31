import { useState } from 'react';
import useData from '../components/useData.js';
import RecordForm from '../components/RecordForm.jsx';
import { api } from '../services/api.js';
import Visibility from '../components/Visibility.jsx';

const DETAILS = [
  ['headline', 'Headline *'],
  ['phone', 'Phone *', 'tel'],
  ['location', 'Location *'],
  ['portfolio_url', 'Portfolio link *', 'url'],
  ['linkedin_url', 'LinkedIn link *', 'url'],
  ['github_url', 'GitHub link *', 'url'],
  ['about', 'About you *', 'textarea'],
];

const EDUCATION = {
  key: 'educations',
  title: 'Education',
  columns: '1.6fr 1.6fr 1.8fr 1fr 1fr 0.6fr',
  fields: [
    ['institute', 'Institute *'],
    ['degree', 'Degree *'],
    ['field', 'Field of study *'],
    ['start_date', 'Start date *', 'date'],
    ['end_date', 'End date *', 'date'],
    ['grade', 'Grade *'],
  ],
};

const EXPERIENCE = {
  key: 'experiences',
  title: 'Experience',
  columns: '1.5fr 2fr 1fr 1fr',
  fields: [
    ['company_name', 'Company *'],
    ['title', 'Job title *'],
    ['start_date', 'Start date *', 'date'],
    ['end_date', 'End date *', 'date'],
    ['description', 'Description *', 'textarea'],
  ],
};

const CERTIFICATES = {
  key: 'certifications',
  title: 'Certificates',
  columns: '1.5fr 1.3fr 1fr 2fr',
  fields: [
    ['name', 'Certificate name *'],
    ['issuer', 'Issued by *'],
    ['issued_on', 'Issue date *', 'date'],
    ['url', 'Certificate link *', 'url'],
  ],
};

const SKILL = [
  ['name', 'Skill *'],
  ['level', 'Level', 'select', ['Beginner', 'Intermediate', 'Advanced']],
];

const isFilled = (value) => String(value ?? '').trim() !== '';

const boxesOf = (section, items) =>
  (items.length ? items : [{}]).flatMap((item) => section.fields.map(([name]) => item[name]));

function show(value, type) {
  if (!isFilled(value)) return 'Not added';
  if (type === 'date') {
    return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  if (type === 'url' && /^https?:\/\//i.test(value)) {
    return (
      <a href={value} target="_blank" rel="noreferrer">
        {value}
      </a>
    );
  }
  return value;
}

function Section({ section, items, reload, remove, optional }) {
  const [editingId, setEditingId] = useState(null);
  const editing = items.find((item) => item.id === editingId);
  const open = optional ? optional.open : true;

  const save = async (values) => {
    const path = `/profile/${section.key}`;
    if (editing) {
      await api(`${path}/${editing.id}`, values, 'PUT');
      setEditingId(null);
    } else {
      await api(path, values);
    }
    await reload();
    optional?.setOpen(false);
  };

  const edit = (id) => {
    setEditingId(id);
    optional?.setOpen(true);
  };

  const toggle = () => {
    setEditingId(null);
    optional.setOpen(!open);
  };

  return (
    <section className="block">
      <div className="block-head">
        <h3>{section.title}</h3>
        {optional && (
          <button type="button" className="btn outline" aria-expanded={open} onClick={toggle}>
            {open ? 'Close' : 'Add'}
          </button>
        )}
      </div>

      {items.map((item) => (
        <div className="entry" key={item.id}>
          <dl className="record-grid" style={{ '--columns': section.columns }}>
            {section.fields
              .filter(([, , type]) => type !== 'textarea')
              .map(([name, title, type]) => (
                <div key={name}>
                  <dt>{title.replace(' *', '')}</dt>
                  <dd>{show(item[name], type)}</dd>
                </div>
              ))}
          </dl>
          <div className="entry-actions">
            <button className="text-btn" onClick={() => edit(item.id)}>Edit</button>
            <button className="text-btn" onClick={() => remove(`${section.key}/${item.id}`)}>
              Delete
            </button>
          </div>
        </div>
      ))}

      <div className={`expander ${open ? 'open' : ''}`} inert={!open}>
        <div>
          <RecordForm
            key={editing?.id || 'new'}
            fields={section.fields}
            initial={editing || {}}
            clear={!editing}
            label={editing ? 'Update' : 'Save'}
            onSave={save}
          />
          {editing && (
            <button className="text-btn" onClick={() => setEditingId(null)}>Cancel edit</button>
          )}
        </div>
      </div>
    </section>
  );
}

export default function Profile() {
  const { data, error, setError, reload } = useData('/profile');
  const [experienceOpen, setExperienceOpen] = useState(false);

  if (!data) return <p className="muted">{error || 'Loading...'}</p>;

  const includeExperience = experienceOpen || data.experiences.length > 0;

  const boxes = [
    ...DETAILS.map(([name]) => data.details[name]),
    data.skills[0]?.name,
    ...boxesOf(EDUCATION, data.educations),
    ...boxesOf(CERTIFICATES, data.certifications),
    ...(includeExperience ? boxesOf(EXPERIENCE, data.experiences) : []),
  ];
  const percent = Math.floor((boxes.filter(isFilled).length / boxes.length) * 100);

  const remove = async (path) => {
    try {
      await api(`/profile/${path}`, undefined, 'DELETE');
      await reload();
    } catch (e) {
      setError(e.message);
    }
  };

  const shared = { reload, remove };

  return (
    <div className="stack">
      {error && <p className="error">{error}</p>}

      <section className="block">
        <h3>Profile {percent}% complete</h3>
        <div className="progress">
          <i style={{ width: `${percent}%` }} />
        </div>
      </section>

      <section className="block">
        <Visibility />
        <h3>Personal details</h3>
        <RecordForm
          fields={DETAILS}
          initial={data.details}
          onSave={async (values) => {
            await api('/profile/details', values, 'PUT');
            await reload();
          }}
        />
      </section>

      <section className="block">
        <h3>Skills</h3>
        <div className="tags">
          {data.skills.map((skill) => (
            <button
              key={skill.id}
              className="tag"
              title="Remove"
              onClick={() => remove(`skills/${skill.id}`)}
            >
              {skill.name} ({skill.level}) ×
            </button>
          ))}
        </div>
        <RecordForm
          fields={SKILL}
          clear
          label="Add skill"
          onSave={async (values) => {
            await api('/profile/skills', values);
            await reload();
          }}
        />
      </section>

      <Section section={EDUCATION} items={data.educations} {...shared} />
      <Section
        section={EXPERIENCE}
        items={data.experiences}
        optional={{ open: experienceOpen, setOpen: setExperienceOpen }}
        {...shared}
      />
      <Section section={CERTIFICATES} items={data.certifications} {...shared} />
    </div>
  );
}