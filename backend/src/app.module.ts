import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { WalletModule } from './wallet/wallet.module.js';
import { CashierModule } from './cashier/cashier.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { CasinoModule } from './casino/casino.module.js';
import { SeedController } from './seed/seed.controller.js';
import { CasinoController } from './casino/casino.controller.js'; // <- Importar

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // <-- Esto carga el .env globalmente
    WalletModule, 
    CashierModule, 
    PrismaModule, 
    CasinoModule
  ],
  controllers: [AppController, SeedController, CasinoController], // <-- Agregar CasinoController aquí
  providers: [AppService],
})
export class AppModule {}
