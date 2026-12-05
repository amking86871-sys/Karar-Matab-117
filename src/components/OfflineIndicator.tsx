import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-[110] flex items-center gap-2 rounded-xl bg-[#054223] border border-[#facc15]/60 px-3.5 py-2 text-xs font-bold text-white shadow-xl">
      <WifiOff className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
      <span>Offline Mode — Cached store data is active</span>
    </div>
  );
};
