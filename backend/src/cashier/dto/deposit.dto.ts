import { IsNumber, IsPositive, IsString, IsNotEmpty } from 'class-validator';

export class DepositDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsNumber()
  @IsPositive()
  amount: number;

  @IsString()
  @IsNotEmpty()
  externalReference: string;
}