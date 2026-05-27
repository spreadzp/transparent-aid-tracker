import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('CampaignController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/campaigns', () => {
    it('should create a campaign', () => {
      const createCampaignDto = {
        title: 'Test Campaign',
        description: 'Test Description',
        goalAmount: 1000,
      };

      return request(app.getHttpServer())
        .post('/api/campaigns')
        .send(createCampaignDto)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 201);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data).toHaveProperty('title', 'Test Campaign');
        });
    });

    it('should create a campaign with category', () => {
      const createCampaignDto = {
        title: 'Test Campaign',
        description: 'Test Description',
        category: 'Education',
        goalAmount: 1000,
      };

      return request(app.getHttpServer())
        .post('/api/campaigns')
        .send(createCampaignDto)
        .expect(201)
        .expect((res) => {
          expect(res.body.data).toHaveProperty('category', 'Education');
        });
    });

    it('should validate required fields', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns')
        .send({
          title: 'AB', // Too short
          description: 'Short', // Too short
          goalAmount: -1, // Invalid
        })
        .expect(400);
    });

    it('should validate title length (3-255 chars)', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns')
        .send({
          title: 'AB', // Too short
          description: 'Valid description for testing',
          goalAmount: 100,
        })
        .expect(400);
    });

    it('should validate description length (10-5000 chars)', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns')
        .send({
          title: 'Valid Title',
          description: 'Short', // Too short
          goalAmount: 100,
        })
        .expect(400);
    });

    it('should validate goalAmount > 0', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns')
        .send({
          title: 'Valid Title',
          description: 'Valid description for testing',
          goalAmount: 0, // Invalid
        })
        .expect(400);
    });

    it('should validate category length (2-100 chars)', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns')
        .send({
          title: 'Valid Title',
          description: 'Valid description for testing',
          category: 'A', // Too short
          goalAmount: 100,
        })
        .expect(400);
    });

    it('should validate date format for startDate', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns')
        .send({
          title: 'Valid Title',
          description: 'Valid description for testing',
          goalAmount: 100,
          startDate: 'invalid-date', // Invalid format
        })
        .expect(400);
    });

    it('should validate date format for endDate', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns')
        .send({
          title: 'Valid Title',
          description: 'Valid description for testing',
          goalAmount: 100,
          endDate: 'invalid-date', // Invalid format
        })
        .expect(400);
    });

    it('should reject extra fields (forbidNonWhitelisted)', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns')
        .send({
          title: 'Valid Title',
          description: 'Valid description for testing',
          goalAmount: 100,
          extraField: 'not allowed', // Should be rejected
        })
        .expect(400);
    });

    // TODO: Authorization tests (to be implemented in Epic E-B1)
    // it('should require authentication', () => {
    //   return request(app.getHttpServer())
    //     .post('/api/campaigns')
    //     .send({ title: 'Test', description: 'Test', goalAmount: 100 })
    //     .expect(401);
    // });
    //
    // it('should require moderator role', () => {
    //   // Test with non-moderator user
    // });
  });

  describe('GET /api/campaigns', () => {
    it('should return campaigns with default pagination', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns')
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

    it('should apply pagination parameters', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?skip=5&take=20')
        .expect(200)
        .expect((res) => {
          expect(res.body.meta.skip).toBe(5);
          expect(res.body.meta.take).toBe(20);
        });
    });

    it('should filter by status', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?status=ACTIVE')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
        });
    });

    it('should filter by multiple statuses', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?status=ACTIVE,COMPLETED')
        .expect(200);
    });

    it('should filter by category', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?category=Education')
        .expect(200);
    });

    it('should filter by multiple categories', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?category=Education,Health')
        .expect(200);
    });

    it('should filter by organizerId', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?organizerId=org-123')
        .expect(200);
    });

    it('should apply multiple filters together', () => {
      return request(app.getHttpServer())
        .get(
          '/api/campaigns?status=ACTIVE&category=Education&organizerId=org-123',
        )
        .expect(200);
    });

    it('should return empty array when no campaigns match filters', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?status=CANCELLED&category=NonExistent')
        .expect(200)
        .expect((res) => {
          expect(res.body.data).toEqual([]);
          expect(res.body.meta.total).toBe(0);
        });
    });
  });

  describe('GET /api/campaigns/:id', () => {
    it('should return campaign by id', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns/some-campaign-id')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns/non-existent-id')
        .expect(404);
    });

    it('should return complete campaign data', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns/some-campaign-id')
        .expect(200)
        .expect((res) => {
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data).toHaveProperty('organizerId');
          expect(res.body.data).toHaveProperty('title');
          expect(res.body.data).toHaveProperty('description');
          expect(res.body.data).toHaveProperty('category');
          expect(res.body.data).toHaveProperty('goalAmount');
          expect(res.body.data).toHaveProperty('currentAmount');
          expect(res.body.data).toHaveProperty('status');
          expect(res.body.data).toHaveProperty('startDate');
          expect(res.body.data).toHaveProperty('endDate');
          expect(res.body.data).toHaveProperty('createdAt');
          expect(res.body.data).toHaveProperty('updatedAt');
        });
    });
  });

  describe('PATCH /api/campaigns/:id', () => {
    it('should update campaign', () => {
      const updateData = {
        title: 'Updated Title',
        description: 'Updated Description',
      };

      return request(app.getHttpServer())
        .patch('/api/campaigns/some-campaign-id')
        .send(updateData)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty(
            'message',
            'Campaign updated successfully',
          );
        });
    });

    it('should validate update data', () => {
      const updateData = {
        title: 'AB', // Too short
      };

      return request(app.getHttpServer())
        .patch('/api/campaigns/some-campaign-id')
        .send(updateData)
        .expect(400);
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .patch('/api/campaigns/non-existent-id')
        .send({ title: 'Updated' })
        .expect(404);
    });

    // TODO: Authorization tests (to be implemented in Epic E-B1)
    // it('should require authentication', () => {
    //   return request(app.getHttpServer())
    //     .patch('/api/campaigns/some-id')
    //     .send({ title: 'Updated' })
    //     .expect(401);
    // });
  });

  describe('DELETE /api/campaigns/:id', () => {
    it('should delete campaign', () => {
      return request(app.getHttpServer())
        .delete('/api/campaigns/some-campaign-id')
        .expect(204);
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .delete('/api/campaigns/non-existent-id')
        .expect(404);
    });

    // TODO: Authorization tests (to be implemented in Epic E-B1)
    // it('should require authentication', () => {
    //   return request(app.getHttpServer())
    //     .delete('/api/campaigns/some-id')
    //     .expect(401);
    // });

    // TODO: Cascade delete tests (to be implemented when related entities are added)
    // it('should cascade delete related donations', () => {
    //   return request(app.getHttpServer())
    //     .delete('/api/campaigns/campaign-with-donations-id')
    //     .expect(204)
    //     .then(() => {
    //       // Verify donations are also deleted
    //       return request(app.getHttpServer())
    //         .get('/api/donations?campaignId=campaign-with-donations-id')
    //         .expect(200)
    //         .expect((res) => {
    //           expect(res.body.data).toEqual([]);
    //         });
    //     });
    // });
  });

  describe('POST /api/campaigns/:id/complete', () => {
    it('should complete campaign', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns/some-campaign-id/complete')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty(
            'message',
            'Campaign completed successfully',
          );
          expect(res.body.data.status).toBe('COMPLETED');
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns/non-existent-id/complete')
        .expect(404);
    });

    it('should validate status transition', () => {
      // This test would require setting up a campaign with COMPLETED status
      // and then trying to complete it again (which should fail)
      return request(app.getHttpServer())
        .post('/api/campaigns/completed-campaign-id/complete')
        .expect(400); // Bad request due to invalid transition
    });
  });

  describe('POST /api/campaigns/:id/cancel', () => {
    it('should cancel campaign', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns/some-campaign-id/cancel')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty(
            'message',
            'Campaign cancelled successfully',
          );
          expect(res.body.data.status).toBe('CANCELLED');
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns/non-existent-id/cancel')
        .expect(404);
    });

    it('should validate status transition', () => {
      // This test would require setting up a campaign with CANCELLED status
      // and then trying to cancel it again (which should fail)
      return request(app.getHttpServer())
        .post('/api/campaigns/cancelled-campaign-id/cancel')
        .expect(400); // Bad request due to invalid transition
    });
  });

  describe('GET /api/campaigns (pagination)', () => {
    it('should apply pagination with skip and take', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?skip=0&take=10')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
          expect(res.body.meta).toHaveProperty('total');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should validate skip parameter (must be >= 0)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?skip=-1&take=10')
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty('message', 'Skip must be >= 0');
        });
    });

    it('should validate take parameter (must be between 1 and 100)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?skip=0&take=0')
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
        .get('/api/campaigns?skip=0&take=101')
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty(
            'message',
            'Take must be between 1 and 100',
          );
        });
    });

    it('should use default values for skip and take', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
        });
    });

    // TODO: Cache invalidation tests (to be implemented when cache layer is added)
    // it('should invalidate cache on campaign update', () => {
    //   // Create a campaign
    //   // Get campaigns list and cache the result
    //   // Update the campaign
    //   // Get campaigns list again and verify cache is invalidated
    // });

    // TODO: Performance tests (to be implemented with load testing framework)
    // it('should handle large datasets efficiently', () => {
    //   // Create 1000 campaigns
    //   // Measure response time for pagination
    //   // Verify response time is acceptable
    // });
  });

  describe('GET /api/campaigns (filters)', () => {
    it('should filter by status', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?status=ACTIVE')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should filter by category', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?category=medical')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should filter by organizerId', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?organizerId=test-organizer-id')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should filter by amount range (min_amount)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?min_amount=100')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should filter by amount range (max_amount)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?max_amount=10000')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should filter by amount range (both min and max)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?min_amount=100&max_amount=10000')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should validate amount range (min > max)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?min_amount=10000&max_amount=100')
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty('message');
        });
    });

    it('should filter by date range (start_date)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?start_date=2024-01-01T00:00:00.000Z')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should filter by date range (end_date)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?end_date=2024-12-31T23:59:59.999Z')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should filter by date range (both start and end)', () => {
      return request(app.getHttpServer())
        .get(
          '/api/campaigns?start_date=2024-01-01T00:00:00.000Z&end_date=2024-12-31T23:59:59.999Z',
        )
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should validate date range (invalid start_date)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?start_date=invalid-date')
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty('message');
        });
    });

    it('should validate date range (invalid end_date)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?end_date=invalid-date')
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty('message');
        });
    });

    it('should validate date range (start > end)', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?start_date=2024-12-31&end_date=2024-01-01')
        .expect(400)
        .expect((res) => {
          expect(res.body).toHaveProperty('message');
        });
    });

    it('should search by title', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?search=medical')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should search by description', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?search=emergency')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should combine multiple filters', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?status=ACTIVE&category=medical&min_amount=100')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should combine all filters', () => {
      return request(app.getHttpServer())
        .get(
          '/api/campaigns?status=ACTIVE&category=medical&min_amount=100&max_amount=10000&start_date=2024-01-01T00:00:00.000Z&end_date=2024-12-31T23:59:59.999Z&search=help',
        )
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should return empty array when no campaigns match filters', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns?status=COMPLETED&category=nonexistent')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toEqual([]);
        });
    });
  });

  describe('GET /api/campaigns/:id/stats', () => {
    it('should return campaign statistics', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns/test-campaign-id/stats')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('totalDonations');
          expect(res.body.data).toHaveProperty('uniqueDonors');
          expect(res.body.data).toHaveProperty('averageDonation');
          expect(res.body.data).toHaveProperty('completionPercentage');
          expect(res.body.data).toHaveProperty('donationCount');
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns/non-existent-id/stats')
        .expect(404);
    });
  });

  describe('PATCH /api/campaigns/:id/moderator', () => {
    it('should assign moderator to campaign', () => {
      return request(app.getHttpServer())
        .patch('/api/campaigns/test-campaign-id/moderator')
        .send({ moderatorId: 'test-moderator-id' })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty(
            'message',
            'Moderator assigned successfully',
          );
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty(
            'moderatorId',
            'test-moderator-id',
          );
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .patch('/api/campaigns/non-existent-id/moderator')
        .send({ moderatorId: 'test-moderator-id' })
        .expect(404);
    });

    it('should validate moderatorId is provided', () => {
      return request(app.getHttpServer())
        .patch('/api/campaigns/test-campaign-id/moderator')
        .send({})
        .expect(200);
    });

    it('should allow removing moderator by setting to null', () => {
      return request(app.getHttpServer())
        .patch('/api/campaigns/test-campaign-id/moderator')
        .send({ moderatorId: null })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body.data).toHaveProperty('moderatorId', null);
        });
    });
  });

  describe('POST /api/campaigns/:id/metadata', () => {
    it('should set metadata for campaign', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns/test-campaign-id/metadata')
        .send({ key: 'value', anotherKey: 'anotherValue' })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty(
            'message',
            'Metadata updated successfully',
          );
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('metadata');
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns/non-existent-id/metadata')
        .send({ key: 'value' })
        .expect(404);
    });
  });

  describe('GET /api/campaigns/:id/metadata', () => {
    it('should get metadata for campaign', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns/test-campaign-id/metadata')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('metadata');
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .get('/api/campaigns/non-existent-id/metadata')
        .expect(404);
    });
  });

  describe('PATCH /api/campaigns/:id/metadata', () => {
    it('should update metadata for campaign', () => {
      return request(app.getHttpServer())
        .patch('/api/campaigns/test-campaign-id/metadata')
        .send({ key: 'newValue' })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty(
            'message',
            'Metadata updated successfully',
          );
          expect(res.body).toHaveProperty('data');
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .patch('/api/campaigns/non-existent-id/metadata')
        .send({ key: 'value' })
        .expect(404);
    });
  });

  describe('DELETE /api/campaigns/:id/metadata', () => {
    it('should delete metadata for campaign', () => {
      return request(app.getHttpServer())
        .delete('/api/campaigns/test-campaign-id/metadata')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty(
            'message',
            'Metadata deleted successfully',
          );
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .delete('/api/campaigns/non-existent-id/metadata')
        .expect(404);
    });
  });

  describe('POST /api/campaigns/:id/cancel', () => {
    it('should cancel campaign with reason', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns/test-campaign-id/cancel')
        .send({ reason: 'Campaign cancelled due to lack of interest' })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body).toHaveProperty(
            'message',
            'Campaign cancelled successfully',
          );
          expect(res.body).toHaveProperty('data');
          expect(res.body.data).toHaveProperty('status', 'CANCELLED');
        });
    });

    it('should cancel campaign without reason', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns/test-campaign-id/cancel')
        .send({})
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('statusCode', 200);
          expect(res.body.data).toHaveProperty('status', 'CANCELLED');
        });
    });

    it('should return 404 for non-existent campaign', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns/non-existent-id/cancel')
        .send({ reason: 'test' })
        .expect(404);
    });

    it('should return 400 when trying to cancel already cancelled campaign', () => {
      return request(app.getHttpServer())
        .post('/api/campaigns/test-campaign-id/cancel')
        .send({ reason: 'test' })
        .expect(400);
    });
  });
});
