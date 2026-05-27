import { Injectable, Logger } from '@nestjs/common';
import { CacheService } from '../../cache/cache.service';

interface FailedEvent {
  transactionHash: string;
  eventName: string;
  eventData: any;
  error: string;
  retryCount: number;
  lastRetryAt: string;
  createdAt: string;
}

@Injectable()
export class ErrorRecoveryService {
  private readonly logger = new Logger(ErrorRecoveryService.name);
  private readonly FAILED_EVENTS_PREFIX = 'failed-event:';
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY_MS = 5000; // 5 seconds

  constructor(private readonly cacheService: CacheService) {}

  async recordFailedEvent(
    transactionHash: string,
    eventName: string,
    eventData: any,
    error: string,
  ): Promise<void> {
    try {
      const key = this.getFailedEventKey(transactionHash);
      const failedEvent: FailedEvent = {
        transactionHash,
        eventName,
        eventData,
        error,
        retryCount: 0,
        lastRetryAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };

      await this.cacheService.set(key, JSON.stringify(failedEvent), 86400000); // 24 hours
      this.logger.error(`Recorded failed event: ${transactionHash}`, {
        eventName,
        error,
      });
    } catch (error) {
      this.logger.error('Failed to record failed event', error);
    }
  }

  async getFailedEvent(transactionHash: string): Promise<FailedEvent | null> {
    try {
      const key = this.getFailedEventKey(transactionHash);
      const cached = await this.cacheService.get(key);
      if (cached && typeof cached === 'string') {
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      this.logger.error('Failed to get failed event', error);
      return null;
    }
  }

  async incrementRetryCount(transactionHash: string): Promise<void> {
    try {
      const failedEvent = await this.getFailedEvent(transactionHash);
      if (failedEvent) {
        failedEvent.retryCount++;
        failedEvent.lastRetryAt = new Date().toISOString();

        const key = this.getFailedEventKey(transactionHash);
        await this.cacheService.set(key, JSON.stringify(failedEvent), 86400000);

        this.logger.log(
          `Incremented retry count for event: ${transactionHash}`,
          {
            retryCount: failedEvent.retryCount,
          },
        );
      }
    } catch (error) {
      this.logger.error('Failed to increment retry count', error);
    }
  }

  async shouldRetry(transactionHash: string): Promise<boolean> {
    try {
      const failedEvent = await this.getFailedEvent(transactionHash);
      if (!failedEvent) {
        return false;
      }

      return failedEvent.retryCount < this.MAX_RETRIES;
    } catch (error) {
      this.logger.error('Failed to check if should retry', error);
      return false;
    }
  }

  async removeFailedEvent(transactionHash: string): Promise<void> {
    try {
      const key = this.getFailedEventKey(transactionHash);
      await this.cacheService.del(key);
      this.logger.log(`Removed failed event: ${transactionHash}`);
    } catch (error) {
      this.logger.error('Failed to remove failed event', error);
    }
  }

  async getAllFailedEvents(): Promise<FailedEvent[]> {
    try {
      // This would scan the cache for all failed events
      // For simplicity, we'll return empty array for now
      // In production, you'd want a more efficient way to query all failed events
      return [];
    } catch (error) {
      this.logger.error('Failed to get all failed events', error);
      return [];
    }
  }

  async retryFailedEvent(
    transactionHash: string,
    retryFn: () => Promise<void>,
  ): Promise<boolean> {
    try {
      const shouldRetry = await this.shouldRetry(transactionHash);
      if (!shouldRetry) {
        this.logger.warn(`Max retries reached for event: ${transactionHash}`);
        return false;
      }

      // Wait before retry (exponential backoff could be implemented here)
      await this.sleep(this.RETRY_DELAY_MS);

      // Execute retry function
      await retryFn();

      // If successful, remove from failed events
      await this.removeFailedEvent(transactionHash);

      this.logger.log(`Successfully retried event: ${transactionHash}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to retry event: ${transactionHash}`, error);
      await this.incrementRetryCount(transactionHash);
      return false;
    }
  }

  private getFailedEventKey(transactionHash: string): string {
    return `${this.FAILED_EVENTS_PREFIX}${transactionHash}`;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
