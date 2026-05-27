import { Injectable, Logger } from '@nestjs/common';
import { CacheService } from '../../cache/cache.service';

@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger(IdempotencyService.name);
  private readonly CACHE_PREFIX = 'event:';
  private readonly CACHE_TTL = 86400000; // 24 hours in milliseconds

  constructor(private readonly cacheService: CacheService) {}

  async isEventProcessed(transactionHash: string): Promise<boolean> {
    try {
      const key = this.getCacheKey(transactionHash);
      const cached = await this.cacheService.get(key);
      return cached !== null;
    } catch (error) {
      this.logger.error('Failed to check if event is processed', error);
      return false;
    }
  }

  async markEventProcessed(
    transactionHash: string,
    eventData: any,
  ): Promise<void> {
    try {
      const key = this.getCacheKey(transactionHash);
      const value = JSON.stringify({
        transactionHash,
        processedAt: new Date().toISOString(),
        ...eventData,
      });
      await this.cacheService.set(key, value, this.CACHE_TTL);
      this.logger.log(`Event marked as processed: ${transactionHash}`);
    } catch (error) {
      this.logger.error('Failed to mark event as processed', error);
    }
  }

  async getProcessedEvent(transactionHash: string): Promise<any | null> {
    try {
      const key = this.getCacheKey(transactionHash);
      const cached = await this.cacheService.get(key);
      if (cached && typeof cached === 'string') {
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      this.logger.error('Failed to get processed event', error);
      return null;
    }
  }

  private getCacheKey(transactionHash: string): string {
    return `${this.CACHE_PREFIX}${transactionHash}`;
  }
}
