import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SportsbookService {
  constructor(private prisma: PrismaService) {}

  // Listar partidos próximos o en vivo con sus cuotas
  async getActiveEvents() {
    return await this.prisma.sportEvent.findMany({
      where: {
        status: { in: ['PENDING', 'LIVE'] },
      },
      include: {
        odds: true,
      },
    });
  }

  // Colocar una apuesta deportiva de forma atómica
  async placeBet(userId: string, eventId: string, oddId: string, stake: number) {
    if (stake <= 0) {
      throw new BadRequestException('El monto de la apuesta debe ser mayor a cero.');
    }

    return await this.prisma.$transaction(async (tx) => {
      // 1. Verificar billetera del usuario
      const wallet = await tx.wallet.findUnique({ where: { userId } });
      if (!wallet) {
        throw new NotFoundException('Billetera de usuario no encontrada.');
      }

      if (Number(wallet.balance) < stake) {
        throw new BadRequestException('Saldo insuficiente en la billetera para realizar la apuesta.');
      }

      // 2. Verificar la cuota y el evento
      const odd = await tx.odd.findUnique({
        where: { id: oddId },
        include: { event: true },
      });

      if (!odd || odd.eventId !== eventId) {
        throw new NotFoundException('La cuota o el evento deportivo no son válidos.');
      }

      if (odd.event.status !== 'PENDING' && odd.event.status !== 'LIVE') {
        throw new BadRequestException('El evento ya no acepta apuestas.');
      }

      const oddValue = Number(odd.value);
      const potentialWin = Number((stake * oddValue).toFixed(2));

      // 3. Descontar el saldo de la billetera (Stake)
      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balance: {
            decrement: stake,
          },
        },
      });

      // 4. Registrar el boleto de apuesta (Bet)
      const bet = await tx.bet.create({
        data: {
          userId,
          walletId: wallet.id,
          eventId,
          oddId,
          stake,
          potentialWin,
          status: 'PENDING',
        },
      });

      return {
        success: true,
        betId: bet.id,
        newBalance: Number(updatedWallet.balance),
        potentialWin,
      };
    });
  }
}