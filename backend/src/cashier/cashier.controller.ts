import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { CashierService } from './cashier.service.js';
import { DepositDto } from './dto/deposit.dto.js';

@Controller('cashier')
export class CashierController {
  constructor(private readonly cashierService: CashierService) {}

  @Post('deposit')
  @HttpCode(HttpStatus.OK)
  async deposit(@Body() depositDto: DepositDto) {
    return await this.cashierService.deposit(
      depositDto.userId,
      depositDto.amount,
      depositDto.externalReference,
    );
  }
}