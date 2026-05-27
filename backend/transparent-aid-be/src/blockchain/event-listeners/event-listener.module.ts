import { Module, forwardRef } from '@nestjs/common';
import { CampaignCreatedListener } from './campaign-created.listener';
import { VoucherMintedListener } from './voucher-minted.listener';
import { DonationReceivedListener } from './donation-received.listener';
import { RefundRequestedListener } from './refund-requested.listener';
import { RefundApprovedListener } from './refund-approved.listener';
import { EventListenerService } from './event-listener.service';
import { BlockchainModule } from '../blockchain.module';
import { CampaignModule } from '../../campaigns/campaign.module';
import { DonationModule } from '../../donations/donation.module';
import { RefundModule } from '../../refunds/refund.module';
import { IdempotencyModule } from '../idempotency/idempotency.module';
import { EventReplayModule } from '../replay/event-replay.module';
import { ErrorRecoveryModule } from '../error-recovery/error-recovery.module';
import { EventMonitoringModule } from '../monitoring/event-monitoring.module';
import { DatabaseSyncModule } from '../sync/database-sync.module';

@Module({
  imports: [
    forwardRef(() => BlockchainModule),
    CampaignModule,
    DonationModule,
    RefundModule,
    IdempotencyModule,
    EventReplayModule,
    ErrorRecoveryModule,
    EventMonitoringModule,
    DatabaseSyncModule,
  ],
  providers: [
    EventListenerService,
    CampaignCreatedListener,
    VoucherMintedListener,
    DonationReceivedListener,
    RefundRequestedListener,
    RefundApprovedListener,
  ],
  exports: [
    EventListenerService,
    CampaignCreatedListener,
    VoucherMintedListener,
    DonationReceivedListener,
    RefundRequestedListener,
    RefundApprovedListener,
  ],
})
export class EventListenerModule { }
