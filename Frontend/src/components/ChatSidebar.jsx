// src/components/ChatSidebar.jsx
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useChat } from '../context/ChatContext';
import { useTheme, tokens } from '../utils/theme';
import { Search, User, Plus, ArrowLeft, MessageSquare, X } from 'lucide-react';

const Spinner = () => (
  <div className="flex h-32 items-center justify-center" role="status" aria-label="Loading">
    <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#1670C9] border-t-transparent motion-reduce:animate-none dark:border-sky-400" />
  </div>
);

const Avatar = ({ name, size = 'h-11 w-11', text = 'text-base', online, ring }) => (
  <span className="relative shrink-0">
    <span
      className={`grid ${size} place-items-center rounded-full bg-gradient-to-br from-[#1670C9] to-[#349DFF] ${text} font-semibold text-white shadow-sm`}
    >
      {name?.charAt(0)?.toUpperCase() || '?'}
    </span>
    {online && (
      <span
        className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ${ring}`}
        title="Online"
        aria-label="Online"
      />
    )}
  </span>
);

const ChatSidebar = ({ onSelectChat }) => {
  const {
    conversations = [],
    onlineUsers = [],
    unreadCount = 0,
    searchMessages,
    fetchAvailableUsers,
  } = useChat();
  const { theme, isDark } = useTheme();
  const t = tokens[theme];

  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showUsersList, setShowUsersList] = useState(false);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [tab, setTab] = useState('all'); // all | unread

  const debounceRef = useRef(null);

  // Theme-dependent helpers
  const ring = isDark ? 'ring-[#0A0D13]' : 'ring-[#EFF4FA]';
  const rowHover = isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-[#F7FBFF]';
  const badge = isDark ? 'bg-sky-400 text-slate-950' : 'bg-[#1670C9] text-white';
  const inputCls = isDark
    ? 'bg-white/[0.04] border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-sky-400/20'
    : 'bg-white border-[#DCE7F3] text-[#10243C] placeholder:text-[#5D718A] focus:border-[#349DFF] focus:ring-[#349DFF]/25';

  useEffect(() => {
    // Preload colleagues (used for the "Online now" strip)
    Promise.resolve(fetchAvailableUsers?.())
      .then((users) => Array.isArray(users) && setAvailableUsers(users))
      .catch(() => {});
    return () => clearTimeout(debounceRef.current);
  }, [fetchAvailableUsers]);

  const isOnlineUser = useCallback(
    (id) => onlineUsers.some((x) => String(x) === String(id)),
    [onlineUsers],
  );

  /* ---------------------------- search ---------------------------- */
  const handleSearch = (value) => {
    setSearchTerm(value);
    if (showUsersList) return;

    clearTimeout(debounceRef.current);
    if (value.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchMessages?.(value);
        setSearchResults(results || []);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);
  };

  const clearSearch = () => {
    setSearchTerm('');
    setSearchResults([]);
    setIsSearching(false);
  };

  /* --------------------------- new chat --------------------------- */
  const handleStartNewChatClick = async () => {
    setShowUsersList(true);
    setSearchTerm('');
    setIsLoadingUsers(true);
    try {
      const users = await fetchAvailableUsers?.();
      if (Array.isArray(users)) setAvailableUsers(users);
    } catch (error) {
      console.error('Error fetching available users:', error);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const closeUsersList = () => {
    setShowUsersList(false);
    setSearchTerm('');
  };

  /* ---------------------------- helpers --------------------------- */
  const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const mins = Math.floor((Date.now() - date.getTime()) / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  const term = searchTerm.toLowerCase();

  const displayItems = useMemo(() => {
    if (searchTerm.length >= 2) return searchResults;
    return tab === 'unread' ? conversations.filter((c) => (c.unread_count || 0) > 0) : conversations;
  }, [searchTerm, searchResults, conversations, tab]);

  const filteredUsers = useMemo(
    () =>
      availableUsers.filter(
        (u) =>
          u.name?.toLowerCase().includes(term) ||
          u.department?.toLowerCase().includes(term) ||
          u.designation?.toLowerCase().includes(term),
      ),
    [availableUsers, term],
  );

  const onlineColleagues = useMemo(
    () => availableUsers.filter((u) => isOnlineUser(u.id)),
    [availableUsers, isOnlineUser],
  );

  const handleSelectChat = (chat) => {
    onSelectChat?.(chat);
    setShowUsersList(false);
    setSearchTerm('');
  };

  const openWithUser = (u) => {
    const existing = conversations.find(
      (c) => String((c.other_user || c)?.id) === String(u.id),
    );
    handleSelectChat(
      existing || {
        id: `new_${u.id}`,
        other_user: u,
        other_user_id: u.id,
        last_message: null,
        last_message_time: null,
        unread_count: 0,
      },
    );
  };

  /* ---------------------------- pieces ---------------------------- */
  const Empty = ({ icon: Icon, title, hint }) => (
    <div className="px-6 py-14 text-center">
      <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${t.card} ${t.faint}`}>
        <Icon className="h-6 w-6" />
      </span>
      <p className={`mt-3 text-sm font-medium ${t.text}`}>{title}</p>
      {hint && <p className={`mt-1 text-xs ${t.faint}`}>{hint}</p>}
    </div>
  );

  const Card = ({ name, subtitle, time, unread = 0, online, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 ${t.card} ${rowHover} hover:-translate-y-px focus:outline-none`}
    >
      <Avatar name={name} online={online} ring={ring} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={`truncate text-sm ${unread > 0 ? t.title : `font-medium ${t.text}`}`}>{name}</span>
          {time && (
            <span className={`shrink-0 text-[11px] ${unread > 0 ? t.tones.blue : t.faint}`}>{time}</span>
          )}
        </span>
        <span className={`block truncate text-xs ${unread > 0 ? `font-medium ${t.text}` : t.muted}`}>
          {subtitle}
        </span>
      </span>
      {unread > 0 && (
        <span
          className={`grid h-5 min-w-[1.25rem] shrink-0 place-items-center rounded-full px-1.5 text-[11px] font-semibold ${badge}`}
        >
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </button>
  );

  /* ----------------------------- render --------------------------- */
  return (
    <div className={`relative flex h-full flex-col ${t.page}`}>
      {/* Header + search */}
      <div className="px-4 pt-4 pb-3">
        {showUsersList ? (
          <div className="mb-3 flex items-center gap-2">
            <button
              type="button"
              onClick={closeUsersList}
              aria-label="Back to messages"
              className={`rounded-full p-1.5 ${t.iconBtn}`}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h2 className={`text-lg ${t.title}`}>New chat</h2>
          </div>
        ) : (
          <div className="mb-3 flex items-center justify-between">
            <h2 className={`text-lg ${t.title}`}>Messages</h2>
            {unreadCount > 0 && (
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge}`}>
                {unreadCount} unread
              </span>
            )}
          </div>
        )}

        <div className="relative">
          <Search className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${t.faint}`} />
          <input
            type="search"
            aria-label={showUsersList ? 'Search colleagues' : 'Search messages'}
            placeholder={showUsersList ? 'Search colleagues...' : 'Search messages...'}
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className={`w-full rounded-xl border py-2.5 pl-10 pr-9 text-sm outline-none transition focus:ring-2 ${inputCls}`}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 ${t.iconBtn}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Online now strip + tabs (conversation view only) */}
      {!showUsersList && !searchTerm && (
        <>
          {onlineColleagues.length > 0 && (
            <div className="px-4 pb-3">
              <p className={`mb-2 text-[11px] font-semibold uppercase tracking-wider ${t.faint}`}>Online now</p>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {onlineColleagues.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => openWithUser(u)}
                    className="flex w-14 shrink-0 flex-col items-center gap-1 focus:outline-none"
                    title={u.name}
                  >
                    <Avatar name={u.name} size="h-12 w-12" text="text-lg" online ring={ring} />
                    <span className={`w-full truncate text-center text-[11px] ${t.muted}`}>
                      {u.name?.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="px-4 pb-3">
            <div className={`grid grid-cols-2 rounded-xl text-xs font-semibold ${t.seg}`}>
              {[
                ['all', 'All'],
                ['unread', 'Unread'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`rounded-lg py-1.5 transition ${tab === key ? t.segOn : t.segOff}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* List */}
      <div className="flex-1 space-y-2 overflow-y-auto px-4 pb-20">
        {showUsersList ? (
          isLoadingUsers ? (
            <Spinner />
          ) : filteredUsers.length === 0 ? (
            <Empty
              icon={User}
              title="No colleagues found"
              hint={searchTerm ? 'Try a different name or department' : undefined}
            />
          ) : (
            filteredUsers.map((u) => (
              <Card
                key={u.id}
                name={u.name}
                subtitle={`${u.department || 'No department'} • ${u.designation || 'No position'}`}
                online={isOnlineUser(u.id)}
                onClick={() => openWithUser(u)}
              />
            ))
          )
        ) : isSearching ? (
          <Spinner />
        ) : displayItems.length === 0 ? (
          <Empty
            icon={searchTerm ? Search : MessageSquare}
            title={
              searchTerm
                ? 'No results found'
                : tab === 'unread'
                ? 'No unread messages'
                : 'No conversations yet'
            }
            hint={searchTerm || tab === 'unread' ? undefined : 'Tap + to start a conversation'}
          />
        ) : (
          displayItems.map((item) => {
            const user = item.other_user || item;
            return (
              <Card
                key={user?.id || item.id}
                name={user?.name || 'Unknown user'}
                subtitle={item.last_message || item.message || 'No messages yet'}
                time={formatTime(item.last_message_time || item.created_at)}
                unread={item.unread_count || 0}
                online={isOnlineUser(user?.id)}
                onClick={() => handleSelectChat(item)}
              />
            );
          })
        )}
      </div>

      {/* Floating new-chat button */}
      {!showUsersList && (
        <button
          type="button"
          onClick={handleStartNewChatClick}
          title="Start new chat"
          aria-label="Start new chat"
          className={`absolute bottom-4 right-4 rounded-full p-3.5 shadow-lg hover:scale-105 active:scale-95 ${t.endBtn}`}
        >
          <Plus className="h-5 w-5" />
        </button>
      )}
    </div>
  );
};

export default ChatSidebar;