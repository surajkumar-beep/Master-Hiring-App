import { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function Select({ value, options, onChange, label }) {
  const [open, setOpen] = useState(false);
  const index = Math.max(0, options.findIndex(([key]) => key === value));

  const choose = (key) => {
    onChange(key);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') setOpen(false);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const move = e.key === 'ArrowDown' ? 1 : -1;
      onChange(options[(index + move + options.length) % options.length][0]);
    }
  };

  const onBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  };

  return (
    <div className={`select ${open ? 'open' : ''}`} onKeyDown={onKeyDown} onBlur={onBlur}>
      <button
        type="button"
        className="select-btn"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {options[index][1]}
        <ChevronDown size={18} />
      </button>
      {open && (
        <ul role="listbox">
          {options.map(([key, text], i) => (
            <li key={key} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={i === index}
                onClick={() => choose(key)}
              >
                {text}
                {i === index && <Check size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}