'use client';

import { useState, useEffect, useCallback } from 'react';
import CasinoGameModal from '@/components/CasinoGameModal'; // Importa el componente que acabamos de crear
import MockSlotGame from '@/components/MockSlotGame';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export default function Home() {
  const [balance, setBalance] = useState<number>(0);
  const [isLoadingBalance, setIsLoadingBalance] = useState<boolean>(true);
  
  // Estados para controlar el iFrame del juego
  const [activeGameUrl, setActiveGameUrl] = useState<string | null>(null);
  const [activeGameTitle, setActiveGameTitle] = useState<string>('');
  const [isSlotOpen, setIsSlotOpen] = useState<boolean>(false);

  const userId = "user-demo-123";

  const fetchBalance = useCallback(async () => {
    try {
      setIsLoadingBalance(true);
      const res = await fetch(`${API_BASE_URL}/wallet/${userId}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
      });

      if (!res.ok) throw new Error('Error al obtener saldo');

      const data = await res.json();
      if (data && typeof data.balance !== 'undefined') {
        setBalance(Number(data.balance));
      }
    } catch (err) {
      console.error('Error conectando al backend:', err);
    } finally {
      setIsLoadingBalance(false);
    }
  }, [userId]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchBalance();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchBalance]);

  // Lanzar juego y abrir el iFrame modal
  const launchCasinoGame = async (gameId: string, title: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/casino/launch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, gameId }),
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        setActiveGameTitle(title);
        setActiveGameUrl(data.gameUrl); // URL simulada o real del proveedor (ej. HTML5 slot URL)
      } else {
        alert(data.message || 'Error al iniciar el juego');
      }
    } catch (error) {
      console.error('Error de red al lanzar el juego:', error);
      alert('No se pudo conectar con el servidor de casino.');
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 md:p-10 relative">
      {/* Header / Barra Superior */}
      <header className="flex flex-col md:flex-row justify-between items-center border-b border-slate-800 pb-4 mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-wider text-emerald-400">KICKSPIN PWA</h1>
          <p className="text-xs text-slate-400">Plataforma-iGaming Entertainment AG</p>
        </div>

        <div className="bg-slate-900 px-5 py-3 rounded-2xl flex items-center gap-4 border border-slate-800 shadow-xl">
          <div>
            <span className="text-slate-400 text-xs block uppercase tracking-wider">Saldo Disponible</span>
            <span className="text-xl font-bold text-emerald-400">
              {isLoadingBalance ? (
                <span className="animate-pulse text-slate-500">Sincronizando...</span>
              ) : (
                `€ ${balance.toFixed(2)}`
              )}
            </span>
          </div>
          <button 
            onClick={fetchBalance}
            title="Actualizar saldo"
            className="bg-slate-800 hover:bg-slate-700 p-2 rounded-xl text-slate-300 transition-colors border border-slate-700 active:scale-95"
          >
            🔄
          </button>
        </div>
      </header>

      {/* Contenido Principal */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
        <div className="bg-slate-900/60 backdrop-blur-md p-6 rounded-3xl border border-slate-800 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">🎰</span>
              <h2 className="text-xl font-semibold text-amber-400">Gates of Olympus (Slot)</h2>
            </div>
            <p className="text-slate-400 text-sm mb-6">
              Tragamonedas principal conectada a transacciones ACID en tiempo real.
            </p>
          </div>
          <button 
            onClick={() => setIsSlotOpen(true)} 
            className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3.5 rounded-2xl transition-all shadow-lg shadow-amber-500/10 active:scale-[0.98]"
          >
            Jugar Slot Principal
          </button>
        </div>

        <div className="bg-slate-900/60 backdrop-blur-md p-6 rounded-3xl border border-slate-800 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">⚽</span>
              <h2 className="text-xl font-semibold text-sky-400">Apuestas Deportivas</h2>
            </div>
            <p className="text-slate-400 text-sm mb-6">
              Consulta las cuotas en tiempo real y arma tu boleto de apuestas.
            </p>
          </div>
          <button 
            onClick={() => alert('Módulo de apuestas deportivas enlazado.')} 
            className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold py-3.5 rounded-2xl transition-all duration-200 shadow-lg shadow-sky-500/10 active:scale-[0.98]"
          >
            Ver Partidos en Vivo
          </button>
        </div>
      </section>

      {/* RENDERIZADO CONDICIONAL DEL MODAL CON iFrame */}
      {activeGameUrl && (
        <CasinoGameModal
          gameUrl={activeGameUrl}
          gameTitle={activeGameTitle}
          onClose={() => {
            setActiveGameUrl(null);
            fetchBalance(); // Refresca el saldo al cerrar el juego por si hubo apuestas/premios
          }}
        />
      )}
      {/* // Renderizado condicional al final del return: */}
      {isSlotOpen && (
        <MockSlotGame
          userId={userId}
          initialBalance={balance}
          onBalanceChange={(newBal) => setBalance(newBal)}
          onClose={() => setIsSlotOpen(false)}
        />
      )}
    </main>
  );
}