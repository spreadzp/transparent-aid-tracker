import { IsString, IsNumber, IsOptional, Min, Length } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { CreateRefundDto } from './create-refund.dto';

export class UpdateRefundDto extends PartialType(CreateRefundDto) {
  @IsString()
  @IsOptional()
  @Length(10, 1000)
  reason?: string;

  // Status field intentionally excluded to prevent status changes via update
  // Status should be changed through dedicated status update endpoint
}
