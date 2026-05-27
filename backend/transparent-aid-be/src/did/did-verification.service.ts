import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface DIDVerificationResult {
  did: string;
  isVerified: boolean;
  verificationDate: Date;
  verificationMethod: string;
  issuer?: string;
  metadata?: Record<string, any>;
}

export interface DIDDocument {
  did: string;
  publicKey: string;
  authentication: string[];
  serviceEndpoints: Record<string, string>;
  created: Date;
  updated: Date;
  owner?: string; // ERC-1056: owner address
  attributes?: Record<string, any>; // ERC-1056: DID attributes
}

@Injectable()
export class DidVerificationService {
  private readonly mockDIDs: Map<string, DIDDocument> = new Map();

  constructor(private prisma: PrismaService) {
    this.initializeMockDIDs();
  }

  private initializeMockDIDs() {
    // ERC-1056 compliant DIDs (did:ethr: format)
    this.mockDIDs.set('did:ethr:0x1234567890abcdef1234567890abcdef12345678', {
      did: 'did:ethr:0x1234567890abcdef1234567890abcdef12345678',
      publicKey: '0x1234567890abcdef1234567890abcdef12345678',
      authentication: ['key-1'],
      serviceEndpoints: {
        'did-communication': 'https://example.com/did-comm',
      },
      created: new Date('2024-01-01'),
      updated: new Date('2024-01-01'),
      owner: '0x1234567890abcdef1234567890abcdef12345678',
      attributes: {
        name: 'Test User 1',
        email: 'user1@example.com',
        role: 'donor',
      },
    });

    this.mockDIDs.set('did:ethr:0x9876543210fedcba9876543210fedcba98765432', {
      did: 'did:ethr:0x9876543210fedcba9876543210fedcba98765432',
      publicKey: '0x9876543210fedcba9876543210fedcba98765432',
      authentication: ['key-2'],
      serviceEndpoints: {
        'did-communication': 'https://example.org/did-comm',
      },
      created: new Date('2024-02-01'),
      updated: new Date('2024-02-01'),
      owner: '0x9876543210fedcba9876543210fedcba98765432',
      attributes: {
        name: 'Test User 2',
        email: 'user2@example.org',
        role: 'recipient',
      },
    });

    // Legacy did:example format for backward compatibility
    this.mockDIDs.set('did:example:123456789abcdefghi', {
      did: 'did:example:123456789abcdefghi',
      publicKey: '0x1234567890abcdef',
      authentication: ['key-1'],
      serviceEndpoints: {
        'did-communication': 'https://example.com/did-comm',
      },
      created: new Date('2024-01-01'),
      updated: new Date('2024-01-01'),
    });
  }

  async verifyDID(did: string): Promise<DIDVerificationResult> {
    // 1. Check database first
    const stored = await this.prisma.dIDVerification.findUnique({
      where: { did }
    });

    if (stored) {
      return {
        did: stored.did,
        isVerified: stored.isVerified,
        verificationDate: stored.verificationDate || new Date(),
        verificationMethod: stored.verificationMethod || 'mock-did-registry',
        issuer: 'GitID Smart Contract (Emulated)',
        metadata: stored.metadata as Record<string, any> || {},
      };
    }

    // 2. Verify using mock (emulates GitID smart contract)
    const result = await this.mockVerifyDID(did);

    // 3. Extract wallet address from did:ethr: format
    const walletAddress = this.extractWalletAddressFromDID(did);

    // 4. Save to database with wallet address
    await this.prisma.dIDVerification.create({
      data: {
        did,
        walletAddress,
        isVerified: result.isVerified,
        verificationDate: result.verificationDate,
        verificationMethod: result.verificationMethod,
        publicKey: result.metadata?.publicKey,
        serviceEndpoints: result.metadata?.serviceEndpoints,
        metadata: result.metadata,
      }
    });

    return result;
  }

  private async mockVerifyDID(did: string): Promise<DIDVerificationResult> {
    const didDocument = this.mockDIDs.get(did);

    if (!didDocument) {
      return {
        did,
        isVerified: false,
        verificationDate: new Date(),
        verificationMethod: 'mock-did-registry',
        metadata: {
          error: 'DID not found in registry',
        },
      };
    }

    // Emulate GitID smart contract verification
    const verificationMethod = this.isEthrDID(did) ? 'gitid-smart-contract' : 'mock-did-registry';

    return {
      did,
      isVerified: true,
      verificationDate: new Date(),
      verificationMethod,
      issuer: 'GitID Smart Contract (Emulated)',
      metadata: {
        publicKey: didDocument.publicKey,
        serviceEndpoints: didDocument.serviceEndpoints,
        owner: didDocument.owner,
        attributes: didDocument.attributes,
      },
    };
  }

  private isEthrDID(did: string): boolean {
    return did.startsWith('did:ethr:');
  }

  private extractWalletAddressFromDID(did: string): string | null {
    if (this.isEthrDID(did)) {
      // did:ethr:0x1234... -> 0x1234...
      return did.split(':')[2] || null;
    }
    return null;
  }

  async resolveDID(did: string): Promise<DIDDocument | null> {
    return this.mockDIDs.get(did) || null;
  }

  async registerDID(didDocument: DIDDocument): Promise<DIDDocument> {
    this.mockDIDs.set(didDocument.did, didDocument);
    return didDocument;
  }

  async revokeDID(did: string): Promise<boolean> {
    return this.mockDIDs.delete(did);
  }

  async findByWalletAddress(walletAddress: string): Promise<any> {
    return this.prisma.dIDVerification.findFirst({
      where: { walletAddress }
    });
  }
}
