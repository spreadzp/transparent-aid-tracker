import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { CampaignRepository } from './campaign.repository';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { CampaignResponseDto } from './dto/campaign-response.dto';
import { CampaignStatus, Prisma } from '../../generated/prisma/client';
import { CacheService } from '../cache/cache.service';
import { CampaignCacheKeys } from './cache/campaign-cache-keys';
import { EmailService } from '../notifications/email.service';
import { UserRepository } from '../users/user.repository';

@Injectable()
export class CampaignService {
  constructor(
    private readonly campaignRepository: CampaignRepository,
    private readonly cacheService: CacheService,
    private readonly emailService: EmailService,
    private readonly userRepository: UserRepository,
  ) { }

  async create(
    organizerId: string,
    createCampaignDto: CreateCampaignDto,
  ): Promise<CampaignResponseDto> {
    try {
      const campaign = await this.campaignRepository.create({
        ...createCampaignDto,
        organizerId,
        status: CampaignStatus.DRAFT,
      });

      // Send email notification to organizer (non-blocking)
      try {
        const organizer = await this.userRepository.findById(organizerId);
        if (organizer && organizer.email) {
          const emailTemplate = this.emailService.getCampaignCreatedTemplate(
            organizer.name || 'User',
            campaign.title,
          );
          await this.emailService.sendWithRetry(organizer.email, emailTemplate);
        }
      } catch (emailError) {
        console.error('[CampaignService] Failed to send email notification:', emailError);
        // Don't fail campaign creation if email fails
      }

      return this.toResponseDto(campaign);
    } catch (error) {
      console.error('[CampaignService] Failed to create campaign:', error);
      throw new BadRequestException(`Failed to create campaign: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.CampaignWhereInput;
    orderBy?: Prisma.CampaignOrderByWithRelationInput;
  }): Promise<{ campaigns: CampaignResponseDto[]; total: number }> {
    const cacheKey = CampaignCacheKeys.list({
      skip: params.skip,
      take: params.take,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      status: (params.where?.status as any)?.in?.join(',') || undefined,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      organizerId: (params.where?.organizerId as string | undefined),
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      category: (params.where?.category as any)?.in?.join(',') || undefined,
    });

    const cached = await this.cacheService.get<{
      campaigns: CampaignResponseDto[];
      total: number;
    }>(cacheKey);
    if (cached) {
      return cached;
    }

    const { campaigns, total } = await this.campaignRepository.findAll(params);
    const result = {
      campaigns: campaigns.map((c) => this.toResponseDto(c)),
      total,
    };

    await this.cacheService.set(cacheKey, result, 300000); // 5 minutes TTL

    return result;
  }

  async findById(id: string): Promise<CampaignResponseDto> {
    const cacheKey = CampaignCacheKeys.details(id);
    const cached = await this.cacheService.get<CampaignResponseDto>(cacheKey);
    if (cached) {
      return cached;
    }

    const campaign = await this.campaignRepository.findById(id);

    if (!campaign) {
      throw new NotFoundException(`Campaign with ID ${id} not found`);
    }

    const result = this.toResponseDto(campaign);
    await this.cacheService.set(cacheKey, result, 300000); // 5 minutes TTL

    return result;
  }

  async update(
    id: string,
    updateCampaignDto: UpdateCampaignDto,
    userId: string,
  ): Promise<CampaignResponseDto> {
    try {
      const campaign = await this.campaignRepository.findById(id);
      if (!campaign) {
        throw new NotFoundException(`Campaign with ID ${id} not found`);
      }

      if (campaign.organizerId !== userId) {
        throw new BadRequestException(
          'You do not have permission to update this campaign',
        );
      }

      const updatedCampaign = await this.campaignRepository.update(
        id,
        updateCampaignDto,
      );

      await this.cacheService.delPattern(
        CampaignCacheKeys.invalidateCampaign(id),
      );
      await this.cacheService.delPattern(CampaignCacheKeys.invalidateList());

      return this.toResponseDto(updatedCampaign);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to update campaign');
    }
  }

  async delete(id: string, userId: string): Promise<void> {
    try {
      const campaign = await this.campaignRepository.findById(id);
      if (!campaign) {
        throw new NotFoundException(`Campaign with ID ${id} not found`);
      }

      if (campaign.organizerId !== userId) {
        throw new BadRequestException(
          'You do not have permission to delete this campaign',
        );
      }

      await this.campaignRepository.delete(id);

      await this.cacheService.delPattern(
        CampaignCacheKeys.invalidateCampaign(id),
      );
      await this.cacheService.delPattern(CampaignCacheKeys.invalidateList());
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to delete campaign');
    }
  }

  async findByOrganizer(organizerId: string): Promise<CampaignResponseDto[]> {
    const campaigns =
      await this.campaignRepository.findByOrganizer(organizerId);

    return campaigns.map((c) => this.toResponseDto(c));
  }

  async findByStatus(status: CampaignStatus): Promise<CampaignResponseDto[]> {
    const campaigns = await this.campaignRepository.findByStatus(status);

    return campaigns.map((c) => this.toResponseDto(c));
  }

  async findActiveCampaigns(): Promise<CampaignResponseDto[]> {
    const campaigns = await this.campaignRepository.findActiveCampaigns();

    return campaigns.map((c) => this.toResponseDto(c));
  }

  async searchCampaigns(query: string): Promise<CampaignResponseDto[]> {
    const campaigns = await this.campaignRepository.searchCampaigns(query);

    return campaigns.map((c) => this.toResponseDto(c));
  }

  async updateStatus(
    id: string,
    status: CampaignStatus,
    userId: string,
  ): Promise<CampaignResponseDto> {
    try {
      const campaign = await this.campaignRepository.findById(id);
      if (!campaign) {
        throw new NotFoundException(`Campaign with ID ${id} not found`);
      }

      // Allow any authenticated user to update status for DRAFT campaigns
      // For non-DRAFT campaigns, only organizer, assigned moderator, or global moderator can update
      const isDraft = campaign.status === CampaignStatus.DRAFT;
      const isOrganizer = campaign.organizerId === userId;
      const isAssignedModerator = campaign.moderatorId === userId;

      // Check if user has global MODERATOR or ADMIN role
      const user = await this.userRepository.findById(userId);
      console.log(`[DEBUG] userId: ${userId}, user role: ${user?.role}, isDraft: ${isDraft}, isOrganizer: ${isOrganizer}, isAssignedModerator: ${isAssignedModerator}`);
      const isGlobalModerator = user?.role === 'MODERATOR' || user?.role === 'ADMIN';

      if (!isDraft && !isOrganizer && !isAssignedModerator && !isGlobalModerator) {
        throw new BadRequestException(
          'You do not have permission to update campaign status',
        );
      }

      const updatedCampaign = await this.campaignRepository.updateStatus(
        id,
        status,
      );

      await this.cacheService.delPattern(
        CampaignCacheKeys.invalidateCampaign(id),
      );
      await this.cacheService.delPattern(CampaignCacheKeys.invalidateList());

      return this.toResponseDto(updatedCampaign);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to update campaign status');
    }
  }

  async start(id: string, userId: string): Promise<CampaignResponseDto> {
    return this.updateStatus(id, CampaignStatus.ACTIVE, userId);
  }

  async cancelCampaign(
    id: string,
    reason?: string,
    userId?: string,
  ): Promise<CampaignResponseDto> {
    const campaign = await this.updateStatus(
      id,
      CampaignStatus.CANCELLED,
      userId || '',
    );

    if (reason) {
      await this.updateMetadata(
        id,
        { cancellationReason: reason, cancelledAt: new Date().toISOString() },
        userId || '',
      );
    }

    return campaign;
  }

  async updateCurrentAmount(
    id: string,
    amount: number,
  ): Promise<CampaignResponseDto> {
    try {
      const campaign = await this.campaignRepository.findById(id);
      if (!campaign) {
        throw new NotFoundException(`Campaign with ID ${id} not found`);
      }

      const updatedCampaign = await this.campaignRepository.updateCurrentAmount(
        id,
        amount,
      );

      await this.cacheService.del(CampaignCacheKeys.details(id));
      await this.cacheService.delPattern(CampaignCacheKeys.invalidateList());

      return this.toResponseDto(updatedCampaign);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update current amount');
    }
  }

  async updateMetadata(
    id: string,
    metadata: Record<string, any>,
    userId: string,
  ): Promise<CampaignResponseDto> {
    try {
      const campaign = await this.campaignRepository.findById(id);
      if (!campaign) {
        throw new NotFoundException(`Campaign with ID ${id} not found`);
      }

      if (campaign.organizerId !== userId && campaign.moderatorId !== userId) {
        throw new BadRequestException(
          'You do not have permission to update campaign metadata',
        );
      }

      const updatedCampaign = await this.campaignRepository.updateMetadata(
        id,
        metadata,
      );

      await this.cacheService.delPattern(
        CampaignCacheKeys.invalidateCampaign(id),
      );
      await this.cacheService.delPattern(CampaignCacheKeys.invalidateList());

      return this.toResponseDto(updatedCampaign);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to update campaign metadata');
    }
  }

  async getMetadata(id: string): Promise<Record<string, any> | null> {
    try {
      const metadata = await this.campaignRepository.getMetadata(id);
      return metadata as Record<string, any> | null;
    } catch {
      throw new NotFoundException(`Campaign with ID ${id} not found`);
    }
  }

  async deleteMetadata(
    id: string,
    userId: string,
  ): Promise<CampaignResponseDto> {
    return this.updateMetadata(id, {}, userId);
  }

  async updateBlockchainAddress(
    id: string,
    blockchainAddress: string,
  ): Promise<CampaignResponseDto> {
    try {
      const campaign = await this.campaignRepository.findById(id);
      if (!campaign) {
        throw new NotFoundException(`Campaign with ID ${id} not found`);
      }

      const updatedCampaign = await this.campaignRepository.update(id, {
        blockchainAddress,
      });

      await this.cacheService.delPattern(
        CampaignCacheKeys.invalidateCampaign(id),
      );
      await this.cacheService.delPattern(CampaignCacheKeys.invalidateList());

      return this.toResponseDto(updatedCampaign);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to update blockchain address',
      );
    }
  }

  async getStatistics(id: string): Promise<any> {
    try {
      const statistics = await this.campaignRepository.getStatistics(id);
      if (!statistics) {
        throw new NotFoundException(`Campaign with ID ${id} not found`);
      }
      return statistics;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to get campaign statistics',
      );
    }
  }

  async getDonationStatistics(id: string): Promise<any> {
    return this.getStatistics(id);
  }

  async assignModerator(
    id: string,
    moderatorId: string,
    userId: string,
  ): Promise<CampaignResponseDto> {
    try {
      const campaign = await this.campaignRepository.findById(id);
      if (!campaign) {
        throw new NotFoundException(`Campaign with ID ${id} not found`);
      }

      if (campaign.organizerId !== userId) {
        throw new BadRequestException(
          'Only the organizer can assign a moderator',
        );
      }

      const updatedCampaign = await this.campaignRepository.update(id, {
        moderatorId,
      });

      await this.cacheService.delPattern(
        CampaignCacheKeys.invalidateCampaign(id),
      );
      await this.cacheService.delPattern(CampaignCacheKeys.invalidateList());

      return this.toResponseDto(updatedCampaign);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to assign moderator');
    }
  }

  async countByOrganizer(organizerId: string): Promise<number> {
    return this.campaignRepository.countByOrganizer(organizerId);
  }

  async countByStatus(status: CampaignStatus): Promise<number> {
    return this.campaignRepository.countByStatus(status);
  }

  async getTotalDonations(id: string): Promise<number> {
    return this.campaignRepository.getTotalDonations(id);
  }

  private toResponseDto(campaign: any): CampaignResponseDto {
    return {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      id: campaign.id,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      organizerId: campaign.organizerId,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      moderatorId: campaign.moderatorId || null,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      title: campaign.title,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      description: campaign.description,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      category: campaign.category || null,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      goalAmount: campaign.goalAmount.toNumber(),
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      currentAmount: campaign.currentAmount.toNumber(),
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      status: campaign.status,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      startDate: campaign.startDate,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      endDate: campaign.endDate,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      blockchainAddress: campaign.blockchainAddress || null,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      metadata: campaign.metadata || null,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      createdAt: campaign.createdAt,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      updatedAt: campaign.updatedAt,
    };
  }
}
