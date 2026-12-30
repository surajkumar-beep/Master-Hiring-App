import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

export default function useData(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setData((await api(path)).data);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, setError, reload };
}