import { PrismaService } from '../prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import {
  Donation,
  DonationStatus,
  DonationCurrency,
  Prisma,
} from '../../generated/prisma/client';

@Injectable()
export class DonationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.DonationUncheckedCreateInput): Promise<Donation> {
    return this.prisma.donation.create({ data });
  }

  async findById(id: string): Promise<Donation | null> {
    return this.prisma.donation.findUnique({ where: { id } });
  }

  async findByTransactionHash(
    transactionHash: string,
  ): Promise<Donation | null> {
    return this.prisma.donation.findUnique({ where: { transactionHash } });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.DonationWhereInput;
    orderBy?: Prisma.DonationOrderByWithRelationInput;
  }): Promise<{ donations: Donation[]; total: number }> {
    const { skip = 0, take = 10, where, orderBy } = params;

    const [donations, total] = await Promise.all([
      this.prisma.donation.findMany({
        skip,
        take,
        where,
        orderBy,
      }),
      this.prisma.donation.count({ where }),
    ]);

    return { donations, total };
  }

  async update(
    id: string,
    data: Prisma.DonationUpdateInput,
  ): Promise<Donation> {
    return this.prisma.donation.update({ where: { id }, data });
  }

  async delete(id: string): Promise<Donation> {
    return this.prisma.donation.delete({ where: { id } });
  }

  async findByDonor(donorId: string): Promise<Donation[]> {
    return this.prisma.donation.findMany({
      where: { donorId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByCampaign(campaignId: string): Promise<Donation[]> {
    return this.prisma.donation.findMany({
      where: { campaignId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByStatus(status: DonationStatus): Promise<Donation[]> {
    return this.prisma.donation.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByCurrency(currency: DonationCurrency): Promise<Donation[]> {
    return this.prisma.donation.findMany({
      where: { currency },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByDonorAndCampaign(
    donorId: string,
    campaignId: string,
  ): Promise<Donation[]> {
    return this.prisma.donation.findMany({
      where: { donorId, campaignId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByDateRange(startDate: Date, endDate: Date): Promise<Donation[]> {
    return this.prisma.donation.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByAmountRange(
    minAmount: number,
    maxAmount: number,
  ): Promise<Donation[]> {
    return this.prisma.donation.findMany({
      where: {
        amount: {
          gte: minAmount,
          lte: maxAmount,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async countByDonor(donorId: string): Promise<number> {
    return this.prisma.donation.count({ where: { donorId } });
  }

  async countByCampaign(campaignId: string): Promise<number> {
    return this.prisma.donation.count({ where: { campaignId } });
  }

  async countByStatus(status: DonationStatus): Promise<number> {
    return this.prisma.donation.count({ where: { status } });
  }

  async countByCurrency(currency: DonationCurrency): Promise<number> {
    return this.prisma.donation.count({ where: { currency } });
  }

  async getTotalAmountByCampaign(campaignId: string): Promise<number> {
    const donations = await this.prisma.donation.findMany({
      where: {
        campaignId,
        status: { in: [DonationStatus.CONFIRMED, DonationStatus.COMPLETED] },
      },
      select: { amount: true },
    });

    return donations.reduce(
      (sum, donation) => sum + donation.amount.toNumber(),
      0,
    );
  }

  async getTotalAmountByDonor(donorId: string): Promise<number> {
    const donations = await this.prisma.donation.findMany({
      where: {
        donorId,
        status: { in: [DonationStatus.CONFIRMED, DonationStatus.COMPLETED] },
      },
      select: { amount: true },
    });

    return donations.reduce(
      (sum, donation) => sum + donation.amount.toNumber(),
      0,
    );
  }

  async updateStatus(
    donationId: string,
    status: DonationStatus,
  ): Promise<Donation> {
    return this.prisma.donation.update({
      where: { id: donationId },
      data: { status },
    });
  }

  async updateTransactionHash(
    donationId: string,
    transactionHash: string,
    blockNumber?: bigint,
    blockTimestamp?: Date,
    gasUsed?: bigint,
  ): Promise<Donation> {
    return this.prisma.donation.update({
      where: { id: donationId },
      data: {
        transactionHash,
        blockNumber,
        blockTimestamp,
        gasUsed,
      },
    });
  }

  async getDonationStatistics(campaignId: string) {
    const donations = await this.prisma.donation.findMany({
      where: { campaignId },
      select: {
        amount: true,
        status: true,
        currency: true,
        donorId: true,
        createdAt: true,
      },
    });

    const totalDonations = donations.reduce(
      (sum, donation) => sum + donation.amount.toNumber(),
      0,
    );
    const uniqueDonors = new Set(donations.map((d) => d.donorId)).size;
    const averageDonation =
      donations.length > 0 ? totalDonations / donations.length : 0;

    const statusCount = donations.reduce(
      (acc, donation) => {
        acc[donation.status] = (acc[donation.status] || 0) + 1;
        return acc;
      },
      {} as Record<DonationStatus, number>,
    );

    const currencyCount = donations.reduce(
      (acc, donation) => {
        acc[donation.currency] = (acc[donation.currency] || 0) + 1;
        return acc;
      },
      {} as Record<DonationCurrency, number>,
    );

    return {
      totalDonations,
      uniqueDonors,
      averageDonation,
      donationCount: donations.length,
      statusCount,
      currencyCount,
    };
  }
}
