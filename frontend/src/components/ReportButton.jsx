import { useState } from 'react';
import { api } from '../services/api.js';

export default function ReportButton({ target }) {
  const [message, setMessage] = useState('');

  const report = async () => {
    const reason = window.prompt('Why are you reporting this?');
    if (reason === null) return;
    try {
      await api('/reports', { ...target, reason });
      setMessage('Report sent to the admin');
    } catch (e) {
      setMessage(e.message);
    }
  };

  return (
    <>
      {message && <span role="status">{message}</span>}
      <button className="text-btn" onClick={report}>Report</button>
    </>
  );
}