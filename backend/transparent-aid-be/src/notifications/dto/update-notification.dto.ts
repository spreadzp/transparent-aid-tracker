import { IsString, IsOptional, Length } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { CreateNotificationDto } from './create-notification.dto';

export class UpdateNotificationDto extends PartialType(CreateNotificationDto) {
  @IsString()
  @IsOptional()
  @Length(3, 255)
  title?: string;

  @IsString()
  @IsOptional()
  @Length(10, 5000)
  message?: string;

  @IsOptional()
  isRead?: boolean;
}
