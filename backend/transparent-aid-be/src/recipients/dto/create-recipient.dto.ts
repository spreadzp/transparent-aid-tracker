import {
  IsString,
  IsNotEmpty,
  IsOptional,
  Length,
  IsUrl,
} from 'class-validator';

export class CreateRecipientDto {
  @IsString()
  @IsNotEmpty()
  @Length(2, 255)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @Length(10, 500)
  did!: string;

  @IsString()
  @IsOptional()
  @Length(2, 100)
  region?: string;

  @IsUrl()
  @IsOptional()
  avatar?: string;

  @IsString()
  @IsOptional()
  @Length(10, 5000)
  description?: string;
}
