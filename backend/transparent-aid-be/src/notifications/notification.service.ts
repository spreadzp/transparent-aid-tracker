import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { NotificationRepository } from './notification.repository';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';
import { NotificationPreferencesDto } from './dto/notification-preferences.dto';
import { NotificationType, Prisma } from '../../generated/prisma/client';
import { CacheService } from '../cache/cache.service';
import { EmailService } from './email.service';
import { UserRepository } from '../users/user.repository';

@Injectable()
export class NotificationService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly cacheService: CacheService,
    private readonly emailService: EmailService,
    private readonly userRepository: UserRepository,
  ) {}

  async create(
    createNotificationDto: CreateNotificationDto,
  ): Promise<NotificationResponseDto> {
    try {
      const notification = await this.notificationRepository.create({
        userId: createNotificationDto.userId,
        type: createNotificationDto.type as NotificationType,
        title: createNotificationDto.title,
        message: createNotificationDto.message,
        isRead: createNotificationDto.isRead ?? false,
      });

      // Invalidate cache
      await this.cacheService.delPattern(
        `notifications:user:${createNotificationDto.userId}:*`,
      );
      await this.cacheService.delPattern('notifications:list:*');

      return this.toResponseDto(notification);
    } catch (error) {
      throw new BadRequestException('Failed to create notification');
    }
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: any;
    orderBy?: any;
  }): Promise<{ notifications: NotificationResponseDto[]; total: number }> {
    const { notifications, total } =
      await this.notificationRepository.findAll(params);
    return {
      notifications: notifications.map((n) => this.toResponseDto(n)),
      total,
    };
  }

  async findById(id: string): Promise<NotificationResponseDto> {
    const notification = await this.notificationRepository.findById(id);

    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    return this.toResponseDto(notification);
  }

  async findByUser(userId: string): Promise<NotificationResponseDto[]> {
    const notifications = await this.notificationRepository.findByUser(userId);
    return notifications.map((n) => this.toResponseDto(n));
  }

  async findByUserAndStatus(
    userId: string,
    isRead: boolean,
  ): Promise<NotificationResponseDto[]> {
    const notifications = await this.notificationRepository.findByUserAndStatus(
      userId,
      isRead,
    );
    return notifications.map((n) => this.toResponseDto(n));
  }

  async update(
    id: string,
    updateNotificationDto: UpdateNotificationDto,
  ): Promise<NotificationResponseDto> {
    try {
      const notification = await this.notificationRepository.findById(id);
      if (!notification) {
        throw new NotFoundException(`Notification with ID ${id} not found`);
      }

      const updatedNotification = await this.notificationRepository.update(
        id,
        updateNotificationDto as Prisma.NotificationUncheckedUpdateInput,
      );

      // Invalidate cache
      await this.cacheService.delPattern(`notifications:${id}:*`);
      await this.cacheService.delPattern(
        `notifications:user:${notification.userId}:*`,
      );
      await this.cacheService.delPattern('notifications:list:*');

      return this.toResponseDto(updatedNotification);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to update notification');
    }
  }

  async markAsRead(id: string): Promise<NotificationResponseDto> {
    const notification = await this.notificationRepository.findById(id);
    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    const updatedNotification =
      await this.notificationRepository.markAsRead(id);

    // Invalidate cache
    await this.cacheService.delPattern(`notifications:${id}:*`);
    await this.cacheService.delPattern(
      `notifications:user:${notification.userId}:*`,
    );

    return this.toResponseDto(updatedNotification);
  }

  async markAllAsRead(userId: string): Promise<{ count: number }> {
    const result = await this.notificationRepository.markAllAsRead(userId);

    // Invalidate cache
    await this.cacheService.delPattern(`notifications:user:${userId}:*`);
    await this.cacheService.delPattern('notifications:list:*');

    return result;
  }

  async countUnread(userId: string): Promise<number> {
    return this.notificationRepository.countUnread(userId);
  }

  async delete(id: string): Promise<void> {
    const notification = await this.notificationRepository.findById(id);
    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    await this.notificationRepository.delete(id);

    // Invalidate cache
    await this.cacheService.delPattern(`notifications:${id}:*`);
    await this.cacheService.delPattern(
      `notifications:user:${notification.userId}:*`,
    );
    await this.cacheService.delPattern('notifications:list:*');
  }

  // Helper methods for creating specific notification types
  async createDonationReceived(
    userId: string,
    amount: number,
    campaignTitle: string,
  ): Promise<NotificationResponseDto> {
    return this.create({
      userId,
      type: 'DONATION_RECEIVED',
      title: 'Donation Received',
      message: `You received a donation of ${amount} for campaign "${campaignTitle}"`,
    });
  }

  async createDonationCompleted(
    userId: string,
    amount: number,
    campaignTitle: string,
  ): Promise<NotificationResponseDto> {
    return this.create({
      userId,
      type: 'DONATION_COMPLETED',
      title: 'Donation Completed',
      message: `Your donation of ${amount} for campaign "${campaignTitle}" has been completed`,
    });
  }

  async createDonationFailed(
    userId: string,
    amount: number,
    campaignTitle: string,
  ): Promise<NotificationResponseDto> {
    return this.create({
      userId,
      type: 'DONATION_FAILED',
      title: 'Donation Failed',
      message: `Your donation of ${amount} for campaign "${campaignTitle}" failed`,
    });
  }

  async createRefundInitiated(
    userId: string,
    amount: number,
  ): Promise<NotificationResponseDto> {
    return this.create({
      userId,
      type: 'REFUND_INITIATED',
      title: 'Refund Initiated',
      message: `A refund of ${amount} has been initiated for your donation`,
    });
  }

  async createRefundCompleted(
    userId: string,
    amount: number,
  ): Promise<NotificationResponseDto> {
    return this.create({
      userId,
      type: 'REFUND_COMPLETED',
      title: 'Refund Completed',
      message: `Your refund of ${amount} has been completed`,
    });
  }

  async createCampaignCreated(
    userId: string,
    campaignTitle: string,
  ): Promise<NotificationResponseDto> {
    return this.create({
      userId,
      type: 'CAMPAIGN_CREATED',
      title: 'Campaign Created',
      message: `Your campaign "${campaignTitle}" has been created successfully`,
    });
  }

  async createCampaignUpdated(
    userId: string,
    campaignTitle: string,
  ): Promise<NotificationResponseDto> {
    return this.create({
      userId,
      type: 'CAMPAIGN_UPDATED',
      title: 'Campaign Updated',
      message: `Your campaign "${campaignTitle}" has been updated`,
    });
  }

  async createCampaignCompleted(
    userId: string,
    campaignTitle: string,
  ): Promise<NotificationResponseDto> {
    return this.create({
      userId,
      type: 'CAMPAIGN_COMPLETED',
      title: 'Campaign Completed',
      message: `Your campaign "${campaignTitle}" has been completed`,
    });
  }

  async getPreferences(userId: string): Promise<any> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Default preferences if not set
    const defaultPreferences = {
      donationReceived: true,
      donationCompleted: true,
      donationFailed: true,
      refundInitiated: true,
      refundCompleted: true,
      refundRejected: true,
      campaignCreated: true,
      campaignUpdated: true,
      campaignCompleted: true,
      emailEnabled: true,
      pushEnabled: true,
    };

    return (user.preferences as any) || defaultPreferences;
  }

  async updatePreferences(
    userId: string,
    preferences: NotificationPreferencesDto,
  ): Promise<any> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    const currentPreferences = (user.preferences as any) || {};
    const updatedPreferences = { ...currentPreferences, ...preferences };

    await this.userRepository.update(userId, {
      preferences: updatedPreferences as Prisma.UserUpdateInput['preferences'],
    });

    // Invalidate cache
    await this.cacheService.delPattern(`user:profile:${userId}`);
    await this.cacheService.delPattern(`user:statistics:${userId}`);

    return updatedPreferences;
  }

  private async shouldSendNotification(
    userId: string,
    type: NotificationType,
  ): Promise<boolean> {
    const preferences = await this.getPreferences(userId);

    const typePreferenceMap: Record<NotificationType, string> = {
      DONATION_RECEIVED: 'donationReceived',
      DONATION_COMPLETED: 'donationCompleted',
      DONATION_FAILED: 'donationFailed',
      REFUND_INITIATED: 'refundInitiated',
      REFUND_COMPLETED: 'refundCompleted',
      CAMPAIGN_CREATED: 'campaignCreated',
      CAMPAIGN_UPDATED: 'campaignUpdated',
      CAMPAIGN_COMPLETED: 'campaignCompleted',
    };

    const preferenceKey = typePreferenceMap[type];
    return preferences[preferenceKey] !== false;
  }

  private async sendEmailIfEnabled(
    userId: string,
    type: NotificationType,
    template: any,
  ): Promise<void> {
    const preferences = await this.getPreferences(userId);
    if (!preferences.emailEnabled) {
      return;
    }

    const user = await this.userRepository.findById(userId);
    if (!user || !user.email) {
      return;
    }

    // Use sendWithRetry for async email sending with retry logic
    await this.emailService.sendWithRetry(user.email, template);
  }

  private toResponseDto(notification: any): NotificationResponseDto {
    return {
      id: notification.id,
      userId: notification.userId,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
      updatedAt: notification.updatedAt,
    };
  }
}
