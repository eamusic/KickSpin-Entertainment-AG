import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SeedService {
  constructor(private prisma: PrismaService) {}

  async createTestUser(userId: string, email: string, username: string, initialBalance: number = 0) {
    // Usamos una transacción ACID para asegurar que si falla la wallet, el usuario tampoco quede huérfano
    return await this.prisma.$transaction(async (tx) => {
      // 1. Verificar si el usuario ya existe
      const existingUser = await tx.user.findUnique({
        where: { id: userId },
      });

      if (existingUser) {
        throw new ConflictException(`El usuario con ID ${userId} ya existe en el sistema.`);
      }

      // 2. Crear el usuario
      const newUser = await tx.user.create({
        data: {
          id: userId,
          email,
          fullName: username,
          passwordHash: '!', // Para pruebas, no se requiere un hash real
        },
      });

      // 3. Crear su billetera asociada con el saldo inicial
      const newWallet = await tx.wallet.create({
        data: {
          userId: newUser.id,
          balance: initialBalance,
        },
      });

      return {
        success: true,
        message: 'Usuario de prueba y billetera creados exitosamente.',
        user: newUser,
        wallet: newWallet,
      };
    });
  }
}