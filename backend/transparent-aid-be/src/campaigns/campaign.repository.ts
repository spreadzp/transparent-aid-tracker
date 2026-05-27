import { PrismaService } from '../prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import {
  Campaign,
  CampaignStatus,
  Prisma,
} from '../../generated/prisma/client';

@Injectable()
export class CampaignRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.CampaignUncheckedCreateInput): Promise<Campaign> {
    return this.prisma.campaign.create({ data });
  }

  async findById(id: string): Promise<Campaign | null> {
    return this.prisma.campaign.findUnique({ where: { id } });
  }

  async findByBlockchainAddress(
    blockchainAddress: string,
  ): Promise<Campaign | null> {
    return this.prisma.campaign.findFirst({ where: { blockchainAddress } });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.CampaignWhereInput;
    orderBy?: Prisma.CampaignOrderByWithRelationInput;
  }): Promise<{ campaigns: Campaign[]; total: number }> {
    const { skip = 0, take = 10, where, orderBy } = params;

    const [campaigns, total] = await Promise.all([
      this.prisma.campaign.findMany({
        skip,
        take,
        where,
        orderBy,
      }),
      this.prisma.campaign.count({ where }),
    ]);

    return { campaigns, total };
  }

  async update(
    id: string,
    data: Prisma.CampaignUncheckedUpdateInput,
  ): Promise<Campaign> {
    return this.prisma.campaign.update({ where: { id }, data });
  }

  async delete(id: string): Promise<Campaign> {
    return this.prisma.campaign.delete({ where: { id } });
  }

  async findByOrganizer(organizerId: string): Promise<Campaign[]> {
    return this.prisma.campaign.findMany({
      where: { organizerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByStatus(status: CampaignStatus): Promise<Campaign[]> {
    return this.prisma.campaign.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByOrganizerAndStatus(
    organizerId: string,
    status: CampaignStatus,
  ): Promise<Campaign[]> {
    return this.prisma.campaign.findMany({
      where: { organizerId, status },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findActiveCampaigns(): Promise<Campaign[]> {
    return this.prisma.campaign.findMany({
      where: {
        status: CampaignStatus.ACTIVE,
        startDate: { lte: new Date() },
        endDate: { gte: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async searchCampaigns(query: string): Promise<Campaign[]> {
    return this.prisma.campaign.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async countByOrganizer(organizerId: string): Promise<number> {
    return this.prisma.campaign.count({ where: { organizerId } });
  }

  async countByStatus(status: CampaignStatus): Promise<number> {
    return this.prisma.campaign.count({ where: { status } });
  }

  async getTotalDonations(campaignId: string): Promise<number> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { currentAmount: true },
    });
    return campaign?.currentAmount.toNumber() || 0;
  }

  async updateCurrentAmount(
    campaignId: string,
    amount: number,
  ): Promise<Campaign> {
    return this.prisma.campaign.update({
      where: { id: campaignId },
      data: { currentAmount: { increment: amount } },
    });
  }

  async updateStatus(
    campaignId: string,
    status: CampaignStatus,
  ): Promise<Campaign> {
    return this.prisma.campaign.update({
      where: { id: campaignId },
      data: { status },
    });
  }

  async updateMetadata(
    campaignId: string,
    metadata: Prisma.JsonValue,
  ): Promise<Campaign> {
    return this.prisma.campaign.update({
      where: { id: campaignId },
      data: { metadata: metadata as Prisma.InputJsonValue },
    });
  }

  async getMetadata(campaignId: string): Promise<Prisma.JsonValue | null> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { metadata: true },
    });
    return campaign?.metadata || null;
  }

  async deleteMetadata(campaignId: string): Promise<Campaign> {
    return this.prisma.campaign.update({
      where: { id: campaignId },
      data: { metadata: Prisma.JsonNull },
    });
  }

  async getStatistics(campaignId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: {
        goalAmount: true,
        currentAmount: true,
      },
    });

    if (!campaign) {
      return null;
    }

    const donations = await this.prisma.donation.findMany({
      where: {
        campaignId,
        status: 'COMPLETED',
      },
      select: {
        amount: true,
        donorId: true,
      },
    });

    const totalDonations = donations.reduce(
      (sum, donation) => sum + donation.amount.toNumber(),
      0,
    );
    const uniqueDonors = new Set(donations.map((d) => d.donorId)).size;
    const averageDonation =
      donations.length > 0 ? totalDonations / donations.length : 0;
    const completionPercentage =
      campaign.goalAmount.toNumber() > 0
        ? (campaign.currentAmount.toNumber() / campaign.goalAmount.toNumber()) *
          100
        : 0;

    return {
      totalDonations,
      uniqueDonors,
      averageDonation,
      completionPercentage,
      donationCount: donations.length,
    };
  }
}
