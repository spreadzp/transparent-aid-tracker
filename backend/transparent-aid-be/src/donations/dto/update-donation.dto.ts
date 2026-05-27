import { PartialType } from '@nestjs/mapped-types';
import { CreateDonationDto } from './create-donation.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { DonationStatus } from '../../../generated/prisma/client';

export class UpdateDonationDto extends PartialType(CreateDonationDto) {
  @IsEnum(DonationStatus)
  @IsOptional()
  status?: DonationStatus;
}
