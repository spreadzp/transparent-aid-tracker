import {
  DonationStatus,
  DonationCurrency,
} from '../../../generated/prisma/client';

export class DonationResponseDto {
  id!: string;
  amount!: number;
  currency!: DonationCurrency;
  status!: DonationStatus;
  donorId!: string;
  campaignId!: string;
  transactionHash!: string | null;
  blockNumber!: string | null;
  blockTimestamp!: Date | null;
  gasUsed!: string | null;
  createdAt!: Date;
  updatedAt!: Date;
}
