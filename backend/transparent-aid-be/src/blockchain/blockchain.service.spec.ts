import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { BlockchainService } from './blockchain.service';
import { ethers } from 'ethers';

describe('BlockchainService', () => {
  let service: BlockchainService;
  let configService: ConfigService;

  const mockConfigService = {
    get: jest.fn((key: string, defaultValue?: string) => {
      const config = {
        BLOCKCHAIN_NETWORK: 'localhost',
        BLOCKCHAIN_RPC_URL: 'http://127.0.0.1:8545',
        BLOCKCHAIN_PRIVATE_KEY:
          '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
      };
      return config[key as keyof typeof config] || defaultValue;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlockchainService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<BlockchainService>(BlockchainService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('initialization', () => {
    it('should initialize on module init', async () => {
      const initializeSpy = jest
        .spyOn(service as any, 'initialize')
        .mockResolvedValue(undefined);
      await service.onModuleInit();
      expect(initializeSpy).toHaveBeenCalled();
    });
  });

  describe('getters', () => {
    it('should throw error if provider not initialized', () => {
      expect(() => service.getProvider()).toThrow('Provider not initialized');
    });

    it('should throw error if signer not initialized', () => {
      expect(() => service.getSigner()).toThrow('Signer not initialized');
    });

    it('should throw error if campaign factory not initialized', () => {
      expect(() => service.getCampaignFactory()).toThrow(
        'CampaignFactory contract not initialized',
      );
    });

    it('should throw error if NFT voucher not initialized', () => {
      expect(() => service.getNFTVoucher()).toThrow(
        'NFTVoucher contract not initialized',
      );
    });

    it('should throw error if deployment info not loaded', () => {
      expect(() => service.getDeploymentInfo()).toThrow(
        'Deployment info not loaded',
      );
    });
  });

  describe('utility methods', () => {
    it('should return false if not connected', () => {
      expect(service.isConnected()).toBe(false);
    });

    it('should return unknown network name if not initialized', () => {
      expect(service.getNetworkName()).toBe('unknown');
    });

    it('should return unknown chain ID if not initialized', () => {
      expect(service.getChainId()).toBe('unknown');
    });
  });

  describe('createCampaignOnBlockchain', () => {
    it('should validate campaign name is not empty', async () => {
      await expect(
        service.createCampaignOnBlockchain({
          name: '',
          description: 'Test campaign',
          targetAmount: '100',
          recipient: '0x1234567890123456789012345678901234567890',
          deadline: Date.now() + 86400,
          metadataHash: '0x1234',
        }),
      ).rejects.toThrow('Campaign name cannot be empty');
    });

    it('should validate campaign description is not empty', async () => {
      await expect(
        service.createCampaignOnBlockchain({
          name: 'Test Campaign',
          description: '',
          targetAmount: '100',
          recipient: '0x1234567890123456789012345678901234567890',
          deadline: Date.now() + 86400,
          metadataHash: '0x1234',
        }),
      ).rejects.toThrow('Campaign description cannot be empty');
    });

    it('should validate recipient address', async () => {
      await expect(
        service.createCampaignOnBlockchain({
          name: 'Test Campaign',
          description: 'Test campaign description',
          targetAmount: '100',
          recipient: 'invalid-address',
          deadline: Date.now() + 86400,
          metadataHash: '0x1234',
        }),
      ).rejects.toThrow('Invalid recipient address');
    });

    it('should validate metadata hash is not empty', async () => {
      await expect(
        service.createCampaignOnBlockchain({
          name: 'Test Campaign',
          description: 'Test campaign description',
          targetAmount: '100',
          recipient: '0x1234567890123456789012345678901234567890',
          deadline: Date.now() + 86400,
          metadataHash: '',
        }),
      ).rejects.toThrow('Metadata hash cannot be empty');
    });
  });

  describe('mintDonorNFT', () => {
    it('should validate recipient address', async () => {
      await expect(
        service.mintDonorNFT({
          to: 'invalid-address',
          donationAmount: '100',
        }),
      ).rejects.toThrow('Invalid recipient address');
    });

    it('should validate donation amount is greater than zero', async () => {
      await expect(
        service.mintDonorNFT({
          to: '0x1234567890123456789012345678901234567890',
          donationAmount: '0',
        }),
      ).rejects.toThrow('Donation amount must be greater than zero');
    });
  });

  describe('mintRecipientSBT', () => {
    it('should validate recipient address', async () => {
      await expect(
        service.mintRecipientSBT({
          to: 'invalid-address',
          donationAmount: '100',
        }),
      ).rejects.toThrow('Invalid recipient address');
    });

    it('should validate donation amount is greater than zero', async () => {
      await expect(
        service.mintRecipientSBT({
          to: '0x1234567890123456789012345678901234567890',
          donationAmount: '0',
        }),
      ).rejects.toThrow('Donation amount must be greater than zero');
    });
  });
});
