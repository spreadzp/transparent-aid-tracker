import { IsString, IsNotEmpty, IsObject, IsOptional } from 'class-validator';

export class GenerateVideoDto {
  @IsString()
  @IsNotEmpty()
  compositionId!: string;

  @IsObject()
  @IsOptional()
  inputProps?: Record<string, any>;
}
