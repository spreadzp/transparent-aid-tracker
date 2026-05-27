import { Module } from '@nestjs/common';
import { CampaignController } from './campaign.controller';
import { CampaignService } from './campaign.service';
import { CampaignRepository } from './campaign.repository';
import { PrismaModule } from '../prisma/prisma.module';
import { CacheModule } from '../cache/cache.module';
import { EmailService } from '../notifications/email.service';
import { UserRepository } from '../users/user.repository';

@Module({
  imports: [PrismaModule, CacheModule],
  controllers: [CampaignController],
  providers: [
    CampaignService,
    CampaignRepository,
    EmailService,
    UserRepository,
  ],
  exports: [CampaignService, CampaignRepository],
})
export class CampaignModule { }
