import { PrismaService } from '../prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import {
  Notification,
  NotificationType,
  Prisma,
} from '../../generated/prisma/client';

@Injectable()
export class NotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    data: Prisma.NotificationUncheckedCreateInput,
  ): Promise<Notification> {
    return this.prisma.notification.create({ data });
  }

  async findById(id: string): Promise<Notification | null> {
    return this.prisma.notification.findUnique({ where: { id } });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.NotificationWhereInput;
    orderBy?: Prisma.NotificationOrderByWithRelationInput;
  }): Promise<{ notifications: Notification[]; total: number }> {
    const { skip = 0, take = 10, where, orderBy } = params;

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        skip,
        take,
        where,
        orderBy,
      }),
      this.prisma.notification.count({ where }),
    ]);

    return { notifications, total };
  }

  async update(
    id: string,
    data: Prisma.NotificationUncheckedUpdateInput,
  ): Promise<Notification> {
    return this.prisma.notification.update({ where: { id }, data });
  }

  async delete(id: string): Promise<Notification> {
    return this.prisma.notification.delete({ where: { id } });
  }

  async findByUser(userId: string): Promise<Notification[]> {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByUserAndStatus(
    userId: string,
    isRead: boolean,
  ): Promise<Notification[]> {
    return this.prisma.notification.findMany({
      where: { userId, isRead },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByType(type: NotificationType): Promise<Notification[]> {
    return this.prisma.notification.findMany({
      where: { type },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markAsRead(id: string): Promise<Notification> {
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string): Promise<{ count: number }> {
    const result = await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { count: result.count };
  }

  async countUnread(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { userId, isRead: false },
    });
  }

  async countByType(type: NotificationType): Promise<number> {
    return this.prisma.notification.count({ where: { type } });
  }

  async deleteOldNotifications(
    userId: string,
    beforeDate: Date,
  ): Promise<number> {
    const result = await this.prisma.notification.deleteMany({
      where: {
        userId,
        createdAt: { lt: beforeDate },
      },
    });
    return result.count;
  }
}
