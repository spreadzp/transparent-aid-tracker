import { Test, TestingModule } from '@nestjs/testing';
import { RecipientRepository } from './recipient.repository';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('RecipientRepository', () => {
  let repository: RecipientRepository;
  let prismaService: jest.Mocked<PrismaService>;

  const mockPrismaService = {
    recipient: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    campaign: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    donation: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecipientRepository,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    repository = module.get<RecipientRepository>(RecipientRepository);
    prismaService = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a recipient', async () => {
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

      mockPrismaService.recipient.create.mockResolvedValue(mockRecipient);

      const result = await repository.create({
        name: 'Test Recipient',
        did: 'did:test:123',
        region: 'US',
      });

      expect(result).toEqual(mockRecipient);
      expect(prismaService.recipient.create).toHaveBeenCalledWith({
        data: {
          name: 'Test Recipient',
          did: 'did:test:123',
          region: 'US',
        },
      });
    });
  });

  describe('findById', () => {
    it('should return a recipient by id', async () => {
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

      mockPrismaService.recipient.findUnique.mockResolvedValue(mockRecipient);

      const result = await repository.findById('1');

      expect(result).toEqual(mockRecipient);
      expect(prismaService.recipient.findUnique).toHaveBeenCalledWith({
        where: { id: '1' },
      });
    });

    it('should return null if recipient not found', async () => {
      mockPrismaService.recipient.findUnique.mockResolvedValue(null);

      const result = await repository.findById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('findByDid', () => {
    it('should return a recipient by DID', async () => {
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

      mockPrismaService.recipient.findUnique.mockResolvedValue(mockRecipient);

      const result = await repository.findByDid('did:test:123');

      expect(result).toEqual(mockRecipient);
      expect(prismaService.recipient.findUnique).toHaveBeenCalledWith({
        where: { did: 'did:test:123' },
      });
    });

    it('should return null if recipient not found by DID', async () => {
      mockPrismaService.recipient.findUnique.mockResolvedValue(null);

      const result = await repository.findByDid('did:nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return paginated recipients', async () => {
      const mockRecipients = [
        {
          id: '1',
          name: 'Recipient 1',
          did: 'did:test:1',
          verified: true,
          region: 'US',
          avatar: null,
          description: 'Description 1',
          totalReceived: { toNumber: () => 100 },
          donationCount: 5,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '2',
          name: 'Recipient 2',
          did: 'did:test:2',
          verified: false,
          region: 'UK',
          avatar: null,
          description: 'Description 2',
          totalReceived: { toNumber: () => 200 },
          donationCount: 10,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockPrismaService.recipient.findMany.mockResolvedValue(mockRecipients);
      mockPrismaService.recipient.count.mockResolvedValue(2);

      const result = await repository.findAll({ skip: 0, take: 10 });

      expect(result).toEqual({
        recipients: mockRecipients,
        total: 2,
      });
      expect(prismaService.recipient.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        where: undefined,
        orderBy: undefined,
      });
      expect(prismaService.recipient.count).toHaveBeenCalledWith({
        where: undefined,
      });
    });
  });

  describe('update', () => {
    it('should update a recipient', async () => {
      const mockRecipient = {
        id: '1',
        name: 'Updated Recipient',
        did: 'did:test:123',
        verified: false,
        region: 'US',
        avatar: null,
        description: 'Updated description',
        totalReceived: { toNumber: () => 0 },
        donationCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.recipient.findUnique.mockResolvedValue(mockRecipient);
      mockPrismaService.recipient.update.mockResolvedValue(mockRecipient);

      const result = await repository.update('1', { name: 'Updated Recipient' });

      expect(result).toEqual(mockRecipient);
      expect(prismaService.recipient.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: { name: 'Updated Recipient' },
      });
    });

    it('should throw NotFoundException if recipient not found', async () => {
      mockPrismaService.recipient.findUnique.mockResolvedValue(null);

      await expect(repository.update('nonexistent', { name: 'Test' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('delete', () => {
    it('should delete a recipient', async () => {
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

      mockPrismaService.recipient.findUnique.mockResolvedValue(mockRecipient);
      mockPrismaService.recipient.delete.mockResolvedValue(mockRecipient);

      const result = await repository.delete('1');

      expect(result).toEqual(mockRecipient);
      expect(prismaService.recipient.delete).toHaveBeenCalledWith({
        where: { id: '1' },
      });
    });

    it('should throw NotFoundException if recipient not found', async () => {
      mockPrismaService.recipient.findUnique.mockResolvedValue(null);

      await expect(repository.delete('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('markAsVerified', () => {
    it('should mark recipient as verified', async () => {
      const mockRecipient = {
        id: '1',
        name: 'Test Recipient',
        did: 'did:test:123',
        verified: true,
        region: 'US',
        avatar: null,
        description: 'Test description',
        totalReceived: { toNumber: () => 0 },
        donationCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.recipient.update.mockResolvedValue(mockRecipient);

      const result = await repository.markAsVerified('1');

      expect(result).toEqual(mockRecipient);
      expect(prismaService.recipient.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: { verified: true },
      });
    });
  });
});
