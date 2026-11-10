import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import type { Wallet } from '../../prisma/generated/prisma/index.js';
import { PrismaService } from '../prisma/prisma.service.js';

interface BalanceResponse {
  userId: string;
  balance: Wallet['balance'];
}

interface DepositResponse {
  success: boolean;
  message: string;
  newBalance: Wallet['balance'];
}

@Injectable()
export class WalletService {
  constructor(private prisma: PrismaService) {}

  // Consultar saldo actual del usuario
  async getBalance(userId: string): Promise<BalanceResponse> {
  // 1. Asegurarnos de que el usuario exista en la tabla User (Creación perezosa para pruebas)
  let user = await this.prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    user = await this.prisma.user.create({
      data: {
        id: userId,
        // Agrega aquí los campos obligatorios de tu modelo User si los requiere (ej: email, username, etc.)
        email: `${userId}@kickspin.test`,
        fullName: userId,
        passwordHash: '!',
      },
    });
  }

  // 2. Buscar la billetera asociada
  let wallet = await this.prisma.wallet.findUnique({
    where: { userId },
  });

  // 3. Si no tiene billetera, la creamos con seguridad sabiendo que el User ya existe
  if (!wallet) {
    wallet = await this.prisma.wallet.create({
      data: {
        userId,
        balance: 0.00,
      },
    });
  }

  return { userId, balance: wallet.balance };
}

  // Depósito en efectivo gestionado por el Agente/Cajero autorizado
  async depositByCashier(userId: string, amount: number, cashierId: string): Promise<DepositResponse> {
    if (amount <= 0) {
      throw new BadRequestException('El monto a depositar debe ser mayor a cero.');
    }

    // Usamos una transacción de Prisma para garantizar la atomicidad financiera (ACID)
    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!user) {
        throw new NotFoundException('Usuario no encontrado.');
      }

      // Verificar que la billetera exista
      let wallet = await tx.wallet.findUnique({
        where: { userId },
      });

      if (!wallet) {
        // Si no tiene billetera creada, la inicializamos
        wallet = await tx.wallet.create({
          data: { userId, balance: 0.00 },
        });
      }

      // Actualizar el saldo sumando el efectivo recibido
      const updatedWallet = await tx.wallet.update({
        where: { userId },
        data: {
          balance: {
            increment: amount,
          },
        },
      });

      // Aquí puedes registrar el evento de auditoría del cajero físico
      console.log(`[CAJERO AUDIT] Cajero ${cashierId} acreditó ${amount} al usuario ${userId}`);

      return updatedWallet;
    });

    return {
      success: true,
      message: 'Depósito en efectivo acreditado exitosamente.',
      newBalance: result.balance,
    };
  }
}