import { Test, TestingModule } from '@nestjs/testing';
import { RecipientService } from './recipient.service';
import { RecipientRepository } from '../repositories/recipient.repository';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateRecipientDto } from '../dto/create-recipient.dto';
import { UpdateRecipientDto } from '../dto/update-recipient.dto';

describe('RecipientService', () => {
  let service: RecipientService;
  let repository: jest.Mocked<RecipientRepository>;

  const mockRecipientRepository = {
    create: jest.fn(),
    findById: jest.fn(),
    findByDid: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    markAsVerified: jest.fn(),
    getCampaigns: jest.fn(),
    getDonations: jest.fn(),
  };

  const mockRecipient = {
    id: '1',
    name: 'Test Recipient',
    did: 'did:test:123',
    verified: false,
    region: 'US',
    avatar: null,
    description: 'Test description',
    totalReceived: { toNumber: () => 0 },
    donationCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecipientService,
        {
          provide: RecipientRepository,
          useValue: mockRecipientRepository,
        },
      ],
    }).compile();

    service = module.get<RecipientService>(RecipientService);
    repository = module.get(RecipientRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a recipient with default values', async () => {
      const createDto: CreateRecipientDto = {
        name: 'Test Recipient',
        did: 'did:test:123',
        region: 'US',
      };

      mockRecipientRepository.create.mockResolvedValue(mockRecipient);

      const result = await service.create(createDto);

      expect(result).toEqual({
        id: '1',
        name: 'Test Recipient',
        did: 'did:test:123',
        verified: false,
        region: 'US',
        avatar: null,
        description: 'Test description',
        totalReceived: 0,
        donationCount: 0,
        createdAt: mockRecipient.createdAt,
        updatedAt: mockRecipient.updatedAt,
      });
      expect(repository.create).toHaveBeenCalledWith({
        ...createDto,
        verified: false,
        totalReceived: 0,
        donationCount: 0,
      });
    });

    it('should throw BadRequestException if DID already exists', async () => {
      const createDto: CreateRecipientDto = {
        name: 'Test Recipient',
        did: 'did:test:123',
      };

      const error: any = new Error('Unique constraint failed');
      error.code = 'P2002';
      mockRecipientRepository.create.mockRejectedValue(error);

      await expect(service.create(createDto)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(createDto)).rejects.toThrow(
        'Recipient with this DID already exists',
      );
    });

    it('should throw BadRequestException on other errors', async () => {
      const createDto: CreateRecipientDto = {
        name: 'Test Recipient',
        did: 'did:test:123',
      };

      mockRecipientRepository.create.mockRejectedValue(new Error('DB error'));

      await expect(service.create(createDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findById', () => {
    it('should return a recipient by id', async () => {
      mockRecipientRepository.findById.mockResolvedValue(mockRecipient);

      const result = await service.findById('1');

      expect(result).toEqual({
        id: '1',
        name: 'Test Recipient',
        did: 'did:test:123',
        verified: false,
        region: 'US',
        avatar: null,
        description: 'Test description',
        totalReceived: 0,
        donationCount: 0,
        createdAt: mockRecipient.createdAt,
        updatedAt: mockRecipient.updatedAt,
      });
      expect(repository.findById).toHaveBeenCalledWith('1');
    });

    it('should throw NotFoundException if recipient not found', async () => {
      mockRecipientRepository.findById.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findById('nonexistent')).rejects.toThrow(
        'Recipient with id nonexistent not found',
      );
    });
  });

  describe('findByDid', () => {
    it('should return a recipient by DID', async () => {
      mockRecipientRepository.findByDid.mockResolvedValue(mockRecipient);

      const result = await service.findByDid('did:test:123');

      expect(result).toEqual({
        id: '1',
        name: 'Test Recipient',
        did: 'did:test:123',
        verified: false,
        region: 'US',
        avatar: null,
        description: 'Test description',
        totalReceived: 0,
        donationCount: 0,
        createdAt: mockRecipient.createdAt,
        updatedAt: mockRecipient.updatedAt,
      });
      expect(repository.findByDid).toHaveBeenCalledWith('did:test:123');
    });

    it('should throw NotFoundException if recipient not found by DID', async () => {
      mockRecipientRepository.findByDid.mockResolvedValue(null);

      await expect(service.findByDid('did:nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated recipients', async () => {
      const mockRecipients = [mockRecipient];
      mockRecipientRepository.findAll.mockResolvedValue({
        recipients: mockRecipients,
        total: 1,
      });

      const result = await service.findAll({ skip: 0, take: 10 });

      expect(result).toEqual({
        recipients: [
          {
            id: '1',
            name: 'Test Recipient',
            did: 'did:test:123',
            verified: false,
            region: 'US',
            avatar: null,
            description: 'Test description',
            totalReceived: 0,
            donationCount: 0,
            createdAt: mockRecipient.createdAt,
            updatedAt: mockRecipient.updatedAt,
          },
        ],
        total: 1,
      });
      expect(repository.findAll).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
      });
    });
  });

  describe('update', () => {
    it('should update a recipient', async () => {
      const updateDto: UpdateRecipientDto = { name: 'Updated Name' };
      const updatedRecipient = { ...mockRecipient, name: 'Updated Name' };

      mockRecipientRepository.update.mockResolvedValue(updatedRecipient);

      const result = await service.update('1', updateDto);

      expect(result.name).toBe('Updated Name');
      expect(repository.update).toHaveBeenCalledWith('1', updateDto);
    });

    it('should throw NotFoundException if recipient not found', async () => {
      const updateDto: UpdateRecipientDto = { name: 'Updated Name' };
      mockRecipientRepository.update.mockRejectedValue(
        new NotFoundException('Recipient not found'),
      );

      await expect(service.update('nonexistent', updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException on other errors', async () => {
      const updateDto: UpdateRecipientDto = { name: 'Updated Name' };
      mockRecipientRepository.update.mockRejectedValue(new Error('DB error'));

      await expect(service.update('1', updateDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('delete', () => {
    it('should delete a recipient', async () => {
      mockRecipientRepository.delete.mockResolvedValue(mockRecipient);

      const result = await service.delete('1');

      expect(result).toEqual({
        id: '1',
        name: 'Test Recipient',
        did: 'did:test:123',
        verified: false,
        region: 'US',
        avatar: null,
        description: 'Test description',
        totalReceived: 0,
        donationCount: 0,
        createdAt: mockRecipient.createdAt,
        updatedAt: mockRecipient.updatedAt,
      });
      expect(repository.delete).toHaveBeenCalledWith('1');
    });

    it('should throw NotFoundException if recipient not found', async () => {
      mockRecipientRepository.delete.mockRejectedValue(
        new NotFoundException('Recipient not found'),
      );

      await expect(service.delete('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException on other errors', async () => {
      mockRecipientRepository.delete.mockRejectedValue(new Error('DB error'));

      await expect(service.delete('1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('markAsVerified', () => {
    it('should mark recipient as verified', async () => {
      const verifiedRecipient = { ...mockRecipient, verified: true };
      mockRecipientRepository.markAsVerified.mockResolvedValue(verifiedRecipient);

      const result = await service.markAsVerified('1');

      expect(result.verified).toBe(true);
      expect(repository.markAsVerified).toHaveBeenCalledWith('1');
    });

    it('should throw NotFoundException if recipient not found', async () => {
      mockRecipientRepository.markAsVerified.mockResolvedValue(null);

      await expect(service.markAsVerified('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getCampaigns', () => {
    it('should return campaigns for a recipient', async () => {
      const mockCampaigns = [{ id: 'c1', title: 'Campaign 1' }];
      mockRecipientRepository.findById.mockResolvedValue(mockRecipient);
      mockRecipientRepository.getCampaigns.mockResolvedValue({
        campaigns: mockCampaigns,
        total: 1,
      });

      const result = await service.getCampaigns('1', { skip: 0, take: 10 });

      expect(result).toEqual({
        campaigns: mockCampaigns,
        total: 1,
      });
      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.getCampaigns).toHaveBeenCalledWith('1', { skip: 0, take: 10 });
    });

    it('should throw NotFoundException if recipient not found', async () => {
      mockRecipientRepository.findById.mockResolvedValue(null);

      await expect(service.getCampaigns('nonexistent', { skip: 0, take: 10 })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getDonations', () => {
    it('should return donations for a recipient', async () => {
      const mockDonations = [{ id: 'd1', amount: 100 }];
      mockRecipientRepository.findById.mockResolvedValue(mockRecipient);
      mockRecipientRepository.getDonations.mockResolvedValue({
        donations: mockDonations,
        total: 1,
      });

      const result = await service.getDonations('1', { skip: 0, take: 10 });

      expect(result).toEqual({
        donations: mockDonations,
        total: 1,
      });
      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(repository.getDonations).toHaveBeenCalledWith('1', { skip: 0, take: 10 });
    });

    it('should throw NotFoundException if recipient not found', async () => {
      mockRecipientRepository.findById.mockResolvedValue(null);

      await expect(service.getDonations('nonexistent', { skip: 0, take: 10 })).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
