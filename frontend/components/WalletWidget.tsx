'use client';

import { useState, useEffect } from 'react';
import { fetchUserBalance } from '@/service/wallet'; // Ajusta la ruta según tu estructura

export default function WalletWidget({ userId }: { userId: string }) {
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadBalance = async () => {
    setLoading(true);
    const data = await fetchUserBalance(userId);
    if (data) {
      setBalance(data.balance);
    }
    setLoading(false);
  };

  useEffect(() => {
    const loadBalance: () => Promise<void> = async () => {
      setLoading(true);
      const data = await fetchUserBalance(userId);
      if (data) {
        setBalance(data.balance);
      }
      setLoading(false);
    };

    loadBalance();

    // Opcional: Polling ligero o WebSockets en el futuro para actualización en vivo
    const interval = setInterval(loadBalance, 10000); // Refresca cada 10s
    return () => clearInterval(interval);
  }, [userId]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl flex items-center justify-between text-white">
      <div>
        <p className="text-xs text-slate-400 uppercase tracking-wider">Saldo Disponible</p>
        <p className="text-2xl font-black text-emerald-400">
          {loading && balance === null ? (
            <span className="animate-pulse text-slate-600">Cargando...</span>
          ) : (
            `€ ${Number(balance).toFixed(2)}`
          )}
        </p>
      </div>
      <button 
        onClick={loadBalance}
        className="bg-emerald-600 hover:bg-emerald-500 text-white p-2 rounded-lg transition-colors text-sm font-semibold shadow-md active:scale-95"
      >
        🔄 Actualizar
      </button>
    </div>
  );
}