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
  logo_url: 'https://link-to-logo.png',
  designation: 'e.g. HR Manager',
  department: 'e.g. Human Resources',
  start_date: 'Select start date',
  end_date: 'Select end date',
  issued_on: 'Select issue date',
};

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
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await onSave(values);
      if (clear) setValues({});
      setMessage('Saved');
    } catch (error) {
      setMessage(error.message);
    }
    setBusy(false);
  };

  const control = (name, title, type, options) => {
    const set = (value) => setValues((old) => ({ ...old, [name]: value }));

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
      required: title.endsWith('*'),
      'aria-label': title,
    };

    if (type === 'textarea') return <textarea rows="3" {...props} />;
    if (type === 'date') return <DateInput {...props} />;
    return <input type={type} {...props} />;
  };

  return (
    <form className="grid-form" onSubmit={submit}>
      {fields.map(([name, title, type = 'text', options]) => (
        <div key={name} className={`field ${type === 'textarea' ? 'wide' : ''}`}>
          <span>{title}</span>
          {control(name, title, type, options)}
        </div>
      ))}
      <div className="wide form-end">
        <button className="btn" disabled={busy}>{busy ? 'Saving...' : label}</button>
        <span role="status">{message}</span>
      </div>
    </form>
  );
}