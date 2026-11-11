import { Controller, Get, Post, Body, HttpCode, HttpStatus, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { SportsbookService } from './sportsbook.service.js';
import { IsString, IsNotEmpty, IsNumber, IsPositive } from 'class-validator';

class PlaceBetDto {
  @IsString()
  @IsNotEmpty()
  eventId: string;

  @IsString()
  @IsNotEmpty()
  oddId: string;

  @IsNumber()
  @IsPositive()
  stake: number;
}

@Controller('sports')
export class SportsbookController {
  constructor(private readonly sportsbookService: SportsbookService) {}

  @Get('events')
  async getEvents() {
    return await this.sportsbookService.getActiveEvents();
  }

  @Post('bet')
  @UseGuards(AuthGuard('jwt')) // 🔒 Requiere que el usuario esté logueado en la PWA
  @HttpCode(HttpStatus.OK)
  async placeBet(@Req() req: any, @Body() dto: PlaceBetDto) {
    const userId = req.user.userId; // Extraído de forma segura del token JWT
    return await this.sportsbookService.placeBet(
      userId,
      dto.eventId,
      dto.oddId,
      dto.stake,
    );
  }
}