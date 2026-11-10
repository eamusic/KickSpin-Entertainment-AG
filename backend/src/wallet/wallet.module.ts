import { Module } from '@nestjs/common';
import { WalletController } from './wallet.controller.js';
import { WalletService } from './wallet.service.js';

@Module({
  imports: [], // Sin servicios sueltos aquí
  controllers: [WalletController],
  providers: [WalletService],
})
export class WalletModule {}