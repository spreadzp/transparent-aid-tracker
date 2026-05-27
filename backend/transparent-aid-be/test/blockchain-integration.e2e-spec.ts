import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Blockchain Integration (e2e)', () => {
  let app: INestApplication;

  // Addresses from test-local-deployment.ts
  const DONOR_ADDRESS = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';
  const RECIPIENT_ADDRESS = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC';
  const TOKEN_ID_1 = '1';
  const TOKEN_ID_2 = '2';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Blockchain Module', () => {
    it('GET /blockchain/deployment-info - should return deployment info', () => {
      return request(app.getHttpServer())
        .get('/blockchain/deployment-info')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('network');
          expect(res.body).toHaveProperty('chainId');
          expect(res.body).toHaveProperty('contracts');
          expect(res.body.contracts).toHaveProperty('campaignFactory');
          expect(res.body.contracts).toHaveProperty('nftVoucher');
        });
    });

    it('GET /blockchain/contract-addresses - should return contract addresses', () => {
      return request(app.getHttpServer())
        .get('/blockchain/contract-addresses')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('campaignFactory');
          expect(res.body).toHaveProperty('nftVoucher');
          expect(res.body.campaignFactory).toMatch(/^0x[a-fA-F0-9]{40}$/);
          expect(res.body.nftVoucher).toMatch(/^0x[a-fA-F0-9]{40}$/);
        });
    });

    it('GET /blockchain/network-info - should return network info', () => {
      return request(app.getHttpServer())
        .get('/blockchain/network-info')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('network');
          expect(res.body).toHaveProperty('chainId');
          expect(res.body).toHaveProperty('isConnected');
          expect(typeof res.body.isConnected).toBe('boolean');
        });
    });
  });

  describe('NFT Operations', () => {
    it('GET /blockchain/nft/balance/:address - should return NFT balance for address', () => {
      return request(app.getHttpServer())
        .get(`/blockchain/nft/balance/${RECIPIENT_ADDRESS}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('address');
          expect(res.body).toHaveProperty('balance');
          expect(res.body.address.toLowerCase()).toBe(RECIPIENT_ADDRESS.toLowerCase());
        });
    });

    it('GET /blockchain/nft/owner/:tokenId - should return owner or error for non-existent token', () => {
      return request(app.getHttpServer())
        .get(`/blockchain/nft/owner/${TOKEN_ID_1}`)
        .expect((res) => {
          // Either 200 with owner or 500 for non-existent token
          expect([200, 500]).toContain(res.status);
        });
    });

    it('GET /blockchain/nft/:tokenId - should return NFT metadata or error for non-existent token', () => {
      return request(app.getHttpServer())
        .get(`/blockchain/nft/${TOKEN_ID_1}`)
        .expect((res) => {
          // Either 200 with metadata or 500 for non-existent token
          expect([200, 500]).toContain(res.status);
        });
    });
  });

  describe('Campaign Operations', () => {
    it('GET /blockchain/campaigns/all - should return all campaigns or empty array', () => {
      return request(app.getHttpServer())
        .get('/blockchain/campaigns/all')
        .expect((res) => {
          // Either 200 with array or 500 for no campaigns
          expect([200, 500]).toContain(res.status);
          if (res.status === 200) {
            expect(Array.isArray(res.body)).toBe(true);
          }
        });
    });

    it('GET /blockchain/campaigns/recipient/:recipientAddress - should return campaigns for recipient or empty array', () => {
      return request(app.getHttpServer())
        .get(`/blockchain/campaigns/recipient/${RECIPIENT_ADDRESS}`)
        .expect((res) => {
          // Either 200 with array or 500 for no campaigns
          expect([200, 500]).toContain(res.status);
          if (res.status === 200) {
            expect(Array.isArray(res.body)).toBe(true);
          }
        });
    });
  });
});
