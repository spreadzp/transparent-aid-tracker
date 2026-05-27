import { Module } from '@nestjs/common';
import { RefundController } from './refund.controller';
import { RefundService } from './refund.service';
import { RefundRepository } from './refund.repository';
import { PrismaModule } from '../prisma/prisma.module';
import { CacheModule } from '../cache/cache.module';
import { DonationRepository } from '../donations/donation.repository';
import { NotificationModule } from '../notifications/notification.module';

@Module({
  imports: [PrismaModule, NotificationModule, CacheModule],
  controllers: [RefundController],
  providers: [
    RefundService,
    RefundRepository,
    DonationRepository,
  ],
  exports: [RefundService, RefundRepository],
})
export class RefundModule { }
