import { RefundStatus } from '../../../generated/prisma/client';

export class RefundResponseDto {
  id!: string;
  donationId!: string;
  amount!: number;
  status!: RefundStatus;
  reason!: string | null;
  transactionHash!: string | null;
  blockNumber!: bigint | null;
  blockTimestamp!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
}
