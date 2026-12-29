import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle({ fallback, className = '' }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('mh-theme') || fallback);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('mh-theme', next);
    setTheme(next);
  };

  return (
    <button type="button" className={`icon-btn ${className}`} onClick={toggle} aria-label="Change theme">
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}