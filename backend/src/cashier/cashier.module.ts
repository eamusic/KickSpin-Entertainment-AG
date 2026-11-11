import { Module } from '@nestjs/common';
import { CashierController } from './cashier.controller.js';
import { CashierService } from './cashier.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [CashierController],
  providers: [CashierService],
})
export class CashierModule {}