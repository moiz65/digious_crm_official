// src/components/Chat/ChatWindow.jsx
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { useChat } from '../context/ChatContext';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import ChatHeader from './ChatHeader';
import { Loader, ArrowDown } from 'lucide-react';

const NEAR_BOTTOM_PX = 120;

/* ------------------------------------------------------------------ *
 *  LIGHT-ONLY theme tokens (mirrors utils/theme.js → tokens.light)
 *  Kept locally so this file doesn't depend on the theme store at all.
 * ------------------------------------------------------------------ */
const T = {
  page:     'bg-[#EFF4FA] text-[#334960] antialiased',
  card:     'bg-white border border-[#DCE7F3] shadow-[0_1px_3px_rgba(16,36,60,0.06)]',
  title:    'text-[#10243C] font-semibold tracking-tight',
  text:     'text-[#334960]',
  muted:    'text-[#4A6078]',
  faint:    'text-[#5D718A]',
  track:    'bg-[#E3EDF8]',
  tileIcon: 'text-[#1670C9]',
  endBtn:   'bg-[#1670C9] text-white hover:bg-[#115FAC] shadow-sm transition-colors duration-200',
  chart: {
    area:    '#1670C9',
    areaTop: '#349DFF',
  },
};

// Layout and motion only. Colours come from the T object above.
const STYLES = `
.cw {
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
}

/* Aura */
.cw-aura { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.cw-aura span {
    position: absolute;
    width: 75%;
    aspect-ratio: 1;
    border-radius: 50%;
    opacity: .18;
    transition: opacity .6s ease, transform .9s ease;
}
.cw-aura span:nth-child(1) { top: -20%; right: -25%; background: radial-gradient(closest-side, var(--cw-accent), transparent); }
.cw-aura span:nth-child(2) { top: 35%; left: -40%; background: radial-gradient(closest-side, var(--cw-accent-2), transparent); }
.cw-aura span:nth-child(3) { bottom: -20%; right: -15%; background: radial-gradient(closest-side, var(--cw-accent), transparent); }
.cw--typing .cw-aura span { opacity: .34; }
.cw--typing .cw-aura span:nth-child(2) { transform: translate(18%, 22%) scale(1.15); }

/* Floating header and composer */
.cw-island {
    position: relative;
    z-index: 2;
    flex-shrink: 0;
    margin: 10px 12px;
}
.cw-island--top { border-radius: 22px; z-index: 3; }
.cw-island--bottom {
    border-radius: 28px;
    transition: border-color .3s ease, outline-color .3s ease;
    outline: 3px solid transparent;
}
.cw-island--bottom:focus-within {
    outline-color: color-mix(in srgb, var(--cw-accent) 35%, transparent);
}
.cw .cw-island > * {
    background: transparent;
    border: 0;
    box-shadow: none;
    border-radius: inherit;
}

/* Messages */
.cw-stage { position: relative; flex: 1; min-height: 0; }
.cw-scroll {
    height: 100%;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    overflow-anchor: none;
    scrollbar-width: thin;
    scrollbar-color: color-mix(in srgb, var(--cw-accent) 35%, transparent) transparent;
    -webkit-mask-image: linear-gradient(transparent, #000 20px, #000 calc(100% - 16px), transparent);
    mask-image: linear-gradient(transparent, #000 20px, #000 calc(100% - 16px), transparent);
}
.cw-content {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 100%;
    max-width: 760px;
    margin: 0 auto;
    padding: 18px 16px;
}
.cw-content > :first-child { margin-top: auto; }
.cw-message { animation: cw-in .24s ease-out; }

.cw-day { display: flex; align-items: center; gap: 12px; margin: 14px 0 6px; }
.cw-day::before, .cw-day::after {
    content: '';
    flex: 1;
    height: 1px;
    background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--cw-accent) 35%, transparent));
}
.cw-day::after { transform: scaleX(-1); }
.cw-day span { font-size: 12px; font-weight: 600; }

/* Typing: a small voice-like wave */
.cw-typing {
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 4px;
    height: 40px;
    padding: 0 16px;
    border-radius: 20px 20px 20px 6px;
}
.cw-typing span {
    width: 4px;
    height: 18px;
    border-radius: 4px;
    background: linear-gradient(var(--cw-accent-2), var(--cw-accent));
    animation: cw-wave 1s ease-in-out infinite;
}
.cw-typing span:nth-child(2) { animation-delay: .1s; }
.cw-typing span:nth-child(3) { animation-delay: .2s; }
.cw-typing span:nth-child(4) { animation-delay: .3s; }
.cw-typing span:nth-child(5) { animation-delay: .4s; }

.cw-jump {
    position: absolute;
    bottom: 10px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border: 0;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
}

/* Loading and empty states */
.cw-more { display: flex; justify-content: center; padding: 8px; }
.cw-spin { animation: cw-spin .9s linear infinite; }

.cw-skeleton { display: flex; flex-direction: column; gap: 12px; }
.cw-skeleton i {
    width: 58%;
    height: 46px;
    border-radius: 20px;
    animation: cw-pulse 1.3s ease-in-out infinite;
}
.cw-skeleton i:nth-child(even) { align-self: flex-end; width: 44%; }

.cw-empty { margin-bottom: auto; padding: 24px; text-align: center; }
.cw-empty h3 { margin: 18px 0 4px; font-size: 18px; font-weight: 700; }
.cw-empty p { margin: 0; font-size: 14px; }
.cw-orb {
    width: 84px;
    height: 84px;
    margin: 0 auto;
    border-radius: 50%;
    background: conic-gradient(from 210deg, var(--cw-accent), var(--cw-accent-2), #8ac8ff, var(--cw-accent));
    box-shadow: 0 18px 40px -14px var(--cw-accent);
}

@keyframes cw-in { from { opacity: 0; transform: translateY(6px); } }
@keyframes cw-wave { 0%, 100% { transform: scaleY(.35); } 50% { transform: scaleY(1); } }
@keyframes cw-spin { to { transform: rotate(360deg); } }
@keyframes cw-pulse { 50% { opacity: .45; } }

@media (max-width: 480px) {
    .cw-island { margin: 8px; }
    .cw-content { padding: 14px 12px; }
}
@media (prefers-reduced-motion: reduce) {
    .cw *, .cw *::before, .cw *::after { animation: none !important; transition: none !important; }
}
`;

// Adjust the field names if your messages use something else
const getMessageDate = (message) => {
    const raw = message.created_at || message.timestamp;
    const date = raw ? new Date(raw) : null;
    return date && !Number.isNaN(date.getTime()) ? date : null;
};

const formatDay = (date) => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

    return date.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        ...(date.getFullYear() !== today.getFullYear() && { year: 'numeric' }),
    });
};

const ChatWindow = ({ onBack }) => {
    const {
        currentChat,
        messages,
        isLoading,
        fetchChatHistory,
        sendTyping,
        markAsRead,
        typingStatus,
        socket,
        isConnected,
        setMessages,
    } = useChat();

    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [showJump, setShowJump] = useState(false);
    const [newCount, setNewCount] = useState(0);

    const messagesContainerRef = useRef(null);
    const contentRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const hasMarkedReadRef = useRef(false);
    const stickToBottomRef = useRef(true);
    const lastScrollTopRef = useRef(0);
    const lastMessageIdRef = useRef(null);
    const prependRef = useRef(null);
    const chatIdRef = useRef(null);

    const user = currentChat?.other_user;
    const visibleMessages = messages.filter(Boolean);
    const isOtherTyping = user ? typingStatus[user.id] === true : false;

    // Reset per-chat state (keep this above the other effects)
    useLayoutEffect(() => {
        chatIdRef.current = user?.id;
        hasMarkedReadRef.current = false;
        stickToBottomRef.current = true;
        lastMessageIdRef.current = null;
        prependRef.current = null;
        setPage(1);
        setHasMore(true);
        setLoadingMore(false);
        setShowJump(false);
        setNewCount(0);
    }, [user?.id]);

    // Listen for new messages and files while the chat is open
    useEffect(() => {
        if (!socket || !isConnected) return;

        const appendIfCurrentChat = (item) => {
            if (user?.id !== item.from_user) return;
            setMessages((prev) =>
                prev.some((m) => m?.id === item.id) ? prev : [...prev, item]
            );
        };

        socket.on('new_message', appendIfCurrentChat);
        socket.on('new_file', appendIfCurrentChat);

        return () => {
            socket.off('new_message', appendIfCurrentChat);
            socket.off('new_file', appendIfCurrentChat);
        };
    }, [socket, isConnected, user?.id, setMessages]);

    // Mark messages as read when chat opens
    useEffect(() => {
        if (user?.id && currentChat?.unread_count > 0 && !hasMarkedReadRef.current) {
            hasMarkedReadRef.current = true;
            markAsRead(user.id);
        }
    }, [user?.id, currentChat?.unread_count]);

    const scrollToBottom = (behavior = 'auto') => {
        const el = messagesContainerRef.current;
        if (!el) return;
        stickToBottomRef.current = true;
        setShowJump(false);
        setNewCount(0);
        el.scrollTo({ top: el.scrollHeight, behavior });
    };

    // Keep the scroll position right when messages change
    useLayoutEffect(() => {
        const el = messagesContainerRef.current;
        if (!el || visibleMessages.length === 0) return;

        const snapshot = prependRef.current;
        if (snapshot && visibleMessages[0].id !== snapshot.firstId) {
            el.scrollTop = el.scrollHeight - snapshot.height + snapshot.top;
            prependRef.current = null;
        }

        const last = visibleMessages[visibleMessages.length - 1];
        const previousId = lastMessageIdRef.current;
        if (last.id === previousId) return;
        lastMessageIdRef.current = last.id;

        const isMine = last.from_user !== user?.id;

        if (previousId === null) {
            scrollToBottom();
        } else if (stickToBottomRef.current || isMine) {
            scrollToBottom('smooth');
        } else {
            const previousIndex = visibleMessages.findIndex((m) => m.id === previousId);
            if (previousIndex === -1) {
                scrollToBottom();
            } else {
                setNewCount((n) => n + visibleMessages.length - 1 - previousIndex);
                setShowJump(true);
            }
        }
    }, [messages]);

    // Stay at the bottom when images load or the typing bubble appears
    useEffect(() => {
        if (!contentRef.current || typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(() => {
            const el = messagesContainerRef.current;
            if (el && stickToBottomRef.current) el.scrollTop = el.scrollHeight;
        });
        observer.observe(contentRef.current);
        return () => observer.disconnect();
    }, [user?.id]);

    useEffect(() => () => clearTimeout(typingTimeoutRef.current), []);

    const loadMoreMessages = async () => {
        const el = messagesContainerRef.current;
        if (!el || !hasMore || loadingMore || isLoading || visibleMessages.length === 0) return;

        const chatId = user.id;
        const nextPage = page + 1;
        prependRef.current = {
            firstId: visibleMessages[0].id,
            height: el.scrollHeight,
            top: el.scrollTop,
        };
        setLoadingMore(true);

        try {
            const result = await fetchChatHistory(chatId, nextPage);
            if (chatIdRef.current !== chatId) return;

            if (result && result.messages.length > 0) {
                setPage(nextPage);
                setHasMore(result.hasMore);
            } else {
                prependRef.current = null;
                setHasMore(false);
            }
        } finally {
            if (chatIdRef.current === chatId) setLoadingMore(false);
        }
    };

    const handleScroll = (e) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
        const distance = scrollHeight - scrollTop - clientHeight;
        const scrolledUp = scrollTop < lastScrollTopRef.current;
        lastScrollTopRef.current = scrollTop;

        if (distance < NEAR_BOTTOM_PX) {
            stickToBottomRef.current = true;
            setShowJump(false);
            setNewCount(0);
        } else if (scrolledUp) {
            stickToBottomRef.current = false;
            setShowJump(true);
        }

        if (scrollTop < 50) loadMoreMessages();
    };

    const handleTyping = (isTypingNow) => {
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        if (user?.id) {
            sendTyping(user.id, isTypingNow);
        }

        if (isTypingNow) {
            typingTimeoutRef.current = setTimeout(() => {
                if (user?.id) {
                    sendTyping(user.id, false);
                }
            }, 2000);
        }
    };

    if (!user) {
        return null;
    }

    let previousDay = null;

    return (
        <div
            className={`cw ${T.page} ${isOtherTyping ? 'cw--typing' : ''}`}
            style={{ '--cw-accent': T.chart.area, '--cw-accent-2': T.chart.areaTop }}
        >
            <style>{STYLES}</style>

            <div className="cw-aura" aria-hidden="true">
                <span />
                <span />
                <span />
            </div>

            <div className={`cw-island cw-island--top ${T.card}`}>
                <ChatHeader user={user} onBack={onBack} />
            </div>

            <div className="cw-stage">
                <div
                    ref={messagesContainerRef}
                    onScroll={handleScroll}
                    className="cw-scroll chat-messages-scroll"
                >
                    <div ref={contentRef} className="cw-content">
                        {loadingMore && (
                            <div className="cw-more" role="status" aria-label="Loading older messages">
                                <Loader size={18} className={`cw-spin ${T.tileIcon}`} />
                            </div>
                        )}

                        {isLoading && visibleMessages.length === 0 && (
                            <div className="cw-skeleton" role="status" aria-label="Loading messages">
                                {[0, 1, 2, 3].map((i) => (
                                    <i key={i} className={T.track} />
                                ))}
                            </div>
                        )}

                        {!isLoading && visibleMessages.length === 0 && (
                            <div className="cw-empty">
                                <div className="cw-orb" aria-hidden="true" />
                                <h3 className={T.title}>No messages yet</h3>
                                <p className={T.muted}>Send the first one to start the conversation.</p>
                            </div>
                        )}

                        {visibleMessages.map((message, index) => {
                            const date = getMessageDate(message);
                            const day = date?.toDateString();
                            const showDay = day && day !== previousDay;
                            if (day) previousDay = day;

                            return (
                                <React.Fragment key={message.id || index}>
                                    {showDay && (
                                        <div className="cw-day">
                                            <span className={T.muted}>{formatDay(date)}</span>
                                        </div>
                                    )}
                                    <div className="cw-message">
                                        <MessageBubble message={message} />
                                    </div>
                                </React.Fragment>
                            );
                        })}

                        {isOtherTyping && (
                            <div className={`cw-typing ${T.card}`} role="status" aria-label="Typing">
                                <span /><span /><span /><span /><span />
                            </div>
                        )}
                    </div>
                </div>

                {showJump && (
                    <button
                        type="button"
                        className={`cw-jump ${T.endBtn}`}
                        onClick={() => scrollToBottom('smooth')}>
                        <ArrowDown size={16} />
                        {newCount > 0 ? `${newCount} new` : 'Latest'}
                    </button>
                )}
            </div>

            <div className={`cw-island cw-island--bottom ${T.card}`}>
                <ChatInput onTyping={handleTyping} />
            </div>
        </div>
    );
};

export default ChatWindow;