import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

export const notify = (message: string, type: ToastType = 'success') => {
  const event = new CustomEvent('apex-notify', { detail: { message, type } });
  window.dispatchEvent(event);
};

const Notification = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback(({ message, type }: { message: string, type: ToastType }) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    
    // Auto remove after 5 seconds - Fixed the "disappearing in milliseconds" issue
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  useEffect(() => {
    const handleEvent = (e: any) => addToast(e.detail);
    window.addEventListener('apex-notify', handleEvent);
    return () => window.removeEventListener('apex-notify', handleEvent);
  }, [addToast]);

  return (
    <div className="fixed top-24 right-8 z-[2000] flex flex-col gap-4 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.9, transition: { duration: 0.2 } }}
            className={`
              pointer-events-auto
              flex items-center gap-4 p-4 rounded-2xl border shadow-2xl backdrop-blur-xl min-w-[320px] max-w-[400px]
              ${toast.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 
                toast.type === 'error' ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 
                'bg-blue-500/10 border-blue-500/20 text-blue-400'}
            `}
          >
            <div className="shrink-0">
              {toast.type === 'success' && <CheckCircle size={20} />}
              {toast.type === 'error' && <AlertCircle size={20} />}
              {toast.type === 'info' && <Info size={20} />}
            </div>
            <p className="flex-1 text-sm font-bold tracking-tight">{toast.message}</p>
            <button 
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="p-1 hover:bg-white/5 rounded-lg transition-colors"
            >
              <X size={16} className="opacity-50 hover:opacity-100" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default Notification;
