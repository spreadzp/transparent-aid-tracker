import { IsNotEmpty, IsString } from 'class-validator';

export class VerifyDidDto {
  @IsString()
  @IsNotEmpty()
  did!: string;
}
