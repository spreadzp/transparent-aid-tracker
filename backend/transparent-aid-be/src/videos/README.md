# Videos API

## Overview

The Videos API provides endpoints for generating, retrieving, and checking the status of Remotion videos.

## VideosService

The VideosService handles video generation with caching using MD5 hash keys.

### Features

- **MD5 Hash Cache Keys**: Generates unique cache keys based on compositionId and inputProps
- **Redis Caching**: Caches generated videos with 1-hour TTL
- **Cache Invalidation**: Methods to invalidate cache by composition or video ID
- **Progress Tracking**: Tracks video generation progress with status updates

### Methods

#### `generateVideo(generateVideoDto)`
Generates a video with caching:
1. Generates MD5 hash key from compositionId and inputProps
2. Checks cache for existing video
3. If cache miss, renders new video
4. Caches result with 1-hour TTL

#### `getVideo(videoId)`
Retrieves video from cache by video ID.

#### `getVideoStatus(videoId)`
Retrieves video generation status with progress tracking.

#### `updateVideoProgress(videoId, progress, status)`
Updates video generation progress in cache.

#### `invalidateCache(compositionId, inputProps)`
Invalidates cache for specific composition and inputProps.

#### `invalidateVideoCache(videoId)`
Invalidates cache for specific video ID.

#### `generateCacheKey(compositionId, inputProps)`
Generates MD5 hash key for caching.

### Cache Strategy

- **Key Format**: `video:{md5_hash}` for generation cache
- **Status Key Format**: `video:{videoId}:status` for progress tracking
- **TTL**: 3600 seconds (1 hour)
- **Hash Algorithm**: MD5 for consistent key generation

## Endpoints

### POST /api/videos/generate

Starts video generation for a given composition.

**Request Body:**
```json
{
  "compositionId": "CampaignOverview",
  "inputProps": {
    "campaignId": "123"
  }
}
```

**Response (202 Accepted):**
```json
{
  "statusCode": 202,
  "message": "Video generation started",
  "data": {
    "videoId": "video-123",
    "status": "pending"
  }
}
```

**Validation:**
- `compositionId` is required (string, non-empty)
- `inputProps` is optional (object)

### GET /api/videos/:videoId

Retrieves video information by video ID.

**Response (200 OK):**
```json
{
  "statusCode": 200,
  "data": {
    "videoId": "video-123",
    "url": "https://example.com/video.mp4",
    "status": "completed"
  }
}
```

**Error (404 Not Found):**
```json
{
  "statusCode": 404,
  "message": "Video not found"
}
```

### GET /api/videos/:videoId/status

Retrieves video generation status by video ID.

**Response (200 OK):**
```json
{
  "statusCode": 200,
  "data": {
    "videoId": "video-123",
    "status": "processing",
    "progress": 50
  }
}
```

## Error Handling

All endpoints include:
- Comprehensive error logging
- Try-catch blocks for error handling
- Appropriate HTTP status codes
- Detailed error messages in logs

## Logging

The service logs:
- Cache hits and misses
- Video generation start/completion
- Cache invalidation
- Progress updates
- All errors with stack traces

## Module Structure

```
videos/
├── videos.controller.ts      # API endpoints
├── videos.service.ts          # Business logic with caching
├── videos.module.ts           # NestJS module
├── videos.controller.spec.ts  # Controller tests
├── videos.service.spec.ts     # Service tests
├── README.md                  # API documentation
└── dto/
    └── generate-video.dto.ts   # Request validation
```

## TODO

- Integrate with @remotion/renderer for actual video rendering
- Implement real progress tracking with Remotion callbacks
- Add video file storage (S3, local filesystem)
- Add video compression/optimization
- Add webhook notifications for completion
