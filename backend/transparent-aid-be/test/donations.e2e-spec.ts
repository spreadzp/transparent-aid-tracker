import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('Donation Flow (e2e)', () => {
  let app: INestApplication<App>;
  let authToken: string;
  let campaignId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Setup: Login to get auth token
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'test@example.com',
        password: 'Test123!@#',
      });

    if (loginResponse.status === 200) {
      authToken = loginResponse.body.accessToken;
    }
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/donations', () => {
    it('should create a donation', () => {
      const createDonationDto = {
        campaignId: 'test-campaign-id',
        amount: 100,
        donorAddress: '0x1234567890123456789012345678901234567890',
      };

      return request(app.getHttpServer())
        .post('/api/donations')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createDonationDto)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 201);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data).toHaveProperty('amount', 100);
          expect(res.body.data).toHaveProperty('status', 'PENDING');
        });
    });

    it('should fail without authentication', () => {
      const createDonationDto = {
        campaignId: 'test-campaign-id',
        amount: 100,
        donorAddress: '0x1234567890123456789012345678901234567890',
      };

      return request(app.getHttpServer())
        .post('/api/donations')
        .send(createDonationDto)
        .expect(401);
    });

    it('should validate required fields', () => {
      return request(app.getHttpServer())
        .post('/api/donations')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          campaignId: 'test-campaign-id',
          // Missing amount and donorAddress
        })
        .expect(400);
    });

    it('should validate amount > 0', () => {
      return request(app.getHttpServer())
        .post('/api/donations')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          campaignId: 'test-campaign-id',
          amount: 0,
          donorAddress: '0x1234567890123456789012345678901234567890',
        })
        .expect(400);
    });

    it('should validate donorAddress format', () => {
      return request(app.getHttpServer())
        .post('/api/donations')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          campaignId: 'test-campaign-id',
          amount: 100,
          donorAddress: 'invalid-address',
        })
        .expect(400);
    });
  });

  describe('GET /api/donations', () => {
    it('should return donations with default pagination', () => {
      return request(app.getHttpServer())
        .get('/api/donations')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
          expect(res.body.meta).toHaveProperty('total');
          expect(res.body.meta).toHaveProperty('skip', 0);
          expect(res.body.meta).toHaveProperty('take', 10);
        });
    });

    it('should filter by campaignId', () => {
      return request(app.getHttpServer())
        .get('/api/donations?campaignId=test-campaign-id')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
        });
    });

    it('should filter by donorAddress', () => {
      return request(app.getHttpServer())
        .get(
          '/api/donations?donorAddress=0x1234567890123456789012345678901234567890',
        )
        .expect(200);
    });

    it('should filter by status', () => {
      return request(app.getHttpServer())
        .get('/api/donations?status=CONFIRMED')
        .expect(200);
    });

    it('should apply pagination parameters', () => {
      return request(app.getHttpServer())
        .get('/api/donations?skip=5&take=20')
        .expect(200)
        .expect((res) => {
          expect(res.body.meta.skip).toBe(5);
          expect(res.body.meta.take).toBe(20);
        });
    });
  });

  describe('GET /api/donations/:id', () => {
    it('should return donation by id', () => {
      return request(app.getHttpServer())
        .get('/api/donations/some-donation-id')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data).toHaveProperty('amount');
          expect(res.body.data).toHaveProperty('status');
        });
    });

    it('should return 404 for non-existent donation', () => {
      return request(app.getHttpServer())
        .get('/api/donations/non-existent-id')
        .expect(404);
    });
  });

  describe('GET /api/donations/campaign/:campaignId', () => {
    it('should return donations for a campaign', () => {
      return request(app.getHttpServer())
        .get('/api/donations/campaign/test-campaign-id')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .get('/api/donations/campaign/non-existent-campaign-id')
        .expect(404);
    });
  });

  describe('GET /api/donations/user/:userId', () => {
    it('should return donations for a user', () => {
      return request(app.getHttpServer())
        .get('/api/donations/user/test-user-id')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should return 404 for non-existent user', () => {
      return request(app.getHttpServer())
        .get('/api/donations/user/non-existent-user-id')
        .expect(404);
    });
  });

  describe('PATCH /api/donations/:id/status', () => {
    it('should update donation status', () => {
      return request(app.getHttpServer())
        .patch('/api/donations/some-donation-id/status')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: 'CONFIRMED' })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data.status).toBe('CONFIRMED');
        });
    });

    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .patch('/api/donations/some-donation-id/status')
        .send({ status: 'CONFIRMED' })
        .expect(401);
    });

    it('should validate status transition', () => {
      return request(app.getHttpServer())
        .patch('/api/donations/some-donation-id/status')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: 'INVALID_STATUS' })
        .expect(400);
    });
  });

  describe('DELETE /api/donations/:id', () => {
    it('should delete donation', () => {
      return request(app.getHttpServer())
        .delete('/api/donations/some-donation-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);
    });

    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .delete('/api/donations/some-donation-id')
        .expect(401);
    });

    it('should return 404 for non-existent donation', () => {
      return request(app.getHttpServer())
        .delete('/api/donations/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });

  describe('GET /api/donations/campaign/:campaignId/total', () => {
    it('should return total donations for campaign', () => {
      return request(app.getHttpServer())
        .get('/api/donations/campaign/test-campaign-id/total')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('totalAmount');
          expect(res.body.data).toHaveProperty('donationCount');
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .get('/api/donations/campaign/non-existent-campaign-id/total')
        .expect(404);
    });
  });
});
