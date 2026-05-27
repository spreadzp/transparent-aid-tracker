import { PrismaService } from '../prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { User, Prisma } from '../../generated/prisma/client';

@Injectable()
export class UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByDid(did: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { did } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findByWalletAddress(walletAddress: string): Promise<User | null> {
    return this.prisma.user.findFirst({ where: { walletAddress } });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithRelationInput;
  }): Promise<{ users: User[]; total: number }> {
    const { skip = 0, take = 10, where, orderBy } = params;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take,
        where,
        orderBy,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { users, total };
  }

  async create(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({ data });
  }

  async update(id: string, data: Prisma.UserUpdateInput): Promise<User> {
    return this.prisma.user.update({ where: { id }, data });
  }

  async delete(id: string): Promise<User> {
    return this.prisma.user.delete({ where: { id } });
  }

  async updateProfile(
    id: string,
    data: {
      name?: string;
      email?: string;
      walletAddress?: string;
    },
  ): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data,
    });
  }

  async updatePassword(id: string, hashedPassword: string): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
    });
  }

  async findByRole(role: string): Promise<User[]> {
    return this.prisma.user.findMany({
      where: { role: role as any },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateRole(userId: string, role: string): Promise<User> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { role: role as any },
    });
  }

  async updatePreferences(
    userId: string,
    preferences: Record<string, any>,
  ): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error('User not found');
    }

    const currentPreferences = (user.preferences as Record<string, any>) || {};
    const mergedPreferences = { ...currentPreferences, ...preferences };

    return this.prisma.user.update({
      where: { id: userId },
      data: { preferences: mergedPreferences as any },
    });
  }

  async getPreferences(userId: string): Promise<Record<string, any> | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { preferences: true },
    });

    return (user?.preferences as Record<string, any>) || null;
  }

  async deletePreferenceKey(userId: string, key: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error('User not found');
    }

    const currentPreferences = (user.preferences as Record<string, any>) || {};
    delete currentPreferences[key];

    return this.prisma.user.update({
      where: { id: userId },
      data: { preferences: currentPreferences },
    });
  }

  async getUserStatistics(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        donations: true,
        campaigns: true,
        notifications: true,
      },
    });

    if (!user) {
      return null;
    }

    const totalDonations = user.donations.reduce(
      (sum, donation) => sum + donation.amount.toNumber(),
      0,
    );

    const completedDonations = user.donations.filter(
      (d) => d.status === 'COMPLETED' || d.status === 'CONFIRMED',
    ).length;

    const campaignsCreated = user.campaigns.length;

    // Count moderated campaigns separately
    const campaignsModerated = await this.prisma.campaign.count({
      where: { moderatorId: userId },
    });

    const unreadNotifications = user.notifications.filter(
      (n) => !n.isRead,
    ).length;

    return {
      totalDonations,
      completedDonations,
      campaignsCreated,
      campaignsModerated,
      unreadNotifications,
    };
  }
}
