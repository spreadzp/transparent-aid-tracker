import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '../generated/prisma/client';

describe('RecipientController (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaClient;
  let testRecipientId: string;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    prisma = new PrismaClient();
    await prisma.$connect();

    // Create test recipient
    const recipient = await prisma.recipient.create({
      data: {
        name: 'Test Recipient',
        did: 'did:test:123',
        verified: false,
        region: 'US',
        avatar: null,
        description: 'Test description',
        totalReceived: 0,
        donationCount: 0,
      },
    });
    testRecipientId = recipient.id;
  });

  afterEach(async () => {
    // Clean up test data
    await prisma.recipient.deleteMany();
    await prisma.dIDVerification.deleteMany();
    await prisma.$disconnect();
    await app.close();
  });

  describe('GET /api/recipients', () => {
    it('should return recipients with default pagination', () => {
      return request(app.getHttpServer())
        .get('/api/recipients')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
          expect(res.body.meta).toHaveProperty('total');
          expect(res.body.meta).toHaveProperty('skip', 0);
          expect(res.body.meta).toHaveProperty('take', 20);
        });
    });

    it('should apply pagination parameters', () => {
      return request(app.getHttpServer())
        .get('/api/recipients?skip=5&take=10')
        .expect(200)
        .expect((res) => {
          expect(res.body.meta.skip).toBe(5);
          expect(res.body.meta.take).toBe(10);
        });
    });

    it('should filter by verified status', () => {
      return request(app.getHttpServer())
        .get('/api/recipients?verified=true')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
        });
    });

    it('should filter by region', () => {
      return request(app.getHttpServer())
        .get('/api/recipients?region=US')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
        });
    });

    it('should search by name or description', () => {
      return request(app.getHttpServer())
        .get('/api/recipients?search=test')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
        });
    });

    it('should apply multiple filters together', () => {
      return request(app.getHttpServer())
        .get('/api/recipients?verified=true&region=US&search=test')
        .expect(200);
    });

    it('should return empty array when no recipients match filters', () => {
      return request(app.getHttpServer())
        .get('/api/recipients?verified=true&region=NonExistent')
        .expect(200)
        .expect((res) => {
          expect(res.body.data).toEqual([]);
          expect(res.body.meta.total).toBe(0);
        });
    });

    it('should validate skip parameter (must be >= 0)', () => {
      return request(app.getHttpServer())
        .get('/api/recipients?skip=-1&take=10')
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty('message', 'Skip must be >= 0');
        });
    });

    it('should validate take parameter (must be between 1 and 100)', () => {
      return request(app.getHttpServer())
        .get('/api/recipients?skip=0&take=0')
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty(
            'message',
            'Take must be between 1 and 100',
          );
        });
    });

    it('should validate take parameter (max 100)', () => {
      return request(app.getHttpServer())
        .get('/api/recipients?skip=0&take=101')
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty(
            'message',
            'Take must be between 1 and 100',
          );
        });
    });
  });

  describe('GET /api/recipients/:id', () => {
    it('should return recipient by id', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
        });
    });

    it('should return 404 for non-existent recipient', () => {
      return request(app.getHttpServer())
        .get('/api/recipients/non-existent-id')
        .expect(404);
    });

    it('should return complete recipient data', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data).toHaveProperty('name');
          expect(res.body.data).toHaveProperty('did');
          expect(res.body.data).toHaveProperty('verified');
          expect(res.body.data).toHaveProperty('region');
          expect(res.body.data).toHaveProperty('avatar');
          expect(res.body.data).toHaveProperty('description');
          expect(res.body.data).toHaveProperty('totalReceived');
          expect(res.body.data).toHaveProperty('donationCount');
          expect(res.body.data).toHaveProperty('createdAt');
          expect(res.body.data).toHaveProperty('updatedAt');
        });
    });
  });

  describe('GET /api/recipients/did/:did', () => {
    it('should return recipient by DID', () => {
      return request(app.getHttpServer())
        .get('/api/recipients/did/did:test:123')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('did', 'did:test:123');
        });
    });

    it('should return 404 for non-existent DID', () => {
      return request(app.getHttpServer())
        .get('/api/recipients/did/did:nonexistent')
        .expect(404);
    });
  });

  describe('GET /api/recipients/:id/campaigns', () => {
    it('should return campaigns for a recipient', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}/campaigns`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
          expect(res.body.meta).toHaveProperty('total');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should apply pagination to campaigns', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}/campaigns?skip=0&take=10`)
        .expect(200)
        .expect((res) => {
          expect(res.body.meta.skip).toBe(0);
          expect(res.body.meta.take).toBe(10);
        });
    });

    it('should return 404 for non-existent recipient', () => {
      return request(app.getHttpServer())
        .get('/api/recipients/non-existent-id/campaigns')
        .expect(404);
    });

    it('should validate skip parameter for campaigns', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}/campaigns?skip=-1`)
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty('message', 'Skip must be >= 0');
        });
    });

    it('should validate take parameter for campaigns', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}/campaigns?take=0`)
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty(
            'message',
            'Take must be between 1 and 100',
          );
        });
    });

    it('should return empty array when recipient has no campaigns', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}/campaigns`)
        .expect(200)
        .expect((res) => {
          expect(res.body.data).toEqual([]);
          expect(res.body.meta.total).toBe(0);
        });
    });
  });

  describe('GET /api/recipients/:id/donations', () => {
    it('should return donations for a recipient', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}/donations`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
          expect(res.body.meta).toHaveProperty('total');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should apply pagination to donations', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}/donations?skip=0&take=10`)
        .expect(200)
        .expect((res) => {
          expect(res.body.meta.skip).toBe(0);
          expect(res.body.meta.take).toBe(10);
        });
    });

    it('should return 404 for non-existent recipient', () => {
      return request(app.getHttpServer())
        .get('/api/recipients/non-existent-id/donations')
        .expect(404);
    });

    it('should validate skip parameter for donations', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}/donations?skip=-1`)
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty('message', 'Skip must be >= 0');
        });
    });

    it('should validate take parameter for donations', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}/donations?take=0`)
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty(
            'message',
            'Take must be between 1 and 100',
          );
        });
    });

    it('should return empty array when recipient has no donations', () => {
      return request(app.getHttpServer())
        .get(`/api/recipients/${testRecipientId}/donations`)
        .expect(200)
        .expect((res) => {
          expect(res.body.data).toEqual([]);
          expect(res.body.meta.total).toBe(0);
        });
    });
  });

  describe('POST /api/recipients/:did/verify', () => {
    it('should verify DID and save to database', () => {
      return request(app.getHttpServer())
        .post('/api/recipients/did:example:123456789abcdefghi/verify')
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 201);
          expect(res.body).toHaveProperty('message', 'DID verified and saved');
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('did', 'did:example:123456789abcdefghi');
          expect(res.body.data).toHaveProperty('isVerified', true);
          expect(res.body.data).toHaveProperty('verificationDate');
          expect(res.body.data).toHaveProperty('verificationMethod', 'mock-did-registry');
        });
    });

    it('should verify did:ethr: format and extract wallet address', () => {
      return request(app.getHttpServer())
        .post('/api/recipients/did:ethr:0x1234567890abcdef1234567890abcdef12345678/verify')
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 201);
          expect(res.body.data).toHaveProperty('did', 'did:ethr:0x1234567890abcdef1234567890abcdef12345678');
          expect(res.body.data).toHaveProperty('isVerified', true);
          expect(res.body.data).toHaveProperty('verificationMethod', 'gitid-smart-contract');
          expect(res.body.data).toHaveProperty('issuer', 'GitID Smart Contract (Emulated)');
          expect(res.body.data.metadata).toHaveProperty('owner', '0x1234567890abcdef1234567890abcdef12345678');
        });
    });

    it('should return unverified result for unknown DID', () => {
      return request(app.getHttpServer())
        .post('/api/recipients/did:example:unknown/verify')
        .expect(201)
        .expect((res) => {
          expect(res.body.data.isVerified).toBe(false);
          expect(res.body.data.metadata?.error).toBe('DID not found in registry');
        });
    });

    it('should return cached result on second call', async () => {
      // First call
      await request(app.getHttpServer())
        .post('/api/recipients/did:example:cached-test/verify')
        .expect(201);

      // Second call should return cached result
      return request(app.getHttpServer())
        .post('/api/recipients/did:example:cached-test/verify')
        .expect(201)
        .expect((res) => {
          expect(res.body.data).toHaveProperty('did', 'did:example:cached-test');
        });
    });
  });

  describe('GET /api/recipients/wallet/:walletAddress/did', () => {
    it('should return DID by wallet address', async () => {
      // First create a DID verification with wallet address
      await prisma.dIDVerification.create({
        data: {
          did: 'did:example:wallet-test',
          walletAddress: '0x1234567890abcdef',
          isVerified: true,
          verificationDate: new Date(),
          verificationMethod: 'mock-did-registry',
          publicKey: '0x123',
          metadata: {},
        },
      });

      return request(app.getHttpServer())
        .get('/api/recipients/wallet/0x1234567890abcdef/did')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('did', 'did:example:wallet-test');
          expect(res.body.data).toHaveProperty('walletAddress', '0x1234567890abcdef');
        });
    });

    it('should return 404 for wallet address without DID', () => {
      return request(app.getHttpServer())
        .get('/api/recipients/wallet/0xnonexistent/did')
        .expect(404)
        .expect((res) => {
          expect(res.body).toHaveProperty('message', 'DID not found for wallet');
        });
    });
  });
});
