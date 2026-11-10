const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export async function fetchUserBalance(userId: string) {
  try {
    const res = await fetch(`${API_URL}/wallet/${userId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store', // Evita caché estática para datos financieros en tiempo real
    });

    if (!res.ok) {
      throw new Error('Error al obtener el saldo');
    }

    return await res.json();
  } catch (error) {
    console.error('API Error:', error);
    return null;
  }
}