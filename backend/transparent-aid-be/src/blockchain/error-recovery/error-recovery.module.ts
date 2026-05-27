import { Module } from '@nestjs/common';
import { ErrorRecoveryService } from './error-recovery.service';
import { CacheModule } from '../../cache/cache.module';

@Module({
  imports: [CacheModule],
  providers: [ErrorRecoveryService],
  exports: [ErrorRecoveryService],
})
export class ErrorRecoveryModule { }
