import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CashierService {
  constructor(private prisma: PrismaService) {}

  async deposit(userId: string, amount: number, externalReference: string) {
    if (amount <= 0) {
      throw new BadRequestException('El monto del depósito debe ser mayor a cero.');
    }

    // CORRECCIÓN: Cambiar $transactions por $transaction (en singular)
    return await this.prisma.$transaction(async (tx) => {
      // 1. Buscar la billetera del usuario
      const wallet = await tx.wallet.findUnique({ where: { userId } });
      if (!wallet) {
        throw new BadRequestException('Billetera de usuario no encontrada.');
      }

      // 2. Registrar la transacción de depósito
      const transaction = await tx.transaction.create({
        data: {
          userId,
          walletId: wallet.id,
          amount,
          type: 'DEPOSIT',
          status: 'COMPLETED',
          reference: externalReference,
        },
      });

      // 3. Actualizar el saldo de la billetera de forma atómica
      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balance: {
            increment: amount,
          },
        },
      });

      return {
        success: true,
        transactionId: transaction.id,
        newBalance: Number(updatedWallet.balance),
      };
    });
  }
}