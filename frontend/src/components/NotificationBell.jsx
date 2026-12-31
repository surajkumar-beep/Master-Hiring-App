import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import useData from './useData.js';
import { socket, useSocket } from '../services/socket.js';

export default function NotificationBell() {
  const { data, reload } = useData('/notifications');
  const navigate = useNavigate();
  const location = useLocation();

  useSocket('notification', reload);

  useEffect(() => {
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    reload();
  }, [location, reload]);

  return (
    <button
      className="icon-btn bell"
      onClick={() => navigate('/dashboard/notifications')}
      aria-label="Notifications"
    >
      <Bell size={18} />
      {data?.unread > 0 && <b className="count">{data.unread}</b>}
    </button>
  );
}