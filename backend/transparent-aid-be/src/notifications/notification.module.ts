import { Module } from '@nestjs/common';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { NotificationRepository } from './notification.repository';
import { PrismaModule } from '../prisma/prisma.module';
import { CacheModule } from '../cache/cache.module';
import { EmailService } from './email.service';
import { UserRepository } from '../users/user.repository';

@Module({
  imports: [PrismaModule, CacheModule],
  controllers: [NotificationController],
  providers: [
    NotificationService,
    NotificationRepository,
    EmailService,
    UserRepository,
  ],
  exports: [NotificationService, NotificationRepository, EmailService],
})
export class NotificationModule { }
