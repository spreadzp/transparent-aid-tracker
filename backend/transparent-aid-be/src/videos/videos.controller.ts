import {
  Controller,
  Post,
  Body,
  HttpStatus,
  Get,
  Param,
  Logger,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { VideosService } from './videos.service';
import { GenerateVideoDto } from './dto/generate-video.dto';

@Controller('api/videos')
export class VideosController {
  private readonly logger = new Logger(VideosController.name);

  constructor(private readonly videosService: VideosService) { }

  @Post('generate')
  async generateVideo(@Body() generateVideoDto: GenerateVideoDto) {
    try {
      this.logger.log(
        `Starting video generation for composition: ${generateVideoDto.compositionId}`,
      );

      const result = await this.videosService.generateVideo(generateVideoDto);

      this.logger.log(
        `Video generation started successfully. Video ID: ${result.videoId}`,
      );

      return {
        statusCode: HttpStatus.ACCEPTED,
        message: 'Video generation started',
        data: result,
      };
    } catch (error) {
      this.logger.error(
        `Failed to start video generation: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw new InternalServerErrorException('Failed to start video generation');
    }
  }

  @Get(':videoId')
  async getVideo(@Param('videoId') videoId: string) {
    try {
      this.logger.log(`Fetching video: ${videoId}`);

      const video = await this.videosService.getVideo(videoId);

      if (!video) {
        this.logger.warn(`Video not found: ${videoId}`);
        throw new NotFoundException('Video not found');
      }

      this.logger.log(`Video fetched successfully: ${videoId}`);

      return {
        statusCode: HttpStatus.OK,
        data: video,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Failed to fetch video ${videoId}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw new InternalServerErrorException('Failed to fetch video');
    }
  }

  @Get(':videoId/status')
  async getVideoStatus(@Param('videoId') videoId: string) {
    try {
      this.logger.log(`Fetching video status: ${videoId}`);

      const status = await this.videosService.getVideoStatus(videoId);

      this.logger.log(`Video status fetched successfully: ${videoId}`);

      return {
        statusCode: HttpStatus.OK,
        data: status,
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch video status ${videoId}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw new InternalServerErrorException('Failed to fetch video status');
    }
  }
}
