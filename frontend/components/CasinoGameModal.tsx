'use client';

import { useEffect } from 'react';

interface CasinoGameModalProps {
  gameUrl: string;
  gameTitle?: string;
  onClose: () => void;
}

export default function CasinoGameModal({ gameUrl, gameTitle = 'Casino Game', onClose }: CasinoGameModalProps) {
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'CLOSE_GAME') {
        onClose();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-2 md:p-6">
      <div className="w-full max-w-6xl bg-slate-900 border border-slate-800 rounded-t-2xl px-6 py-3 flex justify-between items-center shadow-lg">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></span>
          <h3 className="text-white font-bold tracking-wide text-sm md:text-base">{gameTitle}</h3>
        </div>
        
        <button
          onClick={onClose}
          className="bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white px-4 py-1.5 rounded-xl text-xs md:text-sm font-semibold transition-all border border-red-500/30 active:scale-95 cursor-pointer"
        >
          ✕ Salir del Juego
        </button>
      </div>

      <div className="w-full max-w-6xl h-[85vh] bg-black rounded-b-2xl border-x border-b border-slate-800 overflow-hidden shadow-2xl relative flex items-center justify-center">
        <iframe
          src={gameUrl}
          title={gameTitle}
          className="w-full h-full border-0 bg-black"
          allow="autoplay; fullscreen; encrypted-media; accelerometer; gyroscope"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        />
      </div>
    </div>
  );
}