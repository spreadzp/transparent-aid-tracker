import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('Refund Flow (e2e)', () => {
  let app: INestApplication<App>;
  let authToken: string;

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

  describe('POST /api/refunds', () => {
    it('should create a refund request', () => {
      const createRefundDto = {
        donationId: 'test-donation-id',
        reason: 'Campaign cancelled',
      };

      return request(app.getHttpServer())
        .post('/api/refunds')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createRefundDto)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 201);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data).toHaveProperty('status', 'PENDING');
          expect(res.body.data).toHaveProperty('reason', 'Campaign cancelled');
        });
    });

    it('should fail without authentication', () => {
      const createRefundDto = {
        donationId: 'test-donation-id',
        reason: 'Campaign cancelled',
      };

      return request(app.getHttpServer())
        .post('/api/refunds')
        .send(createRefundDto)
        .expect(401);
    });

    it('should validate required fields', () => {
      return request(app.getHttpServer())
        .post('/api/refunds')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          donationId: 'test-donation-id',
          // Missing reason
        })
        .expect(400);
    });

    it('should return 404 for non-existent donation', () => {
      return request(app.getHttpServer())
        .post('/api/refunds')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          donationId: 'non-existent-donation-id',
          reason: 'Test reason',
        })
        .expect(404);
    });
  });

  describe('GET /api/refunds', () => {
    it('should return refunds with default pagination', () => {
      return request(app.getHttpServer())
        .get('/api/refunds')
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

    it('should filter by status', () => {
      return request(app.getHttpServer())
        .get('/api/refunds?status=PENDING')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
        });
    });

    it('should filter by donationId', () => {
      return request(app.getHttpServer())
        .get('/api/refunds?donationId=test-donation-id')
        .expect(200);
    });

    it('should apply pagination parameters', () => {
      return request(app.getHttpServer())
        .get('/api/refunds?skip=5&take=20')
        .expect(200)
        .expect((res) => {
          expect(res.body.meta.skip).toBe(5);
          expect(res.body.meta.take).toBe(20);
        });
    });
  });

  describe('GET /api/refunds/:id', () => {
    it('should return refund by id', () => {
      return request(app.getHttpServer())
        .get('/api/refunds/some-refund-id')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data).toHaveProperty('status');
          expect(res.body.data).toHaveProperty('reason');
        });
    });

    it('should return 404 for non-existent refund', () => {
      return request(app.getHttpServer())
        .get('/api/refunds/non-existent-id')
        .expect(404);
    });
  });

  describe('GET /api/refunds/donation/:donationId', () => {
    it('should return refunds for a donation', () => {
      return request(app.getHttpServer())
        .get('/api/refunds/donation/test-donation-id')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should return 404 for non-existent donation', () => {
      return request(app.getHttpServer())
        .get('/api/refunds/donation/non-existent-donation-id')
        .expect(404);
    });
  });

  describe('GET /api/refunds/user/:userId', () => {
    it('should return refunds for a user', () => {
      return request(app.getHttpServer())
        .get('/api/refunds/user/test-user-id')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should return 404 for non-existent user', () => {
      return request(app.getHttpServer())
        .get('/api/refunds/user/non-existent-user-id')
        .expect(404);
    });
  });

  describe('PATCH /api/refunds/:id/status', () => {
    it('should approve refund', () => {
      return request(app.getHttpServer())
        .patch('/api/refunds/some-refund-id/status')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: 'APPROVED' })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data.status).toBe('APPROVED');
        });
    });

    it('should reject refund', () => {
      return request(app.getHttpServer())
        .patch('/api/refunds/some-refund-id/status')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: 'REJECTED', rejectionReason: 'Invalid request' })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body.data.status).toBe('REJECTED');
        });
    });

    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .patch('/api/refunds/some-refund-id/status')
        .send({ status: 'APPROVED' })
        .expect(401);
    });

    it('should validate status transition', () => {
      return request(app.getHttpServer())
        .patch('/api/refunds/some-refund-id/status')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: 'INVALID_STATUS' })
        .expect(400);
    });
  });

  describe('DELETE /api/refunds/:id', () => {
    it('should delete refund request', () => {
      return request(app.getHttpServer())
        .delete('/api/refunds/some-refund-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);
    });

    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .delete('/api/refunds/some-refund-id')
        .expect(401);
    });

    it('should return 404 for non-existent refund', () => {
      return request(app.getHttpServer())
        .delete('/api/refunds/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });

  describe('POST /api/refunds/:id/process', () => {
    it('should process approved refund', () => {
      return request(app.getHttpServer())
        .post('/api/refunds/some-refund-id/process')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data.status).toBe('COMPLETED');
        });
    });

    it('should fail for non-approved refund', () => {
      return request(app.getHttpServer())
        .post('/api/refunds/pending-refund-id/process')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);
    });

    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/refunds/some-refund-id/process')
        .expect(401);
    });
  });

  describe('GET /api/refunds/campaign/:campaignId', () => {
    it('should return refunds for a campaign', () => {
      return request(app.getHttpServer())
        .get('/api/refunds/campaign/test-campaign-id')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .get('/api/refunds/campaign/non-existent-campaign-id')
        .expect(404);
    });
  });
});
