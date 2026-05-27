import { Test, TestingModule } from '@nestjs/testing';
import { VideosController } from './videos.controller';
import { VideosService } from './videos.service';

describe('VideosController', () => {
  let controller: VideosController;
  let service: VideosService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VideosController],
      providers: [
        {
          provide: VideosService,
          useValue: {
            generateVideo: jest.fn(),
            getVideo: jest.fn(),
            getVideoStatus: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<VideosController>(VideosController);
    service = module.get<VideosService>(VideosService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('POST /api/videos/generate', () => {
    it('should generate video and return videoId', async () => {
      const generateVideoDto = {
        compositionId: 'CampaignOverview',
        inputProps: { campaignId: '123' },
      };

      const mockResult = { videoId: 'video-123', status: 'pending' };
      jest.spyOn(service, 'generateVideo').mockResolvedValue(mockResult);

      const result = await controller.generateVideo(generateVideoDto);

      expect(result).toEqual({
        statusCode: 202,
        message: 'Video generation started',
        data: mockResult,
      });
      expect(service.generateVideo).toHaveBeenCalledWith(generateVideoDto);
    });

    it('should validate compositionId is required', async () => {
      const generateVideoDto = {
        compositionId: '',
        inputProps: { campaignId: '123' },
      };

      await expect(controller.generateVideo(generateVideoDto)).rejects.toThrow();
    });
  });

  describe('GET /api/videos/:videoId', () => {
    it('should return video data', async () => {
      const mockVideo = {
        videoId: 'video-123',
        url: 'https://example.com/video.mp4',
        status: 'completed',
      };

      jest.spyOn(service, 'getVideo').mockResolvedValue(mockVideo);

      const result = await controller.getVideo('video-123');

      expect(result).toEqual({
        statusCode: 200,
        data: mockVideo,
      });
      expect(service.getVideo).toHaveBeenCalledWith('video-123');
    });
  });

  describe('GET /api/videos/:videoId/status', () => {
    it('should return video status', async () => {
      const mockStatus = {
        videoId: 'video-123',
        status: 'processing',
        progress: 50,
      };

      jest.spyOn(service, 'getVideoStatus').mockResolvedValue(mockStatus);

      const result = await controller.getVideoStatus('video-123');

      expect(result).toEqual({
        statusCode: 200,
        data: mockStatus,
      });
      expect(service.getVideoStatus).toHaveBeenCalledWith('video-123');
    });
  });
});
