import { useState } from 'react';
import Select from './Select.jsx';

const PLACEHOLDERS = {
  headline: 'e.g. Full stack developer',
  phone: 'Enter your phone number',
  location: 'e.g. Hyderabad, India',
  portfolio_url: 'https://your-portfolio.com',
  linkedin_url: 'https://linkedin.com/in/your-name',
  github_url: 'https://github.com/your-name',
  about: 'Write a few lines about yourself',
  institute: 'Enter your college or school',
  degree: 'e.g. B.Tech',
  field: 'e.g. Computer Science',
  grade: 'e.g. 8.5 CGPA',
  company_name: 'Enter the company name',
  title: 'e.g. Software Intern',
  description: 'Describe the work or the company',
  name: 'Enter the name',
  issuer: 'Who issued it?',
  url: 'https://certificate-link.com',
  industry: 'e.g. Information Technology',
  website: 'https://company-website.com',
  designation: 'e.g. HR Manager',
  department: 'e.g. Human Resources',
  start_date: 'Select start date',
  end_date: 'Select end date',
  issued_on: 'Select issue date',
  responsibilities: 'List the daily responsibilities',
  qualifications: 'List the required qualifications',
  skills: 'e.g. React, Node.js, SQL',
  salary_min: 'e.g. 300000',
  salary_max: 'e.g. 600000',
  experience: 'e.g. 0, 2 or 1-2',
  deadline: 'Select the last date to apply',
  date: 'Select the interview date',
  meeting_link: 'https://meet.google.com/...',
  venue: 'Enter the interview address',
  notes: 'Anything the candidate should know',
  review: 'Share your experience with this company',
};

function validate(values, fields) {
  const errors = {};
  const get = (name) => String(values[name] ?? '').trim();

  fields.forEach(([name, title, type = 'text']) => {
    if (type === 'select' || type === 'custom') return;

    const label = title.replace(' *', '');
    const value = get(name);

    if (!value) {
      if (title.endsWith('*')) errors[name] = `${label} is required`;
      return;
    }
    if (type === 'url' && !/^https?:\/\/\S+\.\S+$/i.test(value)) {
      errors[name] = `${label} must be a full link starting with https://`;
    }
    if (type === 'tel' && !/^\+?[\d\s-]{10,15}$/.test(value)) {
      errors[name] = 'Enter a valid phone number with at least 10 digits';
    }
    if (type === 'number' && !/^\d{1,9}$/.test(value)) {
      errors[name] = `${label} must be a whole number, 0 or more`;
    }
    if (name === 'experience') {
      const match = value.match(/^(\d{1,2})(?:\s*-\s*(\d{1,2}))?$/);
      if (!match) errors[name] = 'Enter a number like 0 or 2, or a range like 1-2';
      else if (match[2] && Number(match[2]) < Number(match[1])) {
        errors[name] = 'Write the smaller number first, like 1-2';
      }
    }
  });

  if (get('start_date') && get('end_date') && get('end_date') < get('start_date')) {
    errors.end_date = 'End date must be on or after the start date';
  }
  if (get('salary_min') && get('salary_max') && Number(get('salary_max')) < Number(get('salary_min'))) {
    errors.salary_max = 'Maximum salary cannot be less than minimum salary';
  }
  if (get('deadline') && get('deadline') < new Date().toLocaleDateString('en-CA')) {
    errors.deadline = 'Choose today or a future date';
  }

  return errors;
}

function DateInput({ value, placeholder, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      {...props}
      value={value}
      placeholder={placeholder}
      type={focused || value ? 'date' : 'text'}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    />
  );
}

export default function RecordForm({ fields, initial = {}, onSave, label = 'Save', clear }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState({ text: '', failed: false });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(values, fields);
    setErrors(found);

    if (Object.keys(found).length) {
      setResult({ text: 'Please fix the highlighted fields', failed: true });
      const form = e.currentTarget;
      requestAnimationFrame(() =>
        form.querySelector('.invalid')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      );
      return;
    }

    setBusy(true);
    setResult({ text: '', failed: false });
    try {
      await onSave(values);
      if (clear) setValues({});
      setResult({ text: 'Saved successfully', failed: false });
    } catch (error) {
      setResult({ text: error.message, failed: true });
    }
    setBusy(false);
  };

  const control = (name, title, type, options) => {
    const set = (value) => {
      setValues((old) => ({ ...old, [name]: value }));
      setErrors((old) => ({ ...old, [name]: '' }));
    };

    if (type === 'custom') return options;

    if (type === 'select') {
      return (
        <Select
          label={title}
          value={values[name] || options[0]}
          options={options.map((option) => [option, option])}
          onChange={set}
        />
      );
    }

    const props = {
      value: values[name] ?? '',
      placeholder: PLACEHOLDERS[name],
      onChange: (e) => set(e.target.value),
      'aria-label': title,
      'aria-invalid': Boolean(errors[name]),
    };

    if (type === 'textarea') return <textarea rows="3" {...props} />;
    if (type === 'date') return <DateInput {...props} />;
    if (type === 'number') return <input type="number" min="0" {...props} />;
    return <input type={type} {...props} />;
  };

  return (
    <form className="grid-form" onSubmit={submit} noValidate>
      {fields.map(([name, title, type = 'text', options]) => (
        <div
          key={name}
          className={`field ${type === 'textarea' ? 'wide' : ''} ${errors[name] ? 'invalid' : ''}`}
        >
          <span>{title}</span>
          {control(name, title, type, options)}
          {errors[name] && (
            <small className="field-error" role="alert">{errors[name]}</small>
          )}
        </div>
      ))}
      <div className="wide form-end">
        <button className="btn" disabled={busy}>{busy ? 'Saving...' : label}</button>
        <span className={result.failed ? 'error' : ''} role="status">{result.text}</span>
      </div>
    </form>
  );
}