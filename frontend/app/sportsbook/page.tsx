'use client';

import React, { useEffect, useState } from 'react';

interface Odd {
  id: string;
  market: string;
  selection: string;
  value: number;
}

interface SportEvent {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  status: string;
  odds: Odd[];
}

export default function SportsbookPage() {
  const [events, setEvents] = useState<SportEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOdd, setSelectedOdd] = useState<{ eventId: string; oddId: string; selection: string; value: number; match: string } | null>(null);
  const [stake, setStake] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Cargar eventos activos desde el backend
  useEffect(() => {
    fetch('http://localhost:3000/sports/events')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setEvents(data);
      })
      .catch((err) => console.error('Error al cargar eventos:', err))
      .finally(() => setLoading(false));
  }, []);

  const handlePlaceBet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOdd) return;

    setLoading(true);
    setMessage('');
    setError('');

    try {
      // Nota: En producción, el token JWT se adjunta automáticamente desde las cookies o localStorage
      const token = localStorage.getItem('token'); 

      const response = await fetch('http://localhost:3000/sports/bet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Autenticación JWT protegida
        },
        body: JSON.stringify({
          eventId: selectedOdd.eventId,
          oddId: selectedOdd.oddId,
          stake: parseFloat(stake),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al procesar la apuesta');
      }

      setMessage(`¡Apuesta realizada con éxito! Ganancia potencial: CHF ${data.potentialWin.toFixed(2)}`);
      setSelectedOdd(null);
      setStake('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error de conexión con el servidor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 pb-24">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-extrabold bg-linear-to-r from-emerald-400 to-cyan-500 bg-clip-text text-transparent">
            KickSpin Sportsbook ⚽
          </h1>
          <p className="text-sm text-slate-400">Apuestas deportivas en vivo con liquidación ACID segura</p>
        </header>

        {loading && <p className="text-slate-400 text-center py-10">Cargando eventos deportivos...</p>}

        {/* Lista de Partidos */}
        <div className="space-y-4">
          {events.map((event) => (
            <div key={event.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs uppercase tracking-wider font-semibold text-emerald-400 bg-emerald-950/50 px-2.5 py-1 rounded-md border border-emerald-900">
                  {event.league}
                </span>
                <span className="text-xs text-slate-400 font-mono">{event.status}</span>
              </div>

              <div className="text-lg font-bold text-slate-200 mb-4">
                {event.homeTeam} vs {event.awayTeam}
              </div>

              {/* Botones de Cuotas (Odds) */}
              <div className="grid grid-cols-3 gap-3">
                {event.odds.map((odd) => (
                  <button
                    key={odd.id}
                    onClick={() => setSelectedOdd({
                      eventId: event.id,
                      oddId: odd.id,
                      selection: `${odd.market} - ${odd.selection}`,
                      value: Number(odd.value),
                      match: `${event.homeTeam} vs ${event.awayTeam}`
                    })}
                    className={`p-3 rounded-lg border text-center transition-all ${
                      selectedOdd?.oddId === odd.id
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    <span className="block text-xs opacity-75">{odd.selection}</span>
                    <span className="text-base font-mono font-bold">{Number(odd.value).toFixed(2)}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Boleto de Apuestas Flotante (Bet Slip) */}
        {selectedOdd && (
          <div className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 p-4 shadow-2xl backdrop-blur-md bg-opacity-95">
            <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-xs text-amber-400 font-semibold uppercase block">Boleto de Apuesta Seleccionado</span>
                <span className="text-sm font-medium">{selectedOdd.match} ({selectedOdd.selection})</span>
                <span className="text-xs text-slate-400 ml-2">Cuota: <strong className="text-white font-mono">{selectedOdd.value}</strong></span>
              </div>

              <form onSubmit={handlePlaceBet} className="flex items-center gap-3 w-full md:w-auto">
                <input
                  type="number"
                  step="1"
                  value={stake}
                  onChange={(e) => setStake(e.target.value)}
                  placeholder="Monto apuesta"
                  required
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono w-32 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-linear-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-bold text-sm rounded-lg shadow-md transition-all whitespace-nowrap"
                >
                  Apostar Ahora
                </button>
              </form>
            </div>
          </div>
        )}

        {message && <div className="mt-6 p-4 bg-emerald-950 border border-emerald-800 text-emerald-300 rounded-xl text-sm">{message}</div>}
        {error && <div className="mt-6 p-4 bg-rose-950 border border-rose-800 text-rose-300 rounded-xl text-sm">{error}</div>}
      </div>
    </div>
  );
}