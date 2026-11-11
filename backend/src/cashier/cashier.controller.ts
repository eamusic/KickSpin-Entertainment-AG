import { Controller, Post, Body, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CashierService } from './cashier.service.js';
import { DepositDto } from './dto/deposit.dto.js';
import { RolesGuard, Roles } from '../auth/roles.guard.js';

@Controller('cashier')
@UseGuards(AuthGuard('jwt'), RolesGuard) // Protege todo el controlador con JWT y validación de roles
export class CashierController {
  constructor(private readonly cashierService: CashierService) {}

  @Post('deposit')
  @Roles('CASHIER', 'ADMIN') // 🔒 Solo personal autorizado por el operador físico puede registrar efectivo
  @HttpCode(HttpStatus.OK)
  async deposit(@Body() depositDto: DepositDto) {
    return await this.cashierService.deposit(
      depositDto.userId,
      depositDto.amount,
      depositDto.externalReference,
    );
  }
}