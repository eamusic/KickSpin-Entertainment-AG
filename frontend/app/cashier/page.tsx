/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useState } from 'react';

export default function CashierPage() {
  const [userId, setUserId] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Simulación de registro de depósito en efectivo por parte del operador/agente o consulta
  const handleCashDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      // Referencia interna para control de caja física en el punto de venta
      const externalReference = `CASH-COUNTER-${Date.now()}`;

      const response = await fetch('http://localhost:3000/cashier/deposit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          amount: parseFloat(amount),
          externalReference,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al procesar la acreditación en efectivo');
      }

      setBalance(data.newBalance);
      setMessage(`¡Efectivo acreditado con éxito! Ref de Caja: ${externalReference} (ID Tx: ${data.transactionId})`);
      setAmount('');
    } catch (err: any) {
      setError(err.message || 'Error de conexión con el servidor backend');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold bg-linear-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
              KickSpin Cajero 💵
            </h1>
            <p className="text-xs text-slate-400">Gestión de Efectivo y Ventanilla</p>
          </div>
          {balance !== null && (
            <div className="text-right">
              <span className="text-xs text-slate-400 block">Saldo en Cuenta</span>
              <span className="text-xl font-mono text-emerald-400 font-bold">
                CHF {balance.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        <form onSubmit={handleCashDeposit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              ID o UUID de Usuario del Cliente
            </label>
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="Ej. c56a4180-65aa..."
              required
              className="w-full px-4 py-2 bg-slate-950 border border-slate-700 rounded-lg focus:outline-none focus:border-amber-400 text-sm font-mono"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Monto Recibido en Efectivo (CHF / EUR)
            </label>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
              className="w-full px-4 py-2 bg-slate-950 border border-slate-700 rounded-lg focus:outline-none focus:border-amber-400 text-sm font-mono"
            />
          </div>

          {/* Botones de montos rápidos para el cajero físico */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            {['20', '50', '100', '200'].map((quickAmount) => (
              <button
                type="button"
                key={quickAmount}
                onClick={() => setAmount(quickAmount)}
                className="py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded-md border border-slate-700 transition-colors"
              >
                +{quickAmount}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-3 bg-linear-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-bold rounded-lg shadow-lg transition-all disabled:opacity-50"
          >
            {loading ? 'Registrando Transacción...' : 'Acreditar Efectivo (ACID Secure)'}
          </button>
        </form>

        {message && (
          <div className="mt-4 p-3 bg-emerald-950/50 border border-emerald-800 text-emerald-300 text-xs rounded-lg">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-rose-950/50 border border-rose-800 text-rose-300 text-xs rounded-lg">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}