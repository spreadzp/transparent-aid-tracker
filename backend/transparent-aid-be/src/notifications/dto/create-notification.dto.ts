import { IsString, IsNotEmpty, IsOptional, Length } from 'class-validator';

export class CreateNotificationDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @IsString()
  @IsNotEmpty()
  type!: string;

  @IsString()
  @IsNotEmpty()
  @Length(3, 255)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @Length(10, 5000)
  message!: string;

  @IsOptional()
  isRead?: boolean;
}
