import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { Web3Module } from '../src/web3/web3.module';
import { Web3Service } from '../src/web3/web3.service';
import { AuthController } from '../src/auth/auth.controller';
import { DidModule } from '../src/did/did.module';

describe('Web3 Signature Verification (simple e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [Web3Module, DidModule],
      controllers: [AuthController],
      providers: [Web3Service],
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
  });
});
