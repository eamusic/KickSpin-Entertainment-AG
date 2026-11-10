import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CasinoService {
  constructor(private prisma: PrismaService) {}

  // Generar la URL de sesión del juego (iFrame) para el usuario
  async launchGame(userId: string, gameId: string) {
    // 1. Validar que el usuario posea una billetera activa y saldo positivo
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet || Number(wallet.balance) <= 0) {
      throw new BadRequestException('Saldo insuficiente para iniciar sesión en el casino.');
    }

    // 2. Simulación de llamada al Agregador Open Source (ej. API interna del conector libre)
    // Aquí el agregador devuelve una URL segura con token de sesión para el iFrame
    const sessionToken = `session_${Math.random().toString(36).substring(2)}`;
    const gameLaunchUrl = `https://open-casino-aggregator.local/launch?game=${gameId}&token=${sessionToken}`;

    console.log(`[CASINO OPEN SOURCE] Sesión iniciada para usuario ${userId} en juego ${gameId}`);

    return {
      success: true,
      gameUrl: gameLaunchUrl,
      currentBalance: wallet.balance,
    };
  }

  // Webhook / Callback requerido por el agregador cuando el usuario realiza una apuesta o gana un premio
  async handleGameRoundCallback(userId: string, amount: number, type: 'BET' | 'WIN') {
    return await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { userId } });
      if (!wallet) throw new BadRequestException('Billetera no encontrada.');

      let newBalance = Number(wallet.balance);

      if (type === 'BET') {
        if (newBalance < amount) throw new BadRequestException('Fondos insuficientes para la jugada.');
        newBalance -= amount;
      } else if (type === 'WIN') {
        newBalance += amount;
      }

      const updatedWallet = await tx.wallet.update({
        where: { userId },
        data: { balance: newBalance },
      });

      return { success: true, balance: updatedWallet.balance };
    });
  }
}