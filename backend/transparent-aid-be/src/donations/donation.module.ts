import { Module } from '@nestjs/common';
import { DonationController } from './donation.controller';
import { DonationService } from './donation.service';
import { DonationRepository } from './donation.repository';
import { PrismaModule } from '../prisma/prisma.module';
import { CacheModule } from '../cache/cache.module';
import { EmailService } from '../notifications/email.service';
import { UserRepository } from '../users/user.repository';
import { CampaignRepository } from '../campaigns/campaign.repository';

@Module({
  imports: [PrismaModule, CacheModule],
  controllers: [DonationController],
  providers: [
    DonationService,
    DonationRepository,
    EmailService,
    UserRepository,
    CampaignRepository,
  ],
  exports: [DonationService, DonationRepository],
})
export class DonationModule { }
