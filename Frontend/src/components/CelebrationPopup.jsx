import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { Cake, Trophy, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { endpoints, getAuthHeaders } from '../config/api';
import { unseenAnnouncements } from '../utils/announcements';

const HIDDEN_ON = ['/login', '/signup', '/forgot-password', '/verify-otp', '/change-password', '/unauthorized'];

// shortcut: "seen" lives in this browser, so another device shows the popup once more; move to a table if that matters.
const readSeen = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};

const CelebrationPopup = () => {
  const { isAuthenticated, user, token } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const dialogRef = useRef(null);
  const canvasRef = useRef(null);
  const active = isAuthenticated && !HIDDEN_ON.includes(pathname);
  const seenKey = `announcementsSeen:${user?.email}`;

  useEffect(() => {
    if (!active) {
      setItems([]);
      return undefined;
    }
    let cancelled = false;
    fetch(endpoints.announcements.base, { headers: getAuthHeaders() })
      .then((res) => res.json())
      .then((body) => {
        if (!cancelled && body.success) setItems(unseenAnnouncements(body.data, readSeen(seenKey)));
      })
      .catch((error) => console.warn('Announcements unavailable:', error.message));
    return () => {
      cancelled = true;
    };
  }, [active, token, seenKey]);

  useEffect(() => {
    if (!items.length) return undefined;
    // showModal gives the focus trap, Escape and focus restore.
    dialogRef.current.showModal?.();
    // The canvas sits inside the dialog; a body-level canvas would be hidden behind the modal layer.
    const fire = confetti.create(canvasRef.current, { resize: true, disableForReducedMotion: true });
    const burst = (options) => fire({ particleCount: 90, spread: 75, startVelocity: 45, ...options });
    burst({ origin: { x: 0.5, y: 0.6 } });
    const timers = [
      setTimeout(() => burst({ angle: 60, origin: { x: 0, y: 0.7 } }), 350),
      setTimeout(() => burst({ angle: 120, origin: { x: 1, y: 0.7 } }), 700),
    ];
    return () => {
      timers.forEach(clearTimeout);
      fire.reset();
    };
  }, [items]);

  if (!active || !items.length) return null;

  const close = () => {
    const seen = [...readSeen(seenKey), ...items.map((item) => item.id)];
    localStorage.setItem(seenKey, JSON.stringify(seen.slice(-200)));
    setItems([]);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={close}
      aria-labelledby="celebration-title"
      className="w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 shadow-2xl backdrop:bg-black/50"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 h-screen w-screen" />
      <div className="relative bg-gradient-to-br from-[#349dff] to-[#1e87e6] px-6 pt-8 pb-6 text-center text-white">
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 p-2 rounded-lg text-white/80 hover:bg-white/15 hover:text-white">
          <X className="h-5 w-5" />
        </button>
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20">
          <Trophy className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 id="celebration-title" className="text-2xl font-bold">Congratulations! 🎉</h2>
      </div>
      <div className="p-6">
        <ul className="space-y-3 max-h-72 overflow-y-auto">
          {items.map((item) => {
            const Icon = item.birthday ? Cake : Trophy;
            return (
              <li key={item.id} className="flex gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="w-10 h-10 flex-shrink-0 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">{item.title}</p>
                  <p className="text-xs text-gray-500">{item.subtitle}</p>
                  {item.message && <p className="mt-1 text-sm text-gray-700 whitespace-pre-wrap break-words">{item.message}</p>}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={() => { close(); navigate('/announcements'); }}
            className="px-4 py-2 text-sm font-medium border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            View all
          </button>
          <button type="button" onClick={close} className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default CelebrationPopup;
