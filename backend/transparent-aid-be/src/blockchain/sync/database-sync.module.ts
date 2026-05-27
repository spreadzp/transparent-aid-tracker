import { Module, forwardRef } from '@nestjs/common';
import { DatabaseSyncService } from './database-sync.service';
import { BlockchainModule } from '../blockchain.module';
import { CampaignModule } from '../../campaigns/campaign.module';
import { DonationModule } from '../../donations/donation.module';
import { RefundModule } from '../../refunds/refund.module';
import { IdempotencyModule } from '../idempotency/idempotency.module';
import { EventMonitoringModule } from '../monitoring/event-monitoring.module';
import { ErrorRecoveryModule } from '../error-recovery/error-recovery.module';

@Module({
  imports: [
    forwardRef(() => BlockchainModule),
    CampaignModule,
    DonationModule,
    RefundModule,
    IdempotencyModule,
    EventMonitoringModule,
    ErrorRecoveryModule,
  ],
  providers: [DatabaseSyncService],
  exports: [DatabaseSyncService],
})
export class DatabaseSyncModule { }
