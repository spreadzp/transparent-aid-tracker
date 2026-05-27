import { PrismaService } from '../prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Refund, RefundStatus, Prisma } from '../../generated/prisma/client';

@Injectable()
export class RefundRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.RefundUncheckedCreateInput): Promise<Refund> {
    return this.prisma.refund.create({ data });
  }

  async findById(id: string): Promise<Refund | null> {
    return this.prisma.refund.findUnique({ where: { id } });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.RefundWhereInput;
    orderBy?: Prisma.RefundOrderByWithRelationInput;
  }): Promise<{ refunds: Refund[]; total: number }> {
    const { skip = 0, take = 10, where, orderBy } = params;

    const [refunds, total] = await Promise.all([
      this.prisma.refund.findMany({
        skip,
        take,
        where,
        orderBy,
      }),
      this.prisma.refund.count({ where }),
    ]);

    return { refunds, total };
  }

  async update(
    id: string,
    data: Prisma.RefundUncheckedUpdateInput,
  ): Promise<Refund> {
    return this.prisma.refund.update({ where: { id }, data });
  }

  async delete(id: string): Promise<Refund> {
    return this.prisma.refund.delete({ where: { id } });
  }

  async findByDonation(donationId: string): Promise<Refund[]> {
    return this.prisma.refund.findMany({
      where: { donationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByStatus(status: RefundStatus): Promise<Refund[]> {
    return this.prisma.refund.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByDonationAndStatus(
    donationId: string,
    status: RefundStatus,
  ): Promise<Refund | null> {
    return this.prisma.refund.findFirst({
      where: { donationId, status },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByTransactionHash(transactionHash: string): Promise<Refund | null> {
    return this.prisma.refund.findUnique({
      where: { transactionHash },
    });
  }

  async countByDonation(donationId: string): Promise<number> {
    return this.prisma.refund.count({ where: { donationId } });
  }

  async countByStatus(status: RefundStatus): Promise<number> {
    return this.prisma.refund.count({ where: { status } });
  }

  async updateStatus(id: string, status: RefundStatus): Promise<Refund> {
    return this.prisma.refund.update({
      where: { id },
      data: { status },
    });
  }

  async getStatistics(donationId: string) {
    const refunds = await this.prisma.refund.findMany({
      where: { donationId },
      select: {
        amount: true,
        status: true,
      },
    });

    const totalRefunded = refunds
      .filter((r) => r.status === RefundStatus.COMPLETED)
      .reduce((sum, refund) => sum + refund.amount.toNumber(), 0);

    const pendingRefunds = refunds.filter(
      (r) => r.status === RefundStatus.PENDING,
    ).length;

    const failedRefunds = refunds.filter(
      (r) => r.status === RefundStatus.FAILED,
    ).length;

    return {
      totalRefunded,
      pendingRefunds,
      failedRefunds,
      refundCount: refunds.length,
    };
  }
}
