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
import { useTheme, tokens } from '../utils/theme';

const URL = `${config.FULL_API_URL}/notifications`;
const EMPTY = { items: [], unread: 0 };
const NotificationContext = createContext(null);

// Notification-only colours that theme.js has no token for. Same palette as the tokens.
const extras = {
  light: {
    divider: 'border-[#DCE7F3]',
    list: 'divide-[#DCE7F3]',
    read: 'hover:bg-[#F7FBFF]',
    unread: 'bg-[#EAF4FF] hover:bg-[#E3EDF8]',
    badge: 'bg-[#D11F45] text-white',
  },
  dark: {
    divider: 'border-white/[0.08]',
    list: 'divide-white/[0.08]',
    read: 'hover:bg-white/[0.06]',
    unread: 'bg-sky-400/10 hover:bg-sky-400/[0.16]',
    badge: 'bg-rose-400 text-slate-950',
  },
};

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
  const { theme } = useTheme();
  const t = tokens[theme];
  const x = extras[theme];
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
        className={`relative p-2 rounded-lg shadow-sm ${t.iconBtn}`}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unread > 0 && (
          <span className={`absolute -top-1 -right-1 min-w-5 h-5 px-1 flex items-center justify-center rounded-full text-xs font-bold tabular-nums ${x.badge}`}>
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {isOpen && createPortal(
        <div ref={panelRef} style={position} className={`fixed z-[60] overflow-hidden rounded-xl text-left !shadow-xl ${t.card}`}>
          <div className={`flex items-center justify-between px-4 py-3 border-b ${x.divider}`}>
            <h2 className={t.title}>Notifications</h2>
            {unread > 0 && (
              <button type="button" onClick={() => markRead('read-all')} className={`text-xs font-medium hover:underline ${t.tones.blue}`}>
                Mark all as read
              </button>
            )}
          </div>
          <ul className={`max-h-96 overflow-y-auto divide-y ${x.list}`}>
            {items.length === 0 && <li className={`px-4 py-8 text-center text-sm ${t.muted}`}>No notifications yet</li>}
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    setPosition(null);
                    open(item);
                  }}
                  className={`w-full text-left px-4 py-3 transition-colors ${item.is_read ? x.read : x.unread}`}
                >
                  <p className={`text-sm ${t.title}`}>{item.title}</p>
                  <p className={`text-sm break-words line-clamp-2 ${t.text}`}>{item.body}</p>
                  <p className={`mt-1 text-xs ${t.faint}`}>{new Date(item.created_at).toLocaleString()}</p>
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