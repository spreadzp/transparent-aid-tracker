import { PrismaService } from '../../prisma/prisma.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { Recipient, Prisma } from '../../../generated/prisma/client';

@Injectable()
export class RecipientRepository {
  constructor(private readonly prisma: PrismaService) { }

  async create(data: Prisma.RecipientUncheckedCreateInput): Promise<Recipient> {
    return this.prisma.recipient.create({ data });
  }

  async findById(id: string): Promise<Recipient | null> {
    return this.prisma.recipient.findUnique({ where: { id } });
  }

  async findByDid(did: string): Promise<Recipient | null> {
    return this.prisma.recipient.findUnique({ where: { did } });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.RecipientWhereInput;
    orderBy?: Prisma.RecipientOrderByWithRelationInput;
  }): Promise<{ recipients: Recipient[]; total: number }> {
    const { skip = 0, take = 10, where, orderBy } = params;

    const [recipients, total] = await Promise.all([
      this.prisma.recipient.findMany({
        skip,
        take,
        where,
        orderBy,
      }),
      this.prisma.recipient.count({ where }),
    ]);

    return { recipients, total };
  }

  async update(
    id: string,
    data: Prisma.RecipientUncheckedUpdateInput,
  ): Promise<Recipient> {
    const recipient = await this.findById(id);
    if (!recipient) {
      throw new NotFoundException(`Recipient with id ${id} not found`);
    }
    return this.prisma.recipient.update({ where: { id }, data });
  }

  async delete(id: string): Promise<Recipient> {
    const recipient = await this.findById(id);
    if (!recipient) {
      throw new NotFoundException(`Recipient with id ${id} not found`);
    }
    return this.prisma.recipient.delete({ where: { id } });
  }

  async findByVerified(verified: boolean): Promise<Recipient[]> {
    return this.prisma.recipient.findMany({
      where: { verified },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByRegion(region: string): Promise<Recipient[]> {
    return this.prisma.recipient.findMany({
      where: { region },
      orderBy: { createdAt: 'desc' },
    });
  }

  async searchRecipients(query: string): Promise<Recipient[]> {
    return this.prisma.recipient.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async countByRegion(region: string): Promise<number> {
    return this.prisma.recipient.count({ where: { region } });
  }

  async countByVerified(verified: boolean): Promise<number> {
    return this.prisma.recipient.count({ where: { verified } });
  }

  async updateTotalReceived(
    id: string,
    amount: number,
  ): Promise<Recipient> {
    return this.prisma.recipient.update({
      where: { id },
      data: { totalReceived: { increment: amount } },
    });
  }

  async incrementDonationCount(id: string): Promise<Recipient> {
    return this.prisma.recipient.update({
      where: { id },
      data: { donationCount: { increment: 1 } },
    });
  }

  async markAsVerified(id: string): Promise<Recipient> {
    return this.prisma.recipient.update({
      where: { id },
      data: { verified: true },
    });
  }

  async getCampaigns(recipientId: string, params: {
    skip?: number;
    take?: number;
  }): Promise<{ campaigns: any[]; total: number }> {
    const { skip = 0, take = 10 } = params;

    const [campaigns, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where: { recipientId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.campaign.count({ where: { recipientId } }),
    ]);

    return { campaigns, total };
  }

  async getDonations(recipientId: string, params: {
    skip?: number;
    take?: number;
  }): Promise<{ donations: any[]; total: number }> {
    const { skip = 0, take = 10 } = params;

    const [donations, total] = await Promise.all([
      this.prisma.donation.findMany({
        where: { recipientId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.donation.count({ where: { recipientId } }),
    ]);

    return { donations, total };
  }
}
