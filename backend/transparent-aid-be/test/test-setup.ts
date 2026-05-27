import { PrismaClient } from '../generated/prisma/client';

const prisma = new PrismaClient();

beforeAll(async () => {
  // Connect to test database
  await prisma.$connect();
  console.log('✅ Connected to test database');

  // Clean database before tests
  await prisma.notification.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.donation.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.recipient.deleteMany();
  await prisma.user.deleteMany();
  console.log('✅ Database cleaned');
});

afterAll(async () => {
  // Clean database after tests
  await prisma.notification.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.donation.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.recipient.deleteMany();
  await prisma.user.deleteMany();
  console.log('✅ Database cleaned after tests');

  // Disconnect from test database
  await prisma.$disconnect();
  console.log('✅ Disconnected from test database');
});

// Export prisma for use in tests if needed
export { prisma };
