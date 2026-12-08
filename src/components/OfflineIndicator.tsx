import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white shadow-lg border border-amber-400/50 print:hidden">
      <WifiOff size={14} className="shrink-0" />
      <span>Mất kết nối mạng — Đang dùng dữ liệu bộ nhớ đệm</span>
    </div>
  );
};
