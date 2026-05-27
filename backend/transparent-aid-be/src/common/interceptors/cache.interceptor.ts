import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { CacheService } from '../../cache/cache.service';
import {
  CACHE_KEY_METADATA,
  CACHE_TTL_METADATA,
} from '../decorators/cache.decorator';

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  constructor(
    private reflector: Reflector,
    @Inject(CacheService) private cacheService: CacheService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const cacheKeyBase = this.reflector.get<string>(
      CACHE_KEY_METADATA,
      context.getHandler(),
    );
    const cacheTTL =
      this.reflector.get<number>(CACHE_TTL_METADATA, context.getHandler()) ||
      300; // Default TTL: 5 minutes

    if (!cacheKeyBase) {
      return next.handle();
    }

    // Generate dynamic cache key based on request parameters
    const request = context.switchToHttp().getRequest();
    const cacheKey = this.generateCacheKey(cacheKeyBase, request);

    // Try to get from cache
    const cachedValue = await this.cacheService.get(cacheKey);
    if (cachedValue !== undefined) {
      return of(cachedValue);
    }

    // Execute and cache result
    return next.handle().pipe(
      tap(async (data) => {
        await this.cacheService.set(cacheKey, data, cacheTTL);
      }),
    );
  }

  private generateCacheKey(baseKey: string, request: any): string {
    const params = request.params || {};
    const query = request.query || {};
    const user = request.user || {};

    // For campaign details, use ID
    if (baseKey === 'campaign:detail' && params.id) {
      return `${baseKey}:${params.id}`;
    }

    // For campaign list, use query params
    if (baseKey === 'campaigns:list') {
      const queryString = JSON.stringify(query);
      return `${baseKey}:${queryString}`;
    }

    // For user profile, use user ID
    if (baseKey === 'user:profile' && user.sub) {
      return `${baseKey}:${user.sub}`;
    }

    // For user statistics, use user ID
    if (baseKey === 'user:statistics' && user.sub) {
      return `${baseKey}:${user.sub}`;
    }

    return baseKey;
  }
}
