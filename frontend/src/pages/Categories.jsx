import useData from '../components/useData.js';
import RecordForm from '../components/RecordForm.jsx';
import { api } from '../services/api.js';

const FIELDS = [['name', 'Category name *']];

export default function Categories() {
  const { data, error, setError, reload } = useData('/categories');

  if (!data) return <p className="muted">{error || 'Loading...'}</p>;

  const toggle = async (category) => {
    try {
      await api(
        `/categories/${category.id}`,
        { name: category.name, is_active: !category.is_active },
        'PUT'
      );
      await reload();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="stack">
      <section className="block">
        <h3>Add a category</h3>
        <RecordForm
          fields={FIELDS}
          clear
          label="Add"
          onSave={async (values) => {
            await api('/categories', values);
            await reload();
          }}
        />
      </section>

      <section className="block">
        <h3>Categories</h3>
        {error && <p className="error">{error}</p>}
        {data.map((category) => (
          <div className="entry" key={category.id}>
            <RecordForm
              fields={FIELDS}
              initial={category}
              label="Rename"
              onSave={async (values) => {
                await api(`/categories/${category.id}`, values, 'PUT');
                await reload();
              }}
            />
            <div className="entry-actions">
              <span>{category.is_active ? 'Active' : 'Inactive'}</span>
              <button className="text-btn" onClick={() => toggle(category)}>
                {category.is_active ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}