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
    const t = window.setTimeout(onDismiss, 10000);
    return () => window.clearTimeout(t);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <p
      role="status"
      onClick={onDismiss}
      className="no-print text-[12.5px] font-bold text-[#CC0000] text-left py-0.5 font-[Tahoma,Arial,sans-serif] cursor-pointer"
    >
      {toast.text}
    </p>
  );
};

