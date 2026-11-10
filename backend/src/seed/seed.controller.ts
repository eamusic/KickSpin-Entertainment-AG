import { Controller, Post, Body, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('seed')
export class SeedController {
  constructor(private prisma: PrismaService) {}

  @Post('test-user')
  async createTestUser(
    @Body('userId') userId: string,
    @Body('email') email: string,
    @Body('username') username: string,
    @Body('initialBalance') initialBalance?: number,
  ) {
    const targetUserId = userId || 'user-demo-123';
    
    // Usamos una transacción ACID para asegurar atomicidad
    return await this.prisma.$transaction(async (tx) => {
      // 1. Verificamos si ya existe el usuario
      const existingUser = await tx.user.findUnique({
        where: { id: targetUserId },
      });

      if (existingUser) {
        throw new ConflictException(`El usuario con ID ${targetUserId} ya existe.`);
      }

      // 2. Creamos el usuario cumpliendo con el modelo
      const newUser = await tx.user.create({
        data: {
          id: targetUserId,
          email: email || `${targetUserId}@kickspin.test`,
          passwordHash: 'dummy_hash_for_testing',
          fullName: username || 'Swiss Demo Player',
          isVerified: true,
        },
      });

      // 3. Creamos su billetera asociada automáticamente
      const newWallet = await tx.wallet.create({
        data: {
          userId: newUser.id,
          balance: initialBalance || 250.00,
          currency: 'EUR',
        },
      });

      return {
        success: true,
        message: 'Usuario de prueba y billetera creados exitosamente en kickspin_db.',
        user: newUser,
        wallet: newWallet,
      };
    });
  }
}