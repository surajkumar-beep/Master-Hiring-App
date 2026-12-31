import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Send, ArrowLeft } from 'lucide-react';
import useData from '../components/useData.js';
import { Avatar } from '../components/Parts.jsx';
import { dateTime } from '../components/Row.jsx';
import { useSocket } from '../services/socket.js';
import { api } from '../services/api.js';

function Chat({ id, name, onChange, onBack }) {
  const { data, error, setError, reload } = useData(`/messages/conversations/${id}`);
  const [text, setText] = useState('');
  const box = useRef(null);

  const refresh = useCallback(async () => {
    await reload();
    onChange();
  }, [reload, onChange]);

  useSocket('message', refresh);

  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
    onChange();
  }, [data, onChange]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await api(`/messages/conversations/${id}`, { body: text });
      setText('');
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <header className="wa-head">
        <button className="wa-back" onClick={onBack} aria-label="Back to chats">
          <ArrowLeft size={20} />
        </button>
        <Avatar name={name} />
        <strong>{name}</strong>
      </header>

      <div className="wa-messages" ref={box}>
        {data?.length === 0 && <p className="muted">No messages yet. Say hello.</p>}
        {data?.map((message) => (
          <div className={`bubble ${message.mine ? 'mine' : ''}`} key={message.id}>
            <p>{message.body}</p>
            <small>{dateTime(message.created_at)}</small>
          </div>
        ))}
      </div>

      {error && <p className="error">{error}</p>}
      <form className="wa-input" onSubmit={send}>
        <input
          placeholder="Type a message"
          value={text}
          maxLength={2000}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn" aria-label="Send">
          <Send size={18} />
        </button>
      </form>
    </>
  );
}

export default function Messages() {
  const list = useData('/messages/conversations');
  const contacts = useData('/messages/contacts');
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const id = params.get('c');

  useSocket('message', list.reload);

  const chats = list.data || [];
  const active = chats.find((chat) => chat.id === id);
  const term = search.trim().toLowerCase();
  const matches = (item) => item.full_name.toLowerCase().includes(term);

  const newPeople = term
    ? (contacts.data || []).filter(
        (person) => matches(person) && !chats.some((chat) => chat.user_id === person.id)
      )
    : [];

  const start = async (userId) => {
    setError('');
    try {
      const { data } = await api('/messages/conversations', { user_id: userId });
      await list.reload();
      setSearch('');
      setParams({ c: data.id });
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className={`wa ${active ? 'open' : ''}`}>
      <aside className="wa-list">
        <h3>Chats</h3>
        <label className="wa-search">
          <Search size={18} />
          <input
            placeholder="Search or start a new chat"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {(error || list.error) && <p className="error">{error || list.error}</p>}

        <div className="wa-scroll">
          {chats.filter(matches).map((chat) => (
            <button
              key={chat.id}
              className={`wa-item ${chat.id === id ? 'active' : ''}`}
              onClick={() => setParams({ c: chat.id })}
            >
              <Avatar name={chat.full_name} />
              <span className="wa-text">
                <strong>{chat.full_name}</strong>
                <small>{chat.last_message || 'No messages yet'}</small>
              </span>
              <span className="wa-meta">
                <small>{new Date(chat.updated_at).toLocaleDateString('en-IN')}</small>
                {chat.unread > 0 && chat.id !== id && <b className="wa-unread">{chat.unread}</b>}
              </span>
            </button>
          ))}

          {newPeople.map((person) => (
            <button key={person.id} className="wa-item" onClick={() => start(person.id)}>
              <Avatar name={person.full_name} />
              <span className="wa-text">
                <strong>{person.full_name}</strong>
                <small>Start a new chat</small>
              </span>
            </button>
          ))}

          {!chats.length && !term && (
            <p className="muted">Search a name to start a new chat.</p>
          )}
        </div>
      </aside>

      <section className="wa-chat">
        {active ? (
          <Chat
            key={id}
            id={id}
            name={active.full_name}
            onChange={list.reload}
            onBack={() => setParams({})}
          />
        ) : (
          <p className="wa-empty muted">Select a chat to start messaging.</p>
        )}
      </section>
    </div>
  );
}