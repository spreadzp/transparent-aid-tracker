import { IsBoolean, IsOptional } from 'class-validator';

export class NotificationPreferencesDto {
  @IsBoolean()
  @IsOptional()
  donationReceived?: boolean;

  @IsBoolean()
  @IsOptional()
  donationCompleted?: boolean;

  @IsBoolean()
  @IsOptional()
  donationFailed?: boolean;

  @IsBoolean()
  @IsOptional()
  refundInitiated?: boolean;

  @IsBoolean()
  @IsOptional()
  refundCompleted?: boolean;

  @IsBoolean()
  @IsOptional()
  refundRejected?: boolean;

  @IsBoolean()
  @IsOptional()
  campaignCreated?: boolean;

  @IsBoolean()
  @IsOptional()
  campaignUpdated?: boolean;

  @IsBoolean()
  @IsOptional()
  campaignCompleted?: boolean;

  @IsBoolean()
  @IsOptional()
  emailEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  pushEnabled?: boolean;
}
