// src/components/Chat/ChatDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useChat } from '../context/ChatContext';
import ChatSidebar from './ChatSidebar';
import ChatWindow from './ChatWindow';
import { MessageCircle, X, Minus, Sun, Moon } from 'lucide-react';
import { useTheme, tokens } from '../utils/theme';

const ChatDashboard = () => {
    const {
        currentChat,
        selectChat,
        unreadCount,
        clearCurrentChat,
        conversations,
    } = useChat();
    const { theme, isDark, toggle } = useTheme();
    const t = tokens[theme];
    const [isOpen, setIsOpen] = useState(false);

    // Opened from a chat notification.
    useEffect(() => {
        const open = ({ detail }) => {
            setIsOpen(true);
            const conversation = (conversations || []).find(
                (c) => c.other_user?.id === detail
            );
            if (conversation) selectChat(conversation);
        };
        window.addEventListener('open-chat', open);
        return () => window.removeEventListener('open-chat', open);
    }, [conversations, selectChat]);

    const handleClose = () => {
        setIsOpen(false);
        clearCurrentChat();
    };

    const ringOffset = isDark ? 'ring-[#0A0D13]' : 'ring-white';

    // Collapsed: floating launcher button
    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                aria-label="Open messages"
                className={`fixed bottom-6 right-6 z-50 rounded-full p-4 shadow-lg hover:scale-110 active:scale-95 ${t.endBtn}`}
            >
                <div className="relative">
                    <MessageCircle className="w-6 h-6" />
                    {unreadCount > 0 && (
                        <span
                            className={`absolute -top-3 -right-3 bg-rose-500 text-white text-xs font-medium rounded-full min-w-[20px] h-5 px-1 flex items-center justify-center ring-2 ${ringOffset}`}
                        >
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </div>
            </button>
        );
    }

    // Expanded: chat panel
    return (
        <div
            className={`fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-2rem)] h-[550px] max-h-[calc(100vh-3rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden ${t.card}`}
        >
            {/* Top bar: brand gradient, same family as the dashboard hero */}
            <div className={`relative overflow-hidden flex items-center justify-between px-4 py-2.5 ${t.hero.wrap}`}>
                <div className={`pointer-events-none absolute -top-10 -right-6 h-24 w-24 rounded-full ${t.hero.glowA}`} />

                <div className="relative flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 opacity-90" />
                    <span className="text-sm font-semibold tracking-wide">Messages</span>
                    {unreadCount > 0 && (
                        <span className={`text-xs font-medium rounded-full px-2 py-0.5 ${t.hero.pill}`}>
                            {unreadCount > 99 ? '99+' : unreadCount} new
                        </span>
                    )}
                </div>

                <div className="relative flex items-center gap-1">
                    {/* <button
                        onClick={toggle}
                        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                        title={isDark ? 'Light mode' : 'Dark mode'}
                        className="p-1.5 hover:bg-white/20 rounded-full transition-colors"
                    >
                        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    </button> */}
                    <button
                        onClick={() => setIsOpen(false)}
                        aria-label="Minimize"
                        title="Minimize"
                        className="p-1.5 hover:bg-white/20 rounded-full transition-colors"
                    >
                        <Minus className="w-4 h-4" />
                    </button>
                    <button
                        onClick={handleClose}
                        aria-label="Close"
                        title="Close"
                        className="p-1.5 hover:bg-white/20 rounded-full transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Body */}
            {currentChat ? (
                <div className="flex-1 flex flex-col overflow-hidden min-h-0">
                    <ChatWindow onBack={() => clearCurrentChat()} />
                </div>
            ) : (
                <div className="flex-1 overflow-hidden min-h-0">
                    <ChatSidebar onSelectChat={selectChat} />
                </div>
            )}
        </div>
    );
};

export default ChatDashboard;