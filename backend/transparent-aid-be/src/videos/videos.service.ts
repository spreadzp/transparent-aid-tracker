import { Injectable, Logger } from '@nestjs/common';
import { CacheService } from '../cache/cache.service';
import * as crypto from 'crypto';

@Injectable()
export class VideosService {
  private readonly logger = new Logger(VideosService.name);
  private readonly cachePrefix = 'video:';
  private readonly cacheTTL = 3600; // 1 hour

  constructor(private readonly cacheService: CacheService) { }

  async generateVideo(generateVideoDto: any) {
    const cacheKey = this.generateCacheKey(
      generateVideoDto.compositionId,
      generateVideoDto.inputProps,
    );

    // Check cache first
    const cached = await this.cacheService.get(cacheKey);
    if (cached) {
      this.logger.log(`Cache hit for video: ${cacheKey}`);
      return JSON.parse(cached as string);
    }

    this.logger.log(`Cache miss for video: ${cacheKey}, generating new video`);

    // Generate video (placeholder for Remotion renderMedia)
    const result = await this.renderVideo(generateVideoDto);

    // Cache the result
    await this.cacheService.set(
      cacheKey,
      JSON.stringify(result),
      this.cacheTTL,
    );

    this.logger.log(`Video cached: ${cacheKey}`);

    return result;
  }

  async getVideo(videoId: string) {
    const cacheKey = `${this.cachePrefix}${videoId}`;
    const cached = await this.cacheService.get(cacheKey);

    if (cached) {
      return JSON.parse(cached as string);
    }

    return null;
  }

  async getVideoStatus(videoId: string) {
    // Placeholder for status tracking
    // TODO: Implement real progress tracking with Remotion
    const cacheKey = `${this.cachePrefix}${videoId}:status`;
    const cached = await this.cacheService.get(cacheKey);

    if (cached) {
      return JSON.parse(cached as string);
    }

    return {
      videoId,
      status: 'processing',
      progress: 0,
    };
  }

  async updateVideoProgress(videoId: string, progress: number, status: string) {
    const cacheKey = `${this.cachePrefix}${videoId}:status`;
    const statusData = {
      videoId,
      status,
      progress,
      updatedAt: new Date().toISOString(),
    };

    await this.cacheService.set(cacheKey, JSON.stringify(statusData), this.cacheTTL);
    this.logger.log(`Video progress updated: ${videoId} - ${progress}%`);
  }

  async invalidateCache(compositionId: string, inputProps: any) {
    const cacheKey = this.generateCacheKey(compositionId, inputProps);
    await this.cacheService.del(cacheKey);
    this.logger.log(`Cache invalidated: ${cacheKey}`);
  }

  async invalidateVideoCache(videoId: string) {
    const cacheKey = `${this.cachePrefix}${videoId}`;
    await this.cacheService.del(cacheKey);
    this.logger.log(`Video cache invalidated: ${cacheKey}`);
  }

  generateCacheKey(compositionId: string, inputProps: any): string {
    const data = JSON.stringify({ compositionId, inputProps });
    return this.cachePrefix + crypto.createHash('md5').update(data).digest('hex');
  }

  private async renderVideo(generateVideoDto: any) {
    // Placeholder for Remotion renderMedia integration
    // TODO: Integrate with @remotion/renderer
    this.logger.log(
      `Rendering video for composition: ${generateVideoDto.compositionId}`,
    );

    return {
      videoId: `video-${Date.now()}`,
      url: 'https://example.com/video.mp4',
      status: 'completed',
      compositionId: generateVideoDto.compositionId,
      inputProps: generateVideoDto.inputProps,
    };
  }
}
