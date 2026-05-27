import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { DonationRepository } from './donation.repository';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { DonationResponseDto } from './dto/donation-response.dto';
import {
  DonationStatus,
  DonationCurrency,
  Prisma,
} from '../../generated/prisma/client';
import { CacheService } from '../cache/cache.service';
import { DonationCacheKeys } from './cache/donation-cache-keys';
import { EmailService } from '../notifications/email.service';
import { UserRepository } from '../users/user.repository';
import { CampaignRepository } from '../campaigns/campaign.repository';

@Injectable()
export class DonationService {
  constructor(
    private readonly donationRepository: DonationRepository,
    private readonly cacheService: CacheService,
    private readonly emailService: EmailService,
    private readonly userRepository: UserRepository,
    private readonly campaignRepository: CampaignRepository,
  ) {}

  async create(
    donorId: string,
    campaignId: string,
    data: {
      amount: number;
      currency?: DonationCurrency;
      transactionHash?: string;
      blockNumber?: bigint;
      blockTimestamp?: Date;
      gasUsed?: bigint;
    },
  ): Promise<any> {
    try {
      // Validate amount is positive
      if (data.amount <= 0) {
        throw new BadRequestException('Donation amount must be positive');
      }

      // TODO: Validate donor exists when User service is implemented (Epic E-B1)
      // TODO: Validate campaign exists and is active

      const donation = await this.donationRepository.create({
        donorId,
        campaignId,
        amount: data.amount,
        currency: data.currency || DonationCurrency.USDT,
        status: DonationStatus.PENDING,
        transactionHash: data.transactionHash,
        blockNumber: data.blockNumber,
        blockTimestamp: data.blockTimestamp,
        gasUsed: data.gasUsed,
      });

      // Send email notification to donor
      const donor = await this.userRepository.findById(donorId);
      const campaign = await this.campaignRepository.findById(campaignId);
      if (donor && donor.email && campaign) {
        const emailTemplate = this.emailService.getDonationReceivedTemplate(
          donor.name || 'User',
          data.amount,
          campaign.title,
        );
        await this.emailService.sendWithRetry(donor.email, emailTemplate);
      }

      const dto = this.toResponseDto(donation);

      // Invalidate cache
      await this.cacheService.del(DonationCacheKeys.invalidateList());
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateCampaign(campaignId),
      );
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateDonor(donorId),
      );

      return dto;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to create donation');
    }
  }

  async findById(id: string): Promise<any> {
    const cacheKey = DonationCacheKeys.details(id);
    const cached = await this.cacheService.get<any>(cacheKey);
    if (cached) {
      return cached;
    }

    const donation = await this.donationRepository.findById(id);
    if (!donation) {
      throw new NotFoundException(`Donation with ID ${id} not found`);
    }
    const dto = this.toResponseDto(donation);
    await this.cacheService.set(cacheKey, dto, 300000); // 5 minutes
    return dto;
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.DonationWhereInput;
    orderBy?: Prisma.DonationOrderByWithRelationInput;
  }): Promise<{ donations: any[]; total: number }> {
    // Simplified cache key based on pagination only to avoid Prisma type issues
    const cacheKey = DonationCacheKeys.list({
      skip: params.skip,
      take: params.take,
    });
    const cached = await this.cacheService.get<{
      donations: any[];
      total: number;
    }>(cacheKey);
    if (cached) {
      return cached;
    }

    const { donations, total } = await this.donationRepository.findAll(params);
    const result = {
      donations: donations.map((d) => this.toResponseDto(d)),
      total,
    };
    await this.cacheService.set(cacheKey, result, 180000); // 3 minutes
    return result;
  }

  async update(
    id: string,
    data: Prisma.DonationUpdateInput,
    userId?: string,
  ): Promise<any> {
    try {
      const donation = await this.donationRepository.findById(id);
      if (!donation) {
        throw new NotFoundException(`Donation with ID ${id} not found`);
      }

      // Check if user is the donor or has permission
      if (userId && donation.donorId !== userId) {
        throw new BadRequestException(
          'You do not have permission to update this donation',
        );
      }

      const updated = await this.donationRepository.update(id, data);
      const dto = this.toResponseDto(updated);

      // Invalidate cache
      await this.cacheService.del(DonationCacheKeys.details(id));
      await this.cacheService.del(DonationCacheKeys.invalidateList());
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateCampaign(donation.campaignId),
      );
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateDonor(donation.donorId),
      );

      return dto;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update donation');
    }
  }

  async delete(id: string, userId?: string): Promise<any> {
    try {
      const donation = await this.donationRepository.findById(id);
      if (!donation) {
        throw new NotFoundException(`Donation with ID ${id} not found`);
      }

      // Check if user is the donor or has permission
      if (userId && donation.donorId !== userId) {
        throw new BadRequestException(
          'You do not have permission to delete this donation',
        );
      }

      // TODO: Check if donation can be deleted (only PENDING donations)
      if (donation.status !== DonationStatus.PENDING) {
        throw new BadRequestException('Cannot delete non-pending donation');
      }

      const deleted = await this.donationRepository.delete(id);
      const dto = this.toResponseDto(deleted);

      // Invalidate cache
      await this.cacheService.del(DonationCacheKeys.details(id));
      await this.cacheService.del(DonationCacheKeys.invalidateList());
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateCampaign(donation.campaignId),
      );
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateDonor(donation.donorId),
      );

      return dto;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to delete donation');
    }
  }

  async findByDonor(donorId: string): Promise<any[]> {
    const donations = await this.donationRepository.findByDonor(donorId);
    return donations.map((d) => this.toResponseDto(d));
  }

  async findByCampaign(campaignId: string): Promise<any[]> {
    const donations = await this.donationRepository.findByCampaign(campaignId);
    return donations.map((d) => this.toResponseDto(d));
  }

  async findByStatus(status: DonationStatus): Promise<any[]> {
    const donations = await this.donationRepository.findByStatus(status);
    return donations.map((d) => this.toResponseDto(d));
  }

  async confirmDonation(
    id: string,
    transactionHash?: string,
    userId?: string,
  ): Promise<any> {
    try {
      const donation = await this.donationRepository.findById(id);
      if (!donation) {
        throw new NotFoundException(`Donation with ID ${id} not found`);
      }

      if (donation.status !== DonationStatus.PENDING) {
        throw new BadRequestException('Cannot confirm non-pending donation');
      }

      const updateData: Prisma.DonationUpdateInput = {
        status: DonationStatus.CONFIRMED,
      };

      if (transactionHash) {
        updateData.transactionHash = transactionHash;
      }

      const updated = await this.donationRepository.update(id, updateData);
      const dto = this.toResponseDto(updated);

      // Invalidate cache
      await this.cacheService.del(DonationCacheKeys.details(id));
      await this.cacheService.del(DonationCacheKeys.invalidateList());
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateCampaign(donation.campaignId),
      );
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateDonor(donation.donorId),
      );

      return dto;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to confirm donation');
    }
  }

  async completeDonation(id: string, userId?: string): Promise<any> {
    try {
      const donation = await this.donationRepository.findById(id);
      if (!donation) {
        throw new NotFoundException(`Donation with ID ${id} not found`);
      }

      if (donation.status !== DonationStatus.CONFIRMED) {
        throw new BadRequestException('Cannot complete non-confirmed donation');
      }

      const updated = await this.donationRepository.update(id, {
        status: DonationStatus.COMPLETED,
      });
      const dto = this.toResponseDto(updated);

      // Invalidate cache
      await this.cacheService.del(DonationCacheKeys.details(id));
      await this.cacheService.del(DonationCacheKeys.invalidateList());
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateCampaign(donation.campaignId),
      );
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateDonor(donation.donorId),
      );

      return dto;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to complete donation');
    }
  }

  async refundDonation(
    id: string,
    reason?: string,
    userId?: string,
  ): Promise<any> {
    try {
      const donation = await this.donationRepository.findById(id);
      if (!donation) {
        throw new NotFoundException(`Donation with ID ${id} not found`);
      }

      if (donation.status === DonationStatus.REFUNDED) {
        throw new BadRequestException('Donation is already refunded');
      }

      if (
        donation.status !== DonationStatus.COMPLETED &&
        donation.status !== DonationStatus.CONFIRMED
      ) {
        throw new BadRequestException('Cannot refund non-completed donation');
      }

      const updated = await this.donationRepository.update(id, {
        status: DonationStatus.REFUNDED,
      });
      const dto = this.toResponseDto(updated);

      // Invalidate cache
      await this.cacheService.del(DonationCacheKeys.details(id));
      await this.cacheService.del(DonationCacheKeys.invalidateList());
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateCampaign(donation.campaignId),
      );
      await this.cacheService.delPattern(
        DonationCacheKeys.invalidateDonor(donation.donorId),
      );

      return dto;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to refund donation');
    }
  }

  async getDonationStatistics(campaignId: string) {
    const cacheKey = DonationCacheKeys.statistics(campaignId);
    const cached = await this.cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }

    const statistics =
      await this.donationRepository.getDonationStatistics(campaignId);
    await this.cacheService.set(cacheKey, statistics, 600000); // 10 minutes
    return statistics;
  }

  private toResponseDto(donation: any): any {
    return {
      id: donation.id,
      amount: donation.amount.toNumber(),
      currency: donation.currency,
      status: donation.status,
      donorId: donation.donorId,
      campaignId: donation.campaignId,
      transactionHash: donation.transactionHash || null,
      blockNumber: donation.blockNumber?.toString() || null,
      blockTimestamp: donation.blockTimestamp || null,
      gasUsed: donation.gasUsed?.toString() || null,
      createdAt: donation.createdAt,
      updatedAt: donation.updatedAt,
    };
  }
}
