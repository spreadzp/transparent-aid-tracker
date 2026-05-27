import {
  Controller,
  Post,
  Body,
  HttpStatus,
  Get,
  Param,
  Patch,
  Delete,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
  BadRequestException,
  UseGuards,
  Request,
} from '@nestjs/common';
import { NotificationService } from './notification.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { NotificationPreferencesDto } from './dto/notification-preferences.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { EmailService } from './email.service';

@Controller('api/notifications')
export class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly emailService: EmailService,
  ) {}

  @Post()
  async create(@Body() createNotificationDto: CreateNotificationDto) {
    const notification = await this.notificationService.create(
      createNotificationDto,
    );

    return {
      statusCode: HttpStatus.CREATED,
      message: 'Notification created successfully',
      data: notification,
    };
  }

  @Get()
  async findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
    @Query('userId') userId?: string,
    @Query('isRead') isRead?: string,
    @Query('type') type?: string,
  ) {
    // Validate pagination parameters
    if (skip < 0) {
      throw new BadRequestException('Skip must be >= 0');
    }
    if (take < 1 || take > 100) {
      throw new BadRequestException('Take must be between 1 and 100');
    }

    const where: any = {};
    if (userId) where.userId = userId;
    if (isRead) where.isRead = isRead === 'true';
    if (type) where.type = type;

    const orderBy: any = { createdAt: 'desc' };

    const result = await this.notificationService.findAll({
      skip,
      take,
      where,
      orderBy,
    });

    return {
      statusCode: HttpStatus.OK,
      data: result.notifications,
      meta: {
        total: result.total,
        skip,
        take,
      },
    };
  }

  @Get('user/:userId')
  async findByUser(@Param('userId') userId: string) {
    const notifications = await this.notificationService.findByUser(userId);

    return {
      statusCode: HttpStatus.OK,
      data: notifications,
    };
  }

  @Get('user/:userId/unread')
  async findByUserUnread(@Param('userId') userId: string) {
    const notifications = await this.notificationService.findByUserAndStatus(
      userId,
      false,
    );

    return {
      statusCode: HttpStatus.OK,
      data: notifications,
    };
  }

  @Get('user/:userId/unread-count')
  async countUnread(@Param('userId') userId: string) {
    const count = await this.notificationService.countUnread(userId);

    return {
      statusCode: HttpStatus.OK,
      data: { count },
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const notification = await this.notificationService.findById(id);

    return {
      statusCode: HttpStatus.OK,
      data: notification,
    };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateNotificationDto: UpdateNotificationDto,
  ) {
    const notification = await this.notificationService.update(
      id,
      updateNotificationDto,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Notification updated successfully',
      data: notification,
    };
  }

  @Patch(':id/read')
  async markAsRead(@Param('id') id: string) {
    const notification = await this.notificationService.markAsRead(id);

    return {
      statusCode: HttpStatus.OK,
      message: 'Notification marked as read',
      data: notification,
    };
  }

  @Patch('user/:userId/read-all')
  async markAllAsRead(@Param('userId') userId: string) {
    const result = await this.notificationService.markAllAsRead(userId);

    return {
      statusCode: HttpStatus.OK,
      message: 'All notifications marked as read',
      data: result,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.notificationService.delete(id);

    return {
      statusCode: HttpStatus.NO_CONTENT,
      message: 'Notification deleted successfully',
    };
  }

  @Get('preferences')
  @UseGuards(JwtAuthGuard)
  async getPreferences(@Request() req: any) {
    const preferences = await this.notificationService.getPreferences(
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      data: preferences,
    };
  }

  @Patch('preferences')
  @UseGuards(JwtAuthGuard)
  async updatePreferences(
    @Request() req: any,
    @Body() preferences: NotificationPreferencesDto,
  ) {
    const updatedPreferences = await this.notificationService.updatePreferences(
      req.user.sub,
      preferences,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Notification preferences updated successfully',
      data: updatedPreferences,
    };
  }

  @Get('email-queue/status')
  async getQueueStatus() {
    const status = this.emailService.getQueueStatus();

    return {
      statusCode: HttpStatus.OK,
      data: status,
    };
  }
}
