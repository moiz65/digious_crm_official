// src/components/ChatInput.jsx
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useChat } from '../context/ChatContext'; // Path check kar lein (agar Chat folder me hai to ../../ hoga)
import {
  Send, Paperclip, X, Image as ImageIcon, File as FileIcon,
  Smile, MapPin, User as UserIcon, Film, Search, Loader2, Check,
} from 'lucide-react';

// Light Palette (ChatWindow ke colors ke mutabiq)
const P = {
  root:       'relative w-full bg-transparent',
  iconBtn:    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#5D718A] hover:bg-[#EFF4FA] hover:text-[#1670C9] transition-colors disabled:opacity-40',
  textarea:   'w-full resize-none rounded-2xl border-none bg-transparent py-1.5 px-2 max-h-32 min-h-[36px] text-[15px] leading-relaxed outline-none text-[#10243C] placeholder:text-[#5D718A]',
  sendBtn:    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1670C9] text-white shadow-md transition-all hover:bg-[#115FAC] active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed ml-1',
  popover:    'absolute bottom-full left-0 mb-2 z-50 w-[320px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#DCE7F3] bg-white shadow-[0_12px_32px_-8px_rgba(22,112,201,0.25)]',
  popHead:    'flex items-center justify-between border-b border-[#DCE7F3] px-3 py-2',
  popBody:    'p-3 max-h-64 overflow-y-auto',
  popTitle:   'text-[11px] font-bold uppercase tracking-[0.14em] text-[#5D718A]',
  input:      'w-full rounded-lg border border-[#DCE7F3] bg-white px-3 py-1.5 text-sm text-[#10243C] placeholder:text-[#5D718A] outline-none focus:border-[#349DFF] focus:ring-2 focus:ring-[#349DFF]/20',
  primaryBtn: 'inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1670C9] px-3 text-xs font-semibold text-white hover:bg-[#115FAC] disabled:opacity-40',
  ghostBtn:   'inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DCE7F3] bg-white px-3 text-xs font-semibold text-[#334960] hover:bg-[#EFF4FA]',
  listItem:   'flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm text-[#334960] hover:bg-[#EFF4FA]',
  emojiBtn:   'grid h-8 w-8 place-items-center rounded-md text-xl hover:bg-[#EFF4FA] leading-none',
};

const EMOJI_SET = ['😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇','🥰','😍','🤩','😘','😗','😙','😚','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🤐','🤨','😐','😑','😶','😏','😒','🙄','😬','🤥','😌','😔','😪','🤤','😴','😷','🤒','🤕','🤢','🤮','🤧','🥵','🥶','🥴','😵','🤯','🤠','🥳','😎','🤓','🧐','😕','😟','🙁','😮','😯','😲','😳','🥺','😦','😧','😨','😰','😥','😢','😭','😱','😖','😣','😞','😓','😩','😫','🥱','😤','😡','😠','🤬','👍','👎','👌','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','✋','🤚','🖐','🖖','👋','🤝','🙏','💪','🦾','❤️','🧡'];

const GIF_LIBRARY = [
  { id: 'g1', label: 'Thumbs up',  url: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif' },
  { id: 'g2', label: 'Clapping',   url: 'https://media.giphy.com/media/7rj2ZgttvgomY/giphy.gif' },
  { id: 'g3', label: 'Laughing',   url: 'https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif' },
  { id: 'g4', label: 'Waving',     url: 'https://media.giphy.com/media/ASd0Ukj0y3qMM/giphy.gif' },
  { id: 'g5', label: 'Party',      url: 'https://media.giphy.com/media/g9582DNuQppxC/giphy.gif' },
  { id: 'g6', label: 'Mind blown', url: 'https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif' },
];

const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const ChatInput = ({ onTyping }) => {
  const { currentChat, sendMessage, sendFile, fetchAvailableUsers } = useChat();

  const [message, setMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState('');
  const [openPanel, setOpenPanel] = useState(null);
  
  const [locating, setLocating] = useState(false);
  const [location, setLocation] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [contactLoading, setContactLoading] = useState(false);
  const [contactQuery, setContactQuery] = useState('');
  const [gifQuery, setGifQuery] = useState('');

  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const textareaRef = useRef(null);
  const rootRef = useRef(null);

  // Auto-grow textarea (Squish fix)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto'; // Reset first
    el.style.height = `${Math.min(el.scrollHeight, 130)}px`; // Grow up to 130px
  }, [message]);

  useEffect(() => {
    if (!openPanel) return;
    const onClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpenPanel(null);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [openPanel]);

  const handleTyping = (e) => {
    setMessage(e.target.value);
    if (error) setError('');
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    onTyping?.(true);
    typingTimeoutRef.current = setTimeout(() => onTyping?.(false), 2000);
  };

  const dispatchText = useCallback(async (text) => {
    if (!text || !currentChat?.other_user?.id) return false;
    const result = await sendMessage(currentChat.other_user.id, text);
    const ok = result === true || result?.ok === true;
    if (!ok) setError('Message failed to send.');
    return ok;
  }, [currentChat, sendMessage]);

  const handleSend = async () => {
    if (!message.trim() && !selectedFile) return;
    if (!currentChat?.other_user?.id) return;
    setError('');

    if (selectedFile) {
      setIsUploading(true);
      try {
        await sendFile(currentChat.other_user.id, selectedFile);
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      } catch (err) {
        setError('Failed to upload file.');
        setIsUploading(false);
        return;
      } finally {
        setIsUploading(false);
      }
    }

    if (message.trim()) {
      const ok = await dispatchText(message);
      if (ok) {
        setMessage('');
        onTyping?.(false);
      }
    }
  };

  const insertEmoji = (emoji) => {
    const el = textareaRef.current;
    if (!el) return setMessage((m) => m + emoji);
    const start = el.selectionStart ?? message.length;
    const end = el.selectionEnd ?? message.length;
    setMessage(message.slice(0, start) + emoji + message.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.selectionStart = el.selectionEnd = start + emoji.length;
    });
  };

  const sendGif = async (url) => { setOpenPanel(null); await dispatchText(url); };

  return (
    <div ref={rootRef} className="w-full p-2">
      {selectedFile && (
        <div className="mb-2 flex items-center justify-between rounded-xl bg-[#EFF4FA] px-3 py-2 text-sm">
          <div className="flex items-center gap-2 overflow-hidden">
            {selectedFile.type.startsWith('image/') ? <ImageIcon className="h-4 w-4 shrink-0 text-[#1670C9]" /> : <FileIcon className="h-4 w-4 shrink-0 text-[#5D718A]" />}
            <span className="truncate text-[#334960] font-medium">{selectedFile.name}</span>
            <span className="shrink-0 text-[11px] text-[#5D718A]">{formatBytes(selectedFile.size)}</span>
          </div>
          <button onClick={() => setSelectedFile(null)} className="p-1 text-[#4A6078] hover:bg-[#E4EDF7] rounded-full">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && <p className="mb-2 px-2 text-xs font-semibold text-rose-600">{error}</p>}

      {/* Popovers */}
      {openPanel === 'emoji' && (
        <div className={P.popover}>
          <div className={P.popHead}><span className={P.popTitle}>Emojis</span><button onClick={() => setOpenPanel(null)}><X className="h-4 w-4 text-[#5D718A]" /></button></div>
          <div className={`${P.popBody} grid grid-cols-8 gap-0.5`}>
            {EMOJI_SET.map((e, i) => <button key={i} onClick={() => insertEmoji(e)} className={P.emojiBtn}>{e}</button>)}
          </div>
        </div>
      )}

      {openPanel === 'gif' && (
        <div className={P.popover}>
          <div className={P.popHead}><span className={P.popTitle}>GIFs</span><button onClick={() => setOpenPanel(null)}><X className="h-4 w-4 text-[#5D718A]" /></button></div>
          <div className={P.popBody}>
            <div className="mb-2 grid grid-cols-3 gap-1.5">
              {GIF_LIBRARY.map(g => <button key={g.id} onClick={() => sendGif(g.url)}><img src={g.url} alt={g.label} className="h-16 w-full rounded-md object-cover" /></button>)}
            </div>
            <div className="flex gap-1.5">
              <input type="url" value={gifQuery} onChange={e => setGifQuery(e.target.value)} placeholder="Paste GIF URL..." className={P.input} />
              <button onClick={() => { sendGif(gifQuery); setGifQuery(''); }} disabled={!gifQuery} className={P.primaryBtn}>Send</button>
            </div>
          </div>
        </div>
      )}

      {/* COMPOSER BOX (Two Row Layout - Textarea Top, Icons Bottom) */}
      <div className="flex flex-col rounded-[24px] border border-[#DCE7F3] bg-white shadow-sm transition-all focus-within:border-[#349DFF] focus-within:ring-2 focus-within:ring-[#349DFF]/20 focus-within:shadow-md">
        
        {/* Top Row: Textarea */}
        <div className="px-2 pt-2 pb-1">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleTyping}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            placeholder="Type a message..."
            rows={1}
            className={P.textarea}
          />
        </div>

        {/* Bottom Row: Icons & Send Button */}
        <div className="flex items-center justify-between px-2 pb-2">
          <div className="flex items-center gap-0.5">
            <button onClick={() => fileInputRef.current?.click()} title="Attach" className={P.iconBtn}><Paperclip className="h-5 w-5" /></button>
            <button onClick={() => setOpenPanel('gif')} title="GIF" className={P.iconBtn}><Film className="h-5 w-5" /></button>
            <button onClick={() => setOpenPanel('emoji')} title="Emoji" className={P.iconBtn}><Smile className="h-5 w-5" /></button>
            <button onClick={() => setOpenPanel('location')} title="Location" className={P.iconBtn}><MapPin className="h-5 w-5" /></button>
            <button onClick={() => setOpenPanel('contact')} title="Contact" className={P.iconBtn}><UserIcon className="h-5 w-5" /></button>
            <input type="file" ref={fileInputRef} onChange={(e) => setSelectedFile(e.target.files[0])} className="hidden" />
          </div>

          <button
            onClick={handleSend}
            disabled={(!message.trim() && !selectedFile) || isUploading}
            className={P.sendBtn}
          >
            <Send className="h-5 w-5 ml-0.5" />
          </button>
        </div>

      </div>
    </div>
  );
};

export default ChatInput;