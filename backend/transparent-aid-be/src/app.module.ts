import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { HealthController } from './health/health.controller';
import { HealthService } from './health/health.service';
import { CampaignModule } from './campaigns/campaign.module';
import { DonationModule } from './donations/donation.module';
import { RefundModule } from './refunds/refund.module';
import { NotificationModule } from './notifications/notification.module';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './users/user.module';
import { BlockchainModule } from './blockchain/blockchain.module';
import { RecipientModule } from './recipients/recipient.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    CampaignModule,
    DonationModule,
    RefundModule,
    NotificationModule,
    AuthModule,
    UserModule,
    BlockchainModule,
    RecipientModule,
  ],
  controllers: [AppController, HealthController],
  providers: [AppService, HealthService],
})
export class AppModule { }
