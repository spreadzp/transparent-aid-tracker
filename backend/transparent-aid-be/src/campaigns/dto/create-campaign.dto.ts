import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsDateString,
  Min,
  Length,
} from 'class-validator';

export class CreateCampaignDto {
  @IsString()
  @IsNotEmpty()
  @Length(3, 255)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @Length(10, 5000)
  description!: string;

  @IsString()
  @IsOptional()
  @Length(2, 100)
  category?: string;

  @IsNumber()
  @Min(1)
  goalAmount!: number;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;
}
