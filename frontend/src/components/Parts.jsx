import Row from './Row.jsx';

export const day = (value) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Not added';

export const isLink = (url) => /^https?:\/\//i.test(url || '');

export const initials = (name) =>
  name.split(' ').slice(0, 2).map((word) => word[0]).join('').toUpperCase();

export const Avatar = ({ name }) => <b className="avatar">{initials(name)}</b>;

export const Part = ({ title, children }) => (
  <div className="part">
    <h4>{title}</h4>
    {children}
  </div>
);

export function Records({ items, columns, empty = 'Not added' }) {
  if (!items?.length) return <p className="muted">{empty}</p>;
  return items.map((item) => <Row key={item.id} items={columns(item)} />);
}

export const educationColumns = (e) => [
  ['Institute', e.institute],
  ['Course', [e.degree, e.field].filter(Boolean).join(', ')],
  ['Duration', `${day(e.start_date)} - ${day(e.end_date)}`],
  ['Grade', e.grade],
];

export const experienceColumns = (x) => [
  ['Company', x.company_name],
  ['Job title', x.title],
  ['Start date', day(x.start_date)],
  ['End date', day(x.end_date)],
];