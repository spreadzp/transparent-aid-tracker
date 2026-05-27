import {
  IsString,
  IsNumber,
  IsOptional,
  IsDateString,
  Min,
  Length,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { CreateCampaignDto } from './create-campaign.dto';

export class UpdateCampaignDto extends PartialType(CreateCampaignDto) {
  @IsString()
  @IsOptional()
  @Length(3, 255)
  title?: string;

  @IsString()
  @IsOptional()
  @Length(10, 5000)
  description?: string;

  @IsString()
  @IsOptional()
  @Length(2, 100)
  category?: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  goalAmount?: number;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  // Status field intentionally excluded to prevent status changes via update
  // Status should be changed through dedicated status update endpoint
}
