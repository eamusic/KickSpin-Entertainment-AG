import { Module } from '@nestjs/common';
import { CasinoController } from './casino.controller.js';
import { CasinoService } from './casino.service.js';

@Module({
  controllers: [CasinoController],
  providers: [CasinoService]
})
export class CasinoModule {}
