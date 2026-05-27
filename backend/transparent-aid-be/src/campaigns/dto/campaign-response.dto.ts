import { CampaignStatus } from '../../../generated/prisma/client';

export class CampaignResponseDto {
  id!: string;
  organizerId!: string;
  moderatorId!: string | null;
  title!: string;
  description!: string;
  category!: string | null;
  goalAmount!: number;
  currentAmount!: number;
  status!: CampaignStatus;
  startDate!: Date | null;
  endDate!: Date | null;
  blockchainAddress!: string | null;
  metadata!: Record<string, any> | null;
  createdAt!: Date;
  updatedAt!: Date;
}
