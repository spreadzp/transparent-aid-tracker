import { Injectable, Logger } from '@nestjs/common';

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  hitRate: number;
}

@Injectable()
export class BlockchainCacheService {
  private readonly logger = new Logger(BlockchainCacheService.name);
  private cache = new Map<string, CacheEntry<any>>();
  private stats = {
    hits: 0,
    misses: 0,
  };

  /**
   * Get cached value
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check if entry is expired
    if (Date.now() > entry.timestamp + entry.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      return null;
    }

    this.stats.hits++;
    return entry.data as T;
  }

  /**
   * Set cached value with TTL
   */
  set<T>(key: string, data: T, ttl: number = 60000): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    });
  }

  /**
   * Delete cached value
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
    this.stats.hits = 0;
    this.stats.misses = 0;
    this.logger.log('Cache cleared');
  }

  /**
   * Get or set cached value (cache-aside pattern)
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttl: number = 60000,
  ): Promise<T> {
    const cached = this.get<T>(key);

    if (cached !== null) {
      return cached;
    }

    const data = await factory();
    this.set(key, data, ttl);
    return data;
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    const total = this.stats.hits + this.stats.misses;
    const hitRate = total > 0 ? this.stats.hits / total : 0;

    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      size: this.cache.size,
      hitRate,
    };
  }

  /**
   * Delete expired entries
   */
  deleteExpired(): number {
    let deleted = 0;
    const now = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.timestamp + entry.ttl) {
        this.cache.delete(key);
        deleted++;
      }
    }

    if (deleted > 0) {
      this.logger.log(`Deleted ${deleted} expired cache entries`);
    }

    return deleted;
  }

  /**
   * Get all keys matching a pattern
   */
  getKeys(pattern: string): string[] {
    const regex = new RegExp(pattern);
    return Array.from(this.cache.keys()).filter((key) => regex.test(key));
  }

  /**
   * Delete all keys matching a pattern
   */
  deleteByPattern(pattern: string): number {
    const keys = this.getKeys(pattern);
    let deleted = 0;

    for (const key of keys) {
      if (this.cache.delete(key)) {
        deleted++;
      }
    }

    if (deleted > 0) {
      this.logger.log(`Deleted ${deleted} cache entries matching pattern: ${pattern}`);
    }

    return deleted;
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Check if key exists and is not expired
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * Get cached value with custom TTL check
   */
  getWithCustomTTL<T>(key: string, customTTL: number): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if entry is expired based on custom TTL
    if (Date.now() > entry.timestamp + customTTL) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  /**
   * Warm up cache with initial data
   */
  async warmUp<T>(
    entries: Array<{ key: string; factory: () => Promise<T>; ttl?: number }>,
  ): Promise<void> {
    this.logger.log(`Warming up cache with ${entries.length} entries`);

    await Promise.all(
      entries.map(async ({ key, factory, ttl }) => {
        try {
          const data = await factory();
          this.set(key, data, ttl || 60000);
        } catch (error) {
          this.logger.error(`Failed to warm up cache entry: ${key}`, error);
        }
      }),
    );

    this.logger.log('Cache warm-up completed');
  }

  /**
   * Get multiple cached values
   */
  getMany<T>(keys: string[]): Map<string, T> {
    const result = new Map<string, T>();

    for (const key of keys) {
      const value = this.get<T>(key);
      if (value !== null) {
        result.set(key, value);
      }
    }

    return result;
  }

  /**
   * Set multiple cached values
   */
  setMany<T>(entries: Map<string, { data: T; ttl?: number }>): void {
    for (const [key, { data, ttl }] of entries.entries()) {
      this.set(key, data, ttl || 60000);
    }
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.stats.hits = 0;
    this.stats.misses = 0;
    this.logger.log('Cache statistics reset');
  }
}
