import { Module } from '@nestjs/common';
import { EventMonitoringService } from './event-monitoring.service';
import { CacheModule } from '../../cache/cache.module';

@Module({
  imports: [CacheModule],
  providers: [EventMonitoringService],
  exports: [EventMonitoringService],
})
export class EventMonitoringModule { }
