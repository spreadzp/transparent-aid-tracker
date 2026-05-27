import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('Web3 Signature Verification (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  }, 30000);

  afterAll(async () => {
    await app.close();
  }, 10000);

  describe('POST /api/auth/verify-signature', () => {
    it('should verify signature and return wallet address', () => {
      return request(app.getHttpServer())
        .post('/api/auth/verify-signature')
        .send({
          message: 'Test message for signature verification',
          signature: '0x1234567890abcdef', // Mock signature
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('message', 'Signature verified successfully');
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('walletAddress');
          expect(res.body.data).toHaveProperty('message');
        });
    });

    it('should return 400 for invalid signature', () => {
      return request(app.getHttpServer())
        .post('/api/auth/verify-signature')
        .send({
          message: 'Test message',
          signature: 'invalid-signature',
        })
        .expect(400);
    });

    it('should return 400 for empty message', () => {
      return request(app.getHttpServer())
        .post('/api/auth/verify-signature')
        .send({
          message: '',
          signature: '0x1234567890abcdef',
        })
        .expect(400);
    });

    it('should return 400 for empty signature', () => {
      return request(app.getHttpServer())
        .post('/api/auth/verify-signature')
        .send({
          message: 'Test message',
          signature: '',
        })
        .expect(400);
    });
  });

  describe('POST /api/auth/verify-signature-did', () => {
    it('should verify signature and return DID data', () => {
      return request(app.getHttpServer())
        .post('/api/auth/verify-signature-did')
        .send({
          message: 'Test message for DID verification',
          signature: '0x1234567890abcdef', // Mock signature
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('message', 'Signature verified and DID retrieved');
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('walletAddress');
          expect(res.body.data).toHaveProperty('did');
          expect(res.body.data).toHaveProperty('isVerified');
        });
    });
  });
});
