import { Injectable, Logger } from '@nestjs/common';
import { CacheService } from '../../cache/cache.service';

interface EventMetrics {
  eventName: string;
  totalProcessed: number;
  totalFailed: number;
  lastProcessedAt: string;
  avgProcessingTimeMs: number;
}

interface EventLog {
  transactionHash: string;
  eventName: string;
  status: 'success' | 'failed';
  processingTimeMs: number;
  timestamp: string;
  eventData?: any;
  error?: string;
}

@Injectable()
export class EventMonitoringService {
  private readonly logger = new Logger(EventMonitoringService.name);
  private readonly METRICS_PREFIX = 'event-metrics:';
  private readonly LOG_PREFIX = 'event-log:';
  private readonly METRICS_TTL = 3600000; // 1 hour in milliseconds
  private readonly LOG_TTL = 86400000; // 24 hours in milliseconds

  constructor(private readonly cacheService: CacheService) {}

  async logEvent(eventLog: EventLog): Promise<void> {
    try {
      const key = this.getLogKey(eventLog.transactionHash);
      await this.cacheService.set(key, JSON.stringify(eventLog), this.LOG_TTL);

      this.logger.log(`Event logged: ${eventLog.transactionHash}`, {
        eventName: eventLog.eventName,
        status: eventLog.status,
        processingTimeMs: eventLog.processingTimeMs,
      });
    } catch (error) {
      this.logger.error('Failed to log event', error);
    }
  }

  async updateMetrics(
    eventName: string,
    status: 'success' | 'failed',
    processingTimeMs: number,
  ): Promise<void> {
    try {
      const key = this.getMetricsKey(eventName);
      const existingMetrics = await this.getMetrics(eventName);

      const newMetrics: EventMetrics = {
        eventName,
        totalProcessed: (existingMetrics?.totalProcessed || 0) + 1,
        totalFailed:
          (existingMetrics?.totalFailed || 0) + (status === 'failed' ? 1 : 0),
        lastProcessedAt: new Date().toISOString(),
        avgProcessingTimeMs: this.calculateAverage(
          existingMetrics?.avgProcessingTimeMs || 0,
          processingTimeMs,
          existingMetrics?.totalProcessed || 0,
        ),
      };

      await this.cacheService.set(
        key,
        JSON.stringify(newMetrics),
        this.METRICS_TTL,
      );
    } catch (error) {
      this.logger.error('Failed to update metrics', error);
    }
  }

  async getMetrics(eventName: string): Promise<EventMetrics | null> {
    try {
      const key = this.getMetricsKey(eventName);
      const cached = await this.cacheService.get(key);
      if (cached && typeof cached === 'string') {
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      this.logger.error('Failed to get metrics', error);
      return null;
    }
  }

  async getAllMetrics(): Promise<EventMetrics[]> {
    try {
      // This would scan the cache for all metrics
      // For simplicity, we'll return empty array for now
      // In production, you'd want a more efficient way to query all metrics
      return [];
    } catch (error) {
      this.logger.error('Failed to get all metrics', error);
      return [];
    }
  }

  async getEventLog(transactionHash: string): Promise<EventLog | null> {
    try {
      const key = this.getLogKey(transactionHash);
      const cached = await this.cacheService.get(key);
      if (cached && typeof cached === 'string') {
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      this.logger.error('Failed to get event log', error);
      return null;
    }
  }

  async getRecentEventLogs(
    eventName: string,
    limit: number = 100,
  ): Promise<EventLog[]> {
    try {
      // This would scan the cache for recent logs of a specific event type
      // For simplicity, we'll return empty array for now
      return [];
    } catch (error) {
      this.logger.error('Failed to get recent event logs', error);
      return [];
    }
  }

  async resetMetrics(eventName: string): Promise<void> {
    try {
      const key = this.getMetricsKey(eventName);
      await this.cacheService.del(key);
      this.logger.log(`Reset metrics for event: ${eventName}`);
    } catch (error) {
      this.logger.error('Failed to reset metrics', error);
    }
  }

  private getMetricsKey(eventName: string): string {
    return `${this.METRICS_PREFIX}${eventName}`;
  }

  private getLogKey(transactionHash: string): string {
    return `${this.LOG_PREFIX}${transactionHash}`;
  }

  private calculateAverage(
    currentAvg: number,
    newValue: number,
    count: number,
  ): number {
    if (count === 0) {
      return newValue;
    }
    return (currentAvg * count + newValue) / (count + 1);
  }
}
