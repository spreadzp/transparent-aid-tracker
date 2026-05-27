import {
  IsNumber,
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  Min,
} from 'class-validator';
import { DonationCurrency } from '../../../generated/prisma/client';

export class CreateDonationDto {
  @IsString()
  @IsNotEmpty()
  campaignId!: string;

  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsEnum(DonationCurrency)
  @IsOptional()
  currency?: DonationCurrency;

  @IsString()
  @IsOptional()
  transactionHash?: string;

  @IsString()
  @IsOptional()
  blockNumber?: string;

  @IsString()
  @IsOptional()
  blockTimestamp?: string;

  @IsString()
  @IsOptional()
  gasUsed?: string;
}
