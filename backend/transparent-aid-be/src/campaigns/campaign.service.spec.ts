import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { CampaignService } from './campaign.service';
import { CampaignRepository } from './campaign.repository';
import { CampaignStatus, Campaign } from '../../generated/prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { CacheService } from '../cache/cache.service';
import { EmailService } from '../notifications/email.service';
import { UserRepository } from '../users/user.repository';

describe('CampaignService', () => {
  let service: CampaignService;
  let repository: jest.Mocked<CampaignRepository>;
  let cacheService: jest.Mocked<CacheService>;

  const mockCampaign: Campaign = {
    id: '1',
    organizerId: 'org-1',
    moderatorId: null,
    recipientId: null,
    title: 'Test Campaign',
    description: 'Test Description',
    category: 'Education',
    goalAmount: new Decimal(1000),
    currentAmount: new Decimal(500),
    status: CampaignStatus.ACTIVE,
    startDate: new Date(),
    endDate: new Date(),
    blockchainAddress: null,
    metadata: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignService,
        {
          provide: CampaignRepository,
          useValue: {
            create: jest.fn(),
            findById: jest.fn(),
            findAll: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            findByOrganizer: jest.fn(),
            findByStatus: jest.fn(),
            findActiveCampaigns: jest.fn(),
            searchCampaigns: jest.fn(),
            updateStatus: jest.fn(),
            updateCurrentAmount: jest.fn(),
            updateMetadata: jest.fn(),
            getMetadata: jest.fn(),
            deleteMetadata: jest.fn(),
            countByOrganizer: jest.fn(),
            countByStatus: jest.fn(),
            getTotalDonations: jest.fn(),
            getStatistics: jest.fn(),
          },
        },
        {
          provide: CacheService,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            del: jest.fn(),
            delPattern: jest.fn(),
          },
        },
        {
          provide: EmailService,
          useValue: {
            getCampaignCreatedTemplate: jest.fn(),
            sendWithRetry: jest.fn(),
          },
        },
        {
          provide: UserRepository,
          useValue: {
            findById: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CampaignService>(CampaignService);
    repository = module.get(CampaignRepository);
    cacheService = module.get(CacheService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a campaign successfully', async () => {
      repository.create.mockResolvedValue(mockCampaign);

      const result = await service.create('org-1', {
        title: 'Test Campaign',
        description: 'Test Description',
        goalAmount: 1000,
      });

      expect(repository.create).toHaveBeenCalledWith({
        title: 'Test Campaign',
        description: 'Test Description',
        goalAmount: 1000,
        organizerId: 'org-1',
        status: CampaignStatus.DRAFT,
      });
      expect(result).toHaveProperty('id');
    });

    it('should throw BadRequestException on creation failure', async () => {
      repository.create.mockRejectedValue(new Error('DB Error'));

      await expect(
        service.create('org-1', {
          title: 'Test',
          description: 'Test',
          goalAmount: 100,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll', () => {
    it('should return campaigns with pagination', async () => {
      cacheService.get.mockResolvedValue(null);
      repository.findAll.mockResolvedValue({
        campaigns: [mockCampaign],
        total: 1,
      });

      const result = await service.findAll({ skip: 0, take: 10 });

      expect(repository.findAll).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
      });
      expect(result.campaigns).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should return cached campaigns', async () => {
      const cachedResult = {
        campaigns: [mockCampaign],
        total: 1,
      };
      cacheService.get.mockResolvedValue(cachedResult);

      const result = await service.findAll({ skip: 0, take: 10 });

      expect(cacheService.get).toHaveBeenCalled();
      expect(repository.findAll).not.toHaveBeenCalled();
      expect(result.campaigns).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should apply filters correctly', async () => {
      cacheService.get.mockResolvedValue(null);
      repository.findAll.mockResolvedValue({
        campaigns: [mockCampaign],
        total: 1,
      });

      const where = { status: CampaignStatus.ACTIVE, category: 'Education' };
      await service.findAll({
        skip: 0,
        take: 10,
        where,
        orderBy: { createdAt: 'desc' },
      });

      expect(repository.findAll).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        where,
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should return empty array when no campaigns found', async () => {
      cacheService.get.mockResolvedValue(null);
      repository.findAll.mockResolvedValue({
        campaigns: [],
        total: 0,
      });

      const result = await service.findAll({ skip: 0, take: 10 });

      expect(result.campaigns).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('findById', () => {
    it('should return campaign by id', async () => {
      cacheService.get.mockResolvedValue(null);
      repository.findById.mockResolvedValue(mockCampaign);

      const result = await service.findById('1');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(result).toHaveProperty('id', '1');
    });

    it('should return cached campaign', async () => {
      cacheService.get.mockResolvedValue(mockCampaign);

      const result = await service.findById('1');

      expect(cacheService.get).toHaveBeenCalled();
      expect(repository.findById).not.toHaveBeenCalled();
      expect(result).toHaveProperty('id', '1');
    });

    it('should throw NotFoundException when campaign not found', async () => {
      cacheService.get.mockResolvedValue(null);
      repository.findById.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update campaign successfully', async () => {
      repository.findById.mockResolvedValue(mockCampaign);
      repository.update.mockResolvedValue(mockCampaign);

      const result = await service.update('1', { title: 'Updated Title' }, 'org-1');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.update).toHaveBeenCalledWith('1', {
        title: 'Updated Title',
      });
      expect(result).toHaveProperty('id');
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.update('nonexistent', {}, 'org-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when user has no permission', async () => {
      const otherCampaign = { ...mockCampaign, organizerId: 'other-org' };
      repository.findById.mockResolvedValue(otherCampaign);

      await expect(service.update('1', { title: 'Updated' }, 'org-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('delete', () => {
    it('should delete campaign successfully', async () => {
      repository.findById.mockResolvedValue(mockCampaign);
      repository.delete.mockResolvedValue(mockCampaign);

      await service.delete('1', 'org-1');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.delete).toHaveBeenCalledWith('1');
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete('nonexistent', 'org-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when user has no permission', async () => {
      const otherCampaign = { ...mockCampaign, organizerId: 'other-org' };
      repository.findById.mockResolvedValue(otherCampaign);

      await expect(service.delete('1', 'org-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('updateStatus', () => {
    it('should update campaign status', async () => {
      const updatedCampaign = { ...mockCampaign, status: CampaignStatus.COMPLETED };
      repository.findById.mockResolvedValue(mockCampaign);
      repository.updateStatus.mockResolvedValue(updatedCampaign);

      const result = await service.updateStatus('1', CampaignStatus.COMPLETED, 'org-1');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.updateStatus).toHaveBeenCalledWith(
        '1',
        CampaignStatus.COMPLETED,
      );
      expect(result).toHaveProperty('status', CampaignStatus.COMPLETED);
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.updateStatus('nonexistent', CampaignStatus.COMPLETED, 'org-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when user has no permission', async () => {
      const otherCampaign = { ...mockCampaign, organizerId: 'other-org' };
      repository.findById.mockResolvedValue(otherCampaign);

      await expect(
        service.updateStatus('1', CampaignStatus.COMPLETED, 'org-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateCurrentAmount', () => {
    it('should update current amount', async () => {
      repository.findById.mockResolvedValue(mockCampaign);
      repository.updateCurrentAmount.mockResolvedValue(mockCampaign);

      const result = await service.updateCurrentAmount('1', 100);

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.updateCurrentAmount).toHaveBeenCalledWith('1', 100);
      expect(result).toHaveProperty('currentAmount');
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.updateCurrentAmount('nonexistent', 100),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByOrganizer', () => {
    it('should return campaigns by organizer', async () => {
      repository.findByOrganizer.mockResolvedValue([mockCampaign]);

      const result = await service.findByOrganizer('org-1');

      expect(repository.findByOrganizer).toHaveBeenCalledWith('org-1');
      expect(result).toHaveLength(1);
    });
  });

  describe('findByStatus', () => {
    it('should return campaigns by status', async () => {
      repository.findByStatus.mockResolvedValue([mockCampaign]);

      const result = await service.findByStatus(CampaignStatus.ACTIVE);

      expect(repository.findByStatus).toHaveBeenCalledWith(CampaignStatus.ACTIVE);
      expect(result).toHaveLength(1);
    });
  });

  describe('findActiveCampaigns', () => {
    it('should return active campaigns', async () => {
      repository.findActiveCampaigns.mockResolvedValue([mockCampaign]);

      const result = await service.findActiveCampaigns();

      expect(repository.findActiveCampaigns).toHaveBeenCalled();
      expect(result).toHaveLength(1);
    });
  });

  describe('searchCampaigns', () => {
    it('should return search results', async () => {
      repository.searchCampaigns.mockResolvedValue([mockCampaign]);

      const result = await service.searchCampaigns('test');

      expect(repository.searchCampaigns).toHaveBeenCalledWith('test');
      expect(result).toHaveLength(1);
    });
  });

  describe('start', () => {
    it('should start campaign', async () => {
      repository.findById.mockResolvedValue(mockCampaign);
      repository.updateStatus.mockResolvedValue(mockCampaign);

      const result = await service.start('1', 'org-1');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.updateStatus).toHaveBeenCalledWith('1', CampaignStatus.ACTIVE);
      expect(result).toHaveProperty('status', CampaignStatus.ACTIVE);
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.start('nonexistent', 'org-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('cancelCampaign', () => {
    it('should cancel campaign', async () => {
      const campaignWithModerator = { ...mockCampaign, moderatorId: 'org-1' };
      const cancelledCampaign = { ...campaignWithModerator, status: CampaignStatus.CANCELLED };
      repository.findById.mockResolvedValue(campaignWithModerator);
      repository.updateStatus.mockResolvedValue(cancelledCampaign);
      repository.updateMetadata.mockResolvedValue(cancelledCampaign);

      const result = await service.cancelCampaign('1', undefined, 'org-1');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.updateStatus).toHaveBeenCalledWith('1', CampaignStatus.CANCELLED);
      expect(result).toHaveProperty('status', CampaignStatus.CANCELLED);
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.cancelCampaign('nonexistent', undefined, 'org-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateMetadata', () => {
    it('should update campaign metadata', async () => {
      repository.findById.mockResolvedValue(mockCampaign);
      repository.updateMetadata.mockResolvedValue(mockCampaign);

      const metadata = { key: 'value' };
      const result = await service.updateMetadata('1', metadata, 'org-1');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.updateMetadata).toHaveBeenCalledWith('1', metadata);
      expect(result).toHaveProperty('metadata');
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.updateMetadata('nonexistent', {}, 'org-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getMetadata', () => {
    it('should return campaign metadata', async () => {
      repository.getMetadata.mockResolvedValue({ key: 'value' });

      const result = await service.getMetadata('1');

      expect(repository.getMetadata).toHaveBeenCalledWith('1');
      expect(result).toBeDefined();
    });

    it('should return null when campaign not found', async () => {
      repository.getMetadata.mockResolvedValue(null);

      const result = await service.getMetadata('nonexistent');

      expect(repository.getMetadata).toHaveBeenCalledWith('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('deleteMetadata', () => {
    it('should delete campaign metadata', async () => {
      repository.findById.mockResolvedValue(mockCampaign);
      repository.updateMetadata.mockResolvedValue(mockCampaign);

      await service.deleteMetadata('1', 'org-1');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.updateMetadata).toHaveBeenCalledWith('1', {});
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.deleteMetadata('nonexistent', 'org-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('countByOrganizer', () => {
    it('should return count of campaigns by organizer', async () => {
      repository.countByOrganizer.mockResolvedValue(5);

      const result = await service.countByOrganizer('org-1');

      expect(repository.countByOrganizer).toHaveBeenCalledWith('org-1');
      expect(result).toBe(5);
    });
  });

  describe('countByStatus', () => {
    it('should return count of campaigns by status', async () => {
      repository.countByStatus.mockResolvedValue(10);

      const result = await service.countByStatus(CampaignStatus.ACTIVE);

      expect(repository.countByStatus).toHaveBeenCalledWith(CampaignStatus.ACTIVE);
      expect(result).toBe(10);
    });
  });

  describe('getTotalDonations', () => {
    it('should return total donations for campaign', async () => {
      repository.getTotalDonations.mockResolvedValue(1000);

      const result = await service.getTotalDonations('1');

      expect(repository.getTotalDonations).toHaveBeenCalledWith('1');
      expect(result).toBe(1000);
    });
  });

  describe('getStatistics', () => {
    it('should return campaign statistics', async () => {
      const mockStats = {
        totalDonations: 1000,
        uniqueDonors: 50,
        averageDonation: 20,
        completionPercentage: 50,
        donationCount: 50,
      };
      repository.getStatistics.mockResolvedValue(mockStats);

      const result = await service.getStatistics('1');

      expect(repository.getStatistics).toHaveBeenCalledWith('1');
      expect(result).toEqual(mockStats);
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.getStatistics.mockResolvedValue(null);

      await expect(service.getStatistics('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw InternalServerErrorException on error', async () => {
      repository.getStatistics.mockRejectedValue(new Error('DB Error'));

      await expect(service.getStatistics('1')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getDonationStatistics', () => {
    it('should return donation statistics', async () => {
      const mockStats = {
        totalDonations: 1000,
        uniqueDonors: 50,
        averageDonation: 20,
        completionPercentage: 50,
        donationCount: 50,
      };
      repository.getStatistics.mockResolvedValue(mockStats);

      const result = await service.getDonationStatistics('1');

      expect(repository.getStatistics).toHaveBeenCalledWith('1');
      expect(result).toEqual(mockStats);
    });
  });

  describe('assignModerator', () => {
    it('should assign moderator to campaign', async () => {
      repository.findById.mockResolvedValue(mockCampaign);
      const updatedCampaign = { ...mockCampaign, moderatorId: 'mod-1' };
      repository.update.mockResolvedValue(updatedCampaign);

      const result = await service.assignModerator('1', 'mod-1', 'org-1');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.update).toHaveBeenCalledWith('1', { moderatorId: 'mod-1' });
      expect(result).toHaveProperty('moderatorId', 'mod-1');
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.assignModerator('nonexistent', 'mod-1', 'admin')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when user has no permission', async () => {
      repository.findById.mockResolvedValue(mockCampaign);

      await expect(service.assignModerator('1', 'mod-1', 'org-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('updateBlockchainAddress', () => {
    it('should update blockchain address', async () => {
      repository.findById.mockResolvedValue(mockCampaign);
      const updatedCampaign = { ...mockCampaign, blockchainAddress: '0x123' };
      repository.update.mockResolvedValue(updatedCampaign);

      const result = await service.updateBlockchainAddress('1', '0x123');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.update).toHaveBeenCalledWith('1', { blockchainAddress: '0x123' });
      expect(result).toHaveProperty('blockchainAddress', '0x123');
    });

    it('should throw NotFoundException when campaign not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.updateBlockchainAddress('nonexistent', '0x123')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
