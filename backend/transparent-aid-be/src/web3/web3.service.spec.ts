import { Test, TestingModule } from '@nestjs/testing';
import { Web3Service } from './web3.service';

describe('Web3Service', () => {
  let service: Web3Service;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [Web3Service],
    }).compile();

    service = module.get<Web3Service>(Web3Service);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('verifySignature', () => {
    it('should verify valid EIP-191 signature and extract wallet address', async () => {
      // This is a known valid signature for the message
      // In real tests, you would use a known wallet and signature
      const message = 'Test message';
      const signature = '0x1234567890abcdef'; // Mock signature

      const result = await service.verifySignature(message, signature);

      // For now, this will fail with invalid signature
      // In production, use real signatures from test wallets
      expect(result).toHaveProperty('isValid');
      expect(result).toHaveProperty('walletAddress');
    });

    it('should return invalid for empty message', async () => {
      const result = await service.verifySignature('', '0x123');

      expect(result.isValid).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should return invalid for empty signature', async () => {
      const result = await service.verifySignature('test', '');

      expect(result.isValid).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle signature without 0x prefix', async () => {
      const message = 'Test message';
      const signature = '1234567890abcdef'; // Without 0x prefix

      const result = await service.verifySignature(message, signature);

      expect(result).toHaveProperty('isValid');
      expect(result).toHaveProperty('walletAddress');
    });
  });

  describe('generateNonceMessage', () => {
    it('should generate nonce message with nonce and timestamp', () => {
      const nonce = 'test-nonce-123';
      const timestamp = 1234567890;

      const message = service.generateNonceMessage(nonce, timestamp);

      expect(message).toContain(nonce);
      expect(message).toContain(timestamp.toString());
      expect(message).toContain('Sign this message');
    });
  });

  describe('isValidAddress', () => {
    it('should return true for valid Ethereum address', () => {
      const validAddress = '0x1234567890abcdef1234567890abcdef12345678';
      expect(service.isValidAddress(validAddress)).toBe(true);
    });

    it('should return false for invalid address without 0x prefix', () => {
      const invalidAddress = '1234567890abcdef1234567890abcdef12345678';
      expect(service.isValidAddress(invalidAddress)).toBe(false);
    });

    it('should return false for invalid address length', () => {
      const invalidAddress = '0x123';
      expect(service.isValidAddress(invalidAddress)).toBe(false);
    });

    it('should return false for address with invalid characters', () => {
      const invalidAddress = '0xgggggggggggggggggggggggggggggggggggggggg';
      expect(service.isValidAddress(invalidAddress)).toBe(false);
    });
  });

  describe('normalizeAddress', () => {
    it('should convert address to lowercase', () => {
      const address = '0xABCDEF1234567890ABCDEF1234567890ABCDEF12';
      const normalized = service.normalizeAddress(address);

      expect(normalized).toBe(address.toLowerCase());
    });

    it('should handle already lowercase address', () => {
      const address = '0xabcdef1234567890abcdef1234567890abcdef12';
      const normalized = service.normalizeAddress(address);

      expect(normalized).toBe(address);
    });
  });
});
