// The one consumer of server notifications: live socket events, desktop alert and the sidebar bell.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { config, getAuthHeaders } from '../config/api';
import { showDesktopNotification } from '../utils/desktopNotifications';
import { notificationLink } from '../utils/notificationLinks';

const URL = `${config.FULL_API_URL}/notifications`;
const EMPTY = { items: [], unread: 0 };
const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated, token, role } = useAuth();
  const { socket, currentChat } = useChat();
  const navigate = useNavigate();
  const [data, setData] = useState(EMPTY);
  const chatRef = useRef(null);
  chatRef.current = currentChat?.other_user?.id;

  const load = useCallback(() => {
    if (!isAuthenticated) return setData(EMPTY);
    return fetch(URL, { headers: getAuthHeaders() })
      .then((res) => res.json())
      .then((body) => body.success && setData(body.data))
      .catch((error) => console.warn('Notifications unavailable:', error.message));
  }, [isAuthenticated]);

  useEffect(() => {
    load();
  }, [load, token]);

  const markRead = useCallback(
    (path) => fetch(`${URL}/${path}`, { method: 'PUT', headers: getAuthHeaders() }).then(load, () => {}),
    [load],
  );

  const open = useCallback(
    (item) => {
      if (!item.is_read) markRead(`${item.id}/read`);
      if (item.type === 'chat') {
        window.dispatchEvent(new CustomEvent('open-chat', { detail: item.actor_id }));
        return;
      }
      const link = notificationLink(item.type, role);
      if (link) navigate(link);
    },
    [markRead, navigate, role],
  );
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (!socket || !isAuthenticated) return undefined;
    const received = (item) => {
      load();
      // Already reading that conversation: no popup.
      if (item.type === 'chat' && chatRef.current === item.actor_id && document.hasFocus()) return;
      showDesktopNotification(item.body, 'info', `n${item.id}`, {
        title: item.title,
        onClick: () => openRef.current(item),
      });
    };
    socket.on('notification', received);
    socket.on('notifications_changed', load);
    socket.on('connect', load); // catch up on anything sent while disconnected
    return () => {
      socket.off('notification', received);
      socket.off('notifications_changed', load);
      socket.off('connect', load);
    };
  }, [socket, isAuthenticated, load]);

  return (
    <NotificationContext.Provider value={{ ...data, open, markRead }}>
      {children}
    </NotificationContext.Provider>
  );
};

const BellButton = ({ context }) => {
  const { items, unread, open, markRead } = context;
  // Panel position while open. It is portalled because the sidebar clips and transforms its children.
  const [position, setPosition] = useState(null);
  const ref = useRef(null);
  const panelRef = useRef(null);
  const isOpen = position !== null;
  const toggle = () => {
    if (isOpen) return setPosition(null);
    const rect = ref.current.getBoundingClientRect();
    const width = Math.min(352, window.innerWidth - 16);
    return setPosition({ width, top: rect.bottom + 8, left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) });
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    const close = (event) => {
      const inside = ref.current.contains(event.target) || panelRef.current?.contains(event.target);
      if (event.type === 'keydown' ? event.key === 'Escape' : !inside) setPosition(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [isOpen]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={toggle}
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={isOpen}
        className="relative p-2 rounded-lg bg-white/70 border border-blue-200/40 shadow-sm text-slate-600 hover:bg-white hover:text-blue-600"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-xs font-bold">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {isOpen && createPortal(
        <div ref={panelRef} style={position} className="ui-card fixed z-[60] overflow-hidden bg-white text-left shadow-xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Notifications</h2>
            {unread > 0 && (
              <button type="button" onClick={() => markRead('read-all')} className="text-xs font-medium text-blue-600 hover:underline">
                Mark all as read
              </button>
            )}
          </div>
          <ul className="max-h-96 overflow-y-auto divide-y divide-gray-100">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-gray-500">No notifications yet</li>}
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    setPosition(null);
                    open(item);
                  }}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${item.is_read ? '' : 'bg-blue-50'}`}
                >
                  <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                  <p className="text-sm text-gray-600 break-words line-clamp-2">{item.body}</p>
                  <p className="mt-1 text-xs text-gray-400">{new Date(item.created_at).toLocaleString()}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>,
        document.body,
      )}
    </div>
  );
};

/** Renders nothing outside the provider (e.g. in isolated tests). */
export const NotificationBell = () => {
  const context = useContext(NotificationContext);
  return context ? <BellButton context={context} /> : null;
};
