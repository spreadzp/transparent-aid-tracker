import { Test, TestingModule } from '@nestjs/testing';
import { DidVerificationService } from './did-verification.service';
import { PrismaService } from '../prisma/prisma.service';

describe('DidVerificationService', () => {
  let service: DidVerificationService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    dIDVerification: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DidVerificationService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<DidVerificationService>(DidVerificationService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('verifyDID', () => {
    it('should return cached verification from database if exists', async () => {
      const mockStored = {
        did: 'did:example:123',
        isVerified: true,
        verificationDate: new Date(),
        verificationMethod: 'mock-did-registry',
        metadata: { publicKey: '0x123' },
      };

      mockPrismaService.dIDVerification.findUnique.mockResolvedValue(mockStored);

      const result = await service.verifyDID('did:example:123');

      expect(result).toEqual({
        did: 'did:example:123',
        isVerified: true,
        verificationDate: mockStored.verificationDate,
        verificationMethod: 'mock-did-registry',
        issuer: 'GitID Smart Contract (Emulated)',
        metadata: mockStored.metadata,
      });

      expect(mockPrismaService.dIDVerification.findUnique).toHaveBeenCalledWith({
        where: { did: 'did:example:123' }
      });
      expect(mockPrismaService.dIDVerification.create).not.toHaveBeenCalled();
    });

    it('should verify new DID and save to database if not cached', async () => {
      mockPrismaService.dIDVerification.findUnique.mockResolvedValue(null);
      mockPrismaService.dIDVerification.create.mockResolvedValue({
        did: 'did:example:123456789abcdefghi',
        isVerified: true,
        verificationDate: new Date(),
        verificationMethod: 'mock-did-registry',
        publicKey: '0x1234567890abcdef',
        serviceEndpoints: { 'did-communication': 'https://example.com/did-comm' },
        metadata: { publicKey: '0x1234567890abcdef', serviceEndpoints: { 'did-communication': 'https://example.com/did-comm' } },
      });

      const result = await service.verifyDID('did:example:123456789abcdefghi');

      expect(result.isVerified).toBe(true);
      expect(result.did).toBe('did:example:123456789abcdefghi');
      expect(mockPrismaService.dIDVerification.create).toHaveBeenCalledWith({
        data: {
          did: 'did:example:123456789abcdefghi',
          walletAddress: null,
          isVerified: true,
          verificationDate: expect.any(Date),
          verificationMethod: 'mock-did-registry',
          publicKey: '0x1234567890abcdef',
          serviceEndpoints: { 'did-communication': 'https://example.com/did-comm' },
          metadata: expect.any(Object),
        }
      });
    });

    it('should verify did:ethr: format and extract wallet address', async () => {
      mockPrismaService.dIDVerification.findUnique.mockResolvedValue(null);
      mockPrismaService.dIDVerification.create.mockResolvedValue({
        did: 'did:ethr:0x1234567890abcdef1234567890abcdef12345678',
        walletAddress: '0x1234567890abcdef1234567890abcdef12345678',
        isVerified: true,
        verificationDate: new Date(),
        verificationMethod: 'gitid-smart-contract',
        publicKey: '0x1234567890abcdef1234567890abcdef12345678',
        metadata: { owner: '0x1234567890abcdef1234567890abcdef12345678', attributes: {} },
      });

      const result = await service.verifyDID('did:ethr:0x1234567890abcdef1234567890abcdef12345678');

      expect(result.isVerified).toBe(true);
      expect(result.verificationMethod).toBe('gitid-smart-contract');
      expect(result.issuer).toBe('GitID Smart Contract (Emulated)');
      expect(result.metadata?.owner).toBe('0x1234567890abcdef1234567890abcdef12345678');
      expect(mockPrismaService.dIDVerification.create).toHaveBeenCalledWith({
        data: {
          did: 'did:ethr:0x1234567890abcdef1234567890abcdef12345678',
          walletAddress: '0x1234567890abcdef1234567890abcdef12345678',
          isVerified: true,
          verificationDate: expect.any(Date),
          verificationMethod: 'gitid-smart-contract',
          publicKey: expect.any(String),
          serviceEndpoints: expect.any(Object),
          metadata: expect.any(Object),
        }
      });
    });

    it('should return unverified result for unknown DID', async () => {
      mockPrismaService.dIDVerification.findUnique.mockResolvedValue(null);
      mockPrismaService.dIDVerification.create.mockResolvedValue({
        did: 'did:example:unknown',
        isVerified: false,
        verificationDate: new Date(),
        verificationMethod: 'mock-did-registry',
        metadata: { error: 'DID not found in registry' },
      });

      const result = await service.verifyDID('did:example:unknown');

      expect(result.isVerified).toBe(false);
      expect(result.metadata?.error).toBe('DID not found in registry');
    });
  });

  describe('findByWalletAddress', () => {
    it('should return DID verification by wallet address', async () => {
      const mockVerification = {
        id: '1',
        did: 'did:example:123',
        walletAddress: '0x1234567890abcdef',
        isVerified: true,
        verificationDate: new Date(),
        verificationMethod: 'mock-did-registry',
        publicKey: '0x123',
        metadata: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.dIDVerification.findFirst.mockResolvedValue(mockVerification);

      const result = await service.findByWalletAddress('0x1234567890abcdef');

      expect(result).toEqual(mockVerification);
      expect(mockPrismaService.dIDVerification.findFirst).toHaveBeenCalledWith({
        where: { walletAddress: '0x1234567890abcdef' }
      });
    });

    it('should return null if no DID found for wallet address', async () => {
      mockPrismaService.dIDVerification.findFirst.mockResolvedValue(null);

      const result = await service.findByWalletAddress('0xunknown');

      expect(result).toBeNull();
    });
  });
});
