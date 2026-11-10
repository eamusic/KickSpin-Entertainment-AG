import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { WalletService } from './wallet.service.js';
import { SeedService } from './SeedService.js'; // Ajusta la ruta según tu estructura

@Controller('seed')
export class SeedController {
  constructor(private readonly seedService: SeedService) {}

  @Post('test-user')
  async createTestUser(
    @Body('userId') userId: string,
    @Body('email') email: string,
    @Body('username') username: string,
    @Body('initialBalance') initialBalance?: number,
  ) {
    return this.seedService.createTestUser(
      userId || 'user-demo-123',
      email || 'user-demo-123@kickspin.test',
      username || 'user-demo-123',
      initialBalance || 100.00, // Saldo inicial opcional para pruebas
    );
  }
}

@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get(':userId')
  async getBalance(
    @Param('userId') userId: string,
  ): Promise<Awaited<ReturnType<WalletService['getBalance']>>> {
    return await this.walletService.getBalance(userId);
  }

  @Post('cashier-deposit')
  async depositByCashier(
    @Body('userId') userId: string,
    @Body('amount') amount: number,
    @Body('cashierId') cashierId: string,
  ): Promise<Awaited<ReturnType<WalletService['depositByCashier']>>> {
    return await this.walletService.depositByCashier(userId, Number(amount), cashierId);
  }
}