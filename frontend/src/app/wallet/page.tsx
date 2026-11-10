'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function WalletPage() {
  const [balance, setBalance] = useState<number>(150.00); // Saldo de ejemplo
  const userId = "user-demo-123";

  return (
    <main className="min-h-screen bg-slate-900 text-white p-6">
      <header className="flex justify-between items-center mb-6">
        <Link href="/" className="text-emerald-400 font-semibold hover:underline">
          ← Volver al Inicio
        </Link>
        <h1 className="text-xl font-bold">Mi Billetera iGaming</h1>
      </header>

      <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 max-w-md mx-auto">
        <p className="text-slate-400 text-sm mb-1">Saldo Disponible</p>
        <h2 className="text-3xl font-bold text-emerald-400 mb-6">${balance.toFixed(2)} USD</h2>

        <div className="border-t border-slate-700 pt-4 mb-6">
          <h3 className="font-semibold text-slate-200 mb-2">Recarga en Efectivo (Cajero / Agente)</h3>
          <p className="text-xs text-slate-400 mb-4">
            Acércate a cualquier agente autorizado en Suiza o Europa para entregar efectivo sin comisiones bancarias y acreditar saldo instantáneamente.
          </p>
          <div className="bg-slate-900 p-4 rounded-xl text-center border border-slate-800">
            <span className="text-xs text-slate-500 block mb-1">Tu ID de Usuario para el Agente:</span>
            <code className="text-emerald-300 font-mono text-sm">{userId}</code>
          </div>
        </div>

        <button 
          onClick={() => alert('Generando código token de retiro para el cajero...')}
          className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-3 rounded-xl transition"
        >
          Solicitar Retiro en Efectivo
        </button>
      </div>
    </main>
  );
}