import { useState } from 'react';
import { Upload } from 'lucide-react';
import useData from '../components/useData.js';
import { api } from '../services/api.js';

const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export default function Resumes() {
  const { data, error, setError, reload } = useData('/resumes');
  const [busy, setBusy] = useState(false);

  const run = async (task) => {
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  const upload = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    run(async () => {
      await api('/resumes', form);
      await reload();
    });
  };

  const download = (id) =>
    run(async () => {
      const { data: link } = await api(`/resumes/${id}/link`);
      window.location.assign(link.url);
    });

  const change = (path, method) =>
    run(async () => {
      await api(path, undefined, method);
      await reload();
    });

  return (
    <div className="stack">
      <section className="block">
        <h3>Resumes</h3>

        {error && <p className="error" role="alert">{error}</p>}

        <label className="upload-zone">
          <Upload size={28} />
          <strong>{busy ? 'Please wait...' : 'Choose a resume file'}</strong>
          <span>PDF or DOCX, up to 5 MB</span>
          <input type="file" accept=".pdf,.docx" onChange={upload} disabled={busy} />
        </label>

        {data?.map((resume) => (
          <div className="entry" key={resume.id}>
            <dl>
              <div>
                <dt>File name</dt>
                <dd>{resume.title}</dd>
              </div>
              <div>
                <dt>Type</dt>
                <dd>{resume.title.split('.').pop().toUpperCase()}</dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{Math.ceil(resume.file_size / 1024)} KB</dd>
              </div>
              <div>
                <dt>Uploaded</dt>
                <dd>{formatDate(resume.created_at)}</dd>
              </div>
              <div>
                <dt>Default</dt>
                <dd>{resume.is_default ? 'Yes' : 'No'}</dd>
              </div>
            </dl>
            <div className="entry-actions">
              <button className="text-btn" disabled={busy} onClick={() => download(resume.id)}>
                Download
              </button>
              {!resume.is_default && (
                <button
                  className="text-btn"
                  disabled={busy}
                  onClick={() => change(`/resumes/${resume.id}/default`, 'PUT')}
                >
                  Set default
                </button>
              )}
              <button
                className="text-btn"
                disabled={busy}
                onClick={() => change(`/resumes/${resume.id}`, 'DELETE')}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}