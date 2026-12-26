// src/components/Chat/ChatHeader.jsx
import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, MoreVertical, User, BellOff, Trash2, Ban } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { useTheme, tokens } from '../utils/theme';

const ChatHeader = ({ user, onBack, onViewProfile, onMute, onClearChat, onBlock }) => {
    const { onlineUsers } = useChat();
    const { theme, isDark } = useTheme();
    const t = tokens[theme];
    const isOnline = onlineUsers.includes(user?.id);

    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    // Close the toggle menu when clicking outside or pressing Escape
    useEffect(() => {
        if (!menuOpen) return;
        const handleClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        const handleKey = (e) => e.key === 'Escape' && setMenuOpen(false);
        document.addEventListener('mousedown', handleClick);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleClick);
            document.removeEventListener('keydown', handleKey);
        };
    }, [menuOpen]);

    const menuItems = [
        { label: 'View profile', icon: User, onClick: onViewProfile },
        { label: 'Mute notifications', icon: BellOff, onClick: onMute },
        { label: 'Clear chat', icon: Trash2, onClick: onClearChat },
        { label: 'Block user', icon: Ban, onClick: onBlock, danger: true },
    ];

    const itemHover = isDark ? 'hover:bg-white/10' : 'hover:bg-[#EAF4FF]';

    return (
        <div className={`px-4 py-3 flex items-center justify-between ${t.topbar}`}>
            {/* Left: back + avatar + name */}
            <div className="flex items-center gap-3 min-w-0">
                <button
                    onClick={onBack}
                    className={`p-1.5 rounded-full ${t.iconBtn}`}
                    aria-label="Back"
                >
                    <ArrowLeft className="w-4 h-4" />
                </button>

                <div className="w-9 h-9 shrink-0 bg-gradient-to-br from-[#1670C9] to-[#349DFF] rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                    {user?.name?.charAt(0)?.toUpperCase() || '?'}
                </div>

                <h3
                    className="text-sm font-semibold truncate"
                    style={{ color: isDark ? '#10243C' : '#10243C' }}
                >
                    {user?.name || 'Unknown User'}
                </h3>
            </div>

            {/* Right: status badge + toggle menu */}
            <div className="flex items-center gap-2 shrink-0">
                <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                        isOnline
                            ? `bg-emerald-500/10 ${t.tones.emerald}`
                            : `${t.track} ${t.muted}`
                    }`}
                >
                    <span
                        className={`w-1.5 h-1.5 rounded-full ${
                            isOnline ? 'bg-emerald-500' : isDark ? 'bg-slate-500' : 'bg-[#8A9AAD]'
                        }`}
                    />
                    {isOnline ? 'Online' : 'Offline'}
                </span>

                <div className="relative" ref={menuRef}>
                    <button
                        onClick={() => setMenuOpen((open) => !open)}
                        className={`p-1.5 rounded-full ${t.iconBtn}`}
                        aria-label="More options"
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                    >
                        <MoreVertical className="w-4 h-4" />
                    </button>

                    {menuOpen && (
                        <div
                            role="menu"
                            className={`absolute right-0 mt-2 w-48 rounded-xl shadow-lg py-1 z-20 ${t.card}`}
                        >
                            {menuItems.map(({ label, icon: Icon, onClick, danger }) => (
                                <button
                                    key={label}
                                    role="menuitem"
                                    onClick={() => {
                                        onClick?.();
                                        setMenuOpen(false);
                                    }}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors ${itemHover} ${
                                        danger ? t.tones.rose : t.text
                                    }`}
                                >
                                    <Icon className="w-4 h-4" />
                                    {label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ChatHeader;