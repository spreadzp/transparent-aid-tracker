import { Module, forwardRef } from '@nestjs/common';
import { EventReplayService } from './event-replay.service';
import { BlockchainModule } from '../blockchain.module';
import { IdempotencyModule } from '../idempotency/idempotency.module';

@Module({
  imports: [forwardRef(() => BlockchainModule), IdempotencyModule],
  providers: [EventReplayService],
  exports: [EventReplayService],
})
export class EventReplayModule { }
