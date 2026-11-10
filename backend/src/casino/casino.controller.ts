import { Controller, Post, Body, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('casino')
export class CasinoController {
  constructor(private prisma: PrismaService) {}

  @Post('spin')
  async spinSlot(@Body() body: { userId: string; betAmount: number }) {
    const { userId, betAmount } = body;

    if (!betAmount || betAmount <= 0) {
      throw new BadRequestException('El monto de la apuesta debe ser mayor a 0.');
    }

    // Ejecutamos una transacción ACID en PostgreSQL
    return await this.prisma.$transaction(async (tx) => {
      // 1. Obtener la billetera del usuario con bloqueo/consulta atómica
      const wallet = await tx.wallet.findUnique({
        where: { userId },
      });

      if (!wallet) {
        throw new BadRequestException('Billetera no encontrada.');
      }

      const currentBalance = Number(wallet.balance);

      if (currentBalance < betAmount) {
        throw new BadRequestException('Saldo insuficiente para realizar esta apuesta.');
      }

      // 2. Lógica de resultado del juego (Mock/Algoritmo RNG simple)
      const isWin = Math.random() > 0.6; // 40% de probabilidad de ganar
      const multiplier = isWin ? 2.5 : 0; // Si gana, recupera 2.5x su apuesta
      const winAmount = betAmount * multiplier;
      
      // Saldo neto final
      const newBalance = currentBalance - betAmount + winAmount;

      // 3. Actualizar la billetera en la base de datos
      const updatedWallet = await tx.wallet.update({
        where: { userId },
        data: {
          balance: newBalance,
        },
      });

      return {
        success: true,
        betAmount,
        winAmount,
        isWin,
        newBalance: Number(updatedWallet.balance),
        message: isWin ? `¡Ganaste €${winAmount.toFixed(2)}!` : 'Inténtalo de nuevo.',
      };
    });
  }
}