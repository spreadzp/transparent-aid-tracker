import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { RefundRepository } from './refund.repository';
import { CreateRefundDto } from './dto/create-refund.dto';
import { UpdateRefundDto } from './dto/update-refund.dto';
import { RefundResponseDto } from './dto/refund-response.dto';
import { RefundStatus, Prisma } from '../../generated/prisma/client';
import { CacheService } from '../cache/cache.service';
import { DonationRepository } from '../donations/donation.repository';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class RefundService {
  constructor(
    private readonly refundRepository: RefundRepository,
    private readonly donationRepository: DonationRepository,
    private readonly cacheService: CacheService,
    private readonly notificationService: NotificationService,
  ) {}

  async create(
    donationId: string,
    createRefundDto: CreateRefundDto,
  ): Promise<RefundResponseDto> {
    try {
      // Validate donation exists and can be refunded
      const donation = await this.donationRepository.findById(donationId);
      if (!donation) {
        throw new NotFoundException(`Donation with ID ${donationId} not found`);
      }

      // Check if donation is in refundable status
      if (donation.status !== 'COMPLETED' && donation.status !== 'CONFIRMED') {
        throw new BadRequestException(
          'Only completed or confirmed donations can be refunded',
        );
      }

      // Check if there's already a pending refund for this donation
      const existingPendingRefund =
        await this.refundRepository.findByDonationAndStatus(
          donationId,
          RefundStatus.PENDING,
        );
      if (existingPendingRefund) {
        throw new BadRequestException(
          'A refund is already pending for this donation',
        );
      }

      const refund = await this.refundRepository.create({
        donationId,
        amount: createRefundDto.amount,
        status: RefundStatus.PENDING,
        reason: createRefundDto.reason,
      });

      // Send notification to donor
      await this.notificationService.createRefundInitiated(
        donation.donorId,
        createRefundDto.amount,
      );

      // Invalidate cache
      await this.cacheService.delPattern(`refunds:donation:${donationId}:*`);
      await this.cacheService.delPattern('refunds:list:*');

      return this.toResponseDto(refund);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to create refund');
    }
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: any;
    orderBy?: any;
  }): Promise<{ refunds: RefundResponseDto[]; total: number }> {
    const { refunds, total } = await this.refundRepository.findAll(params);
    return {
      refunds: refunds.map((r) => this.toResponseDto(r)),
      total,
    };
  }

  async findById(id: string): Promise<RefundResponseDto> {
    const refund = await this.refundRepository.findById(id);

    if (!refund) {
      throw new NotFoundException(`Refund with ID ${id} not found`);
    }

    return this.toResponseDto(refund);
  }

  async findByDonation(donationId: string): Promise<RefundResponseDto[]> {
    const refunds = await this.refundRepository.findByDonation(donationId);
    return refunds.map((r) => this.toResponseDto(r));
  }

  async update(
    id: string,
    updateRefundDto: UpdateRefundDto,
  ): Promise<RefundResponseDto> {
    try {
      const refund = await this.refundRepository.findById(id);
      if (!refund) {
        throw new NotFoundException(`Refund with ID ${id} not found`);
      }

      // Cannot update completed or failed refunds
      if (
        refund.status === RefundStatus.COMPLETED ||
        refund.status === RefundStatus.FAILED
      ) {
        throw new BadRequestException(
          'Cannot update completed or failed refunds',
        );
      }

      const updatedRefund = await this.refundRepository.update(
        id,
        updateRefundDto,
      );

      // Invalidate cache
      await this.cacheService.delPattern(`refunds:${id}:*`);
      await this.cacheService.delPattern(
        `refunds:donation:${refund.donationId}:*`,
      );
      await this.cacheService.delPattern('refunds:list:*');

      return this.toResponseDto(updatedRefund);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to update refund');
    }
  }

  async updateStatus(
    id: string,
    status: RefundStatus,
    transactionHash?: string,
    blockNumber?: bigint,
    blockTimestamp?: Date,
  ): Promise<RefundResponseDto> {
    try {
      const refund = await this.refundRepository.findById(id);
      if (!refund) {
        throw new NotFoundException(`Refund with ID ${id} not found`);
      }

      const updateData: Prisma.RefundUncheckedUpdateInput = { status };

      if (transactionHash) {
        updateData.transactionHash = transactionHash;
      }
      if (blockNumber !== undefined) {
        updateData.blockNumber = blockNumber;
      }
      if (blockTimestamp) {
        updateData.blockTimestamp = blockTimestamp;
      }

      const updatedRefund = await this.refundRepository.update(id, updateData);

      // If refund is completed, update donation status to REFUNDED
      if (status === RefundStatus.COMPLETED) {
        await this.donationRepository.update(refund.donationId, {
          status: 'REFUNDED',
        });
      }

      // Invalidate cache
      await this.cacheService.delPattern(`refunds:${id}:*`);
      await this.cacheService.delPattern(
        `refunds:donation:${refund.donationId}:*`,
      );
      await this.cacheService.delPattern('refunds:list:*');
      await this.cacheService.delPattern(`donations:${refund.donationId}:*`);

      return this.toResponseDto(updatedRefund);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to update refund status');
    }
  }

  async getStatistics(donationId: string) {
    return this.refundRepository.getStatistics(donationId);
  }

  async approve(id: string, moderatorId: string): Promise<RefundResponseDto> {
    try {
      const refund = await this.refundRepository.findById(id);
      if (!refund) {
        throw new NotFoundException(`Refund with ID ${id} not found`);
      }

      // Can only approve pending refunds
      if (refund.status !== RefundStatus.PENDING) {
        throw new BadRequestException('Only pending refunds can be approved');
      }

      // Update refund status to APPROVED
      const updatedRefund = await this.refundRepository.updateStatus(
        id,
        RefundStatus.COMPLETED,
      );

      // Update donation status to REFUNDED
      await this.donationRepository.update(refund.donationId, {
        status: 'REFUNDED',
      });

      // Send notification to donor
      await this.notificationService.createRefundCompleted(
        refund.donationId,
        refund.amount.toNumber(),
      );

      // Invalidate cache
      await this.cacheService.delPattern(`refunds:${id}:*`);
      await this.cacheService.delPattern(
        `refunds:donation:${refund.donationId}:*`,
      );
      await this.cacheService.delPattern('refunds:list:*');
      await this.cacheService.delPattern(`donations:${refund.donationId}:*`);

      return this.toResponseDto(updatedRefund);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to approve refund');
    }
  }

  async reject(id: string, reason: string): Promise<RefundResponseDto> {
    try {
      const refund = await this.refundRepository.findById(id);
      if (!refund) {
        throw new NotFoundException(`Refund with ID ${id} not found`);
      }

      // Can only reject pending refunds
      if (refund.status !== RefundStatus.PENDING) {
        throw new BadRequestException('Only pending refunds can be rejected');
      }

      // Update refund status to FAILED with reason
      const updatedRefund = await this.refundRepository.update(id, {
        status: RefundStatus.FAILED,
        reason: reason || 'Refund rejected by moderator',
      });

      // Send notification to donor about rejection
      const donation = await this.donationRepository.findById(
        refund.donationId,
      );
      if (donation) {
        await this.notificationService.create({
          userId: donation.donorId,
          type: 'REFUND_INITIATED',
          title: 'Refund Rejected',
          message: `Your refund request of ${refund.amount.toNumber()} has been rejected. Reason: ${reason || 'No reason provided'}`,
        });
      }

      // Invalidate cache
      await this.cacheService.delPattern(`refunds:${id}:*`);
      await this.cacheService.delPattern(
        `refunds:donation:${refund.donationId}:*`,
      );
      await this.cacheService.delPattern('refunds:list:*');

      return this.toResponseDto(updatedRefund);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to reject refund');
    }
  }

  async processAutoRefunds(): Promise<{ processed: number; errors: number }> {
    try {
      // Find pending refunds older than 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const pendingRefunds = await this.refundRepository.findAll({
        where: {
          status: RefundStatus.PENDING,
          createdAt: {
            lt: thirtyDaysAgo,
          },
        },
      });

      let processed = 0;
      let errors = 0;

      for (const refund of pendingRefunds.refunds) {
        try {
          await this.approve(refund.id, 'system-auto-refund');
          processed++;
        } catch (error) {
          console.error(`Failed to auto-approve refund ${refund.id}:`, error);
          errors++;
        }
      }

      return { processed, errors };
    } catch (error) {
      throw new InternalServerErrorException('Failed to process auto-refunds');
    }
  }

  private toResponseDto(refund: any): RefundResponseDto {
    return {
      id: refund.id,
      donationId: refund.donationId,
      amount: refund.amount.toNumber(),
      status: refund.status,
      reason: refund.reason,
      transactionHash: refund.transactionHash,
      blockNumber: refund.blockNumber,
      blockTimestamp: refund.blockTimestamp,
      createdAt: refund.createdAt,
      updatedAt: refund.updatedAt,
    };
  }
}
