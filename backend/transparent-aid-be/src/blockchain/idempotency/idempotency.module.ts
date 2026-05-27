import { Module } from '@nestjs/common';
import { IdempotencyService } from './idempotency.service';
import { CacheModule } from '../../cache/cache.module';

@Module({
  imports: [CacheModule],
  providers: [IdempotencyService],
  exports: [IdempotencyService],
})
export class IdempotencyModule { }
