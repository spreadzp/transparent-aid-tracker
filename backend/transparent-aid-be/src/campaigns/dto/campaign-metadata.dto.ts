import { IsObject, IsOptional } from 'class-validator';

/**
 * DTO for campaign metadata
 */
export class CampaignMetadataDto {
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * DTO for updating campaign metadata
 */
export class UpdateCampaignMetadataDto {
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
