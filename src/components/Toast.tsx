import React, {useEffect} from 'react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({toast, onDismiss}) => {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onDismiss, 5000);
    return () => window.clearTimeout(t);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div
      role="status"
      className="no-print w-full px-4 py-2 bg-[#F1F1EE] border-t border-[#ACA899] text-[12.5px] font-bold text-[#CC0000] text-left font-[Tahoma,Arial,sans-serif]"
    >
      {toast.text}
    </div>
  );
};

