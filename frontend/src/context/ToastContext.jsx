import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleCheck, Info, TriangleAlert, X, Zap, Crown, UserPlus, UserMinus, Wifi, WifiOff, PartyPopper } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
  success: { icon: CircleCheck, ring: 'border-emerald-400/40', iconClass: 'text-emerald-300' },
  error: { icon: TriangleAlert, ring: 'border-rose-400/50', iconClass: 'text-rose-300' },
  info: { icon: Info, ring: 'border-violet-400/40', iconClass: 'text-violet-300' },
  submit: { icon: Zap, ring: 'border-fuchsia-400/50', iconClass: 'text-fuchsia-300' },
  host: { icon: Crown, ring: 'border-amber-300/50', iconClass: 'text-amber-300' },
  join: { icon: UserPlus, ring: 'border-sky-400/40', iconClass: 'text-sky-300' },
  leave: { icon: UserMinus, ring: 'border-slate-400/40', iconClass: 'text-slate-300' },
  reconnect: { icon: Wifi, ring: 'border-emerald-400/40', iconClass: 'text-emerald-300' },
  disconnect: { icon: WifiOff, ring: 'border-amber-400/40', iconClass: 'text-amber-300' },
  celebrate: { icon: PartyPopper, ring: 'border-pink-400/50', iconClass: 'text-pink-300' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const show = useCallback(
    (message, type = 'info', duration = 3500) => {
      idRef.current += 1;
      const id = idRef.current;
      setToasts((t) => [...t.slice(-3), { id, message, type }]);
      setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({
      show,
      success: (m) => show(m, 'success'),
      error: (m) => show(m, 'error', 4500),
      info: (m) => show(m, 'info'),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex flex-col items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const style = STYLES[t.type] || STYLES.info;
            const Icon = style.icon;
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: -24, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.9, transition: { duration: 0.18 } }}
                className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border bg-navy/85 px-4 py-3 text-sm shadow-2xl shadow-black/40 backdrop-blur-xl ${style.ring}`}
                role="status"
              >
                <Icon className={`h-5 w-5 shrink-0 ${style.iconClass}`} />
                <span className="flex-1 text-slate-100">{t.message}</span>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
