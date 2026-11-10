'use client';

import { useState } from 'react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

interface MockSlotGameProps {
  userId: string;
  initialBalance: number;
  onBalanceChange: (newBalance: number) => void;
  onClose: () => void;
}

export default function MockSlotGame({ userId, initialBalance, onBalanceChange, onClose }: MockSlotGameProps) {
  const [balance, setBalance] = useState<number>(initialBalance);
  const [spinning, setSpinning] = useState<boolean>(false);
  const [reels, setReels] = useState<string[]>(['🎰', '⚡', '👑']);
  const [resultMessage, setResultMessage] = useState<string>('¡Haz clic en Girar para apostar €2.00!');
  const [lastWin, setLastWin] = useState<number>(0);

  const symbols = ['⚡', '👑', '💎', '7️⃣', '🍒', '🍋'];

  const handleSpin = async () => {
    if (balance < 2.00) {
      setResultMessage('❌ Saldo insuficiente en la billetera.');
      return;
    }

    setSpinning(true);
    setResultMessage('Girando carretes en tiempo real...');
    setLastWin(0);

    // Animación visual de giro
    const spinInterval = setInterval(() => {
      setReels([
        symbols[Math.floor(Math.random() * symbols.length)],
        symbols[Math.floor(Math.random() * symbols.length)],
        symbols[Math.floor(Math.random() * symbols.length)],
      ]);
    }, 100);

    try {
      // Petición de la tirada a la API atómica en NestJS
      const res = await fetch(`${API_BASE_URL}/casino/spin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, betAmount: 2.00 }),
      });

      const data = await res.json();
      clearInterval(spinInterval);

      if (res.ok && data.success) {
        setBalance(data.newBalance);
        onBalanceChange(data.newBalance); // Actualiza el saldo en la PWA principal
        setLastWin(data.winAmount);

        if (data.isWin) {
          setReels(['⚡', '⚡', '⚡']); // Símbolos de victoria
          setResultMessage(`🎉 ¡GANASTE €${data.winAmount.toFixed(2)}!`);
        } else {
          setReels(['🍒', '🍋', '7️⃣']);
          setResultMessage('😢 No hubo suerte esta vez.');
        }
      } else {
        setResultMessage(data.message || 'Error procesando la apuesta.');
      }
    } catch (error) {
      clearInterval(spinInterval);
      console.error('Error al girar:', error);
      setResultMessage('Error de comunicación con la base de datos.');
    } finally {
      setSpinning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 text-center">
        {/* Header Modal */}
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></span>
            <h3 className="font-bold text-amber-400">Gates of Olympus (Demo Open-Source)</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-sm bg-slate-800 px-3 py-1 rounded-xl"
          >
            ✕ Salir
          </button>
        </div>

        {/* Display Saldo */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex justify-between items-center">
          <span className="text-slate-400 text-xs uppercase tracking-wider">Saldo de Cuenta</span>
          <span className="text-xl font-bold text-emerald-400">€ {balance.toFixed(2)}</span>
        </div>

        {/* Carretes de Tragamonedas */}
        <div className="bg-black/60 h-36 rounded-2xl border border-slate-800 flex items-center justify-center gap-4 text-5xl shadow-inner my-4">
          {reels.map((symbol, i) => (
            <div key={i} className="bg-slate-900 w-20 h-24 rounded-xl border border-slate-800 flex items-center justify-center shadow-lg">
              {symbol}
            </div>
          ))}
        </div>

        {/* Mensaje de Resultado */}
        <div className="h-8 flex items-center justify-center">
          <p className={`text-sm font-semibold ${lastWin > 0 ? 'text-emerald-400 animate-bounce' : 'text-slate-300'}`}>
            {resultMessage}
          </p>
        </div>

        {/* Botón de Tirada */}
        <button
          onClick={handleSpin}
          disabled={spinning}
          className="w-full bg-linear-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black py-4 rounded-2xl transition-all shadow-lg shadow-amber-500/20 active:scale-95 disabled:opacity-50 cursor-pointer text-lg tracking-wider"
        >
          {spinning ? 'PROCESANDO APUESTA...' : 'APOSTAR €2.00 Y GIRAR'}
        </button>
      </div>
    </div>
  );
}