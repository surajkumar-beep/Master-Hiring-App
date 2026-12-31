export const label = (status) =>
  status.charAt(0) + status.slice(1).toLowerCase().replace('_', ' ');

export const dateTime = (value) =>
  new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function Row({ items }) {
  return (
    <dl className="facts aligned">
      {items.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value || 'Not added'}</dd>
        </div>
      ))}
    </dl>
  );
}