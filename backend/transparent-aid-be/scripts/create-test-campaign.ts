import { PrismaClient, CampaignStatus } from '../generated/prisma/client';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function createTestCampaign() {
  try {
    // Find test@example.com user
    const user = await prisma.user.findUnique({
      where: { email: 'test@example.com' },
    });

    if (!user) {
      console.error('User test@example.com not found');
      process.exit(1);
    }

    // Find a recipient
    const recipient = await prisma.recipient.findFirst();

    if (!recipient) {
      console.error('No recipient found');
      process.exit(1);
    }

    // Create a test campaign with DRAFT status
    const campaign = await prisma.campaign.create({
      data: {
        title: 'Test Campaign for MODERATOR Role Check',
        description: 'This campaign is created to test if a user with MODERATOR role can approve campaigns they do not own',
        category: 'HEALTH',
        goalAmount: 1000,
        currentAmount: 0,
        status: CampaignStatus.DRAFT,
        organizerId: user.id,
        recipientId: recipient.id,
        endDate: new Date('2026-12-31'),
      },
    });

    console.log(`✅ Test campaign created successfully`);
    console.log(`Campaign ID: ${campaign.id}`);
    console.log(`Title: ${campaign.title}`);
    console.log(`Status: ${campaign.status}`);
    console.log(`Organizer: ${user.email} (role: ${user.role})`);
  } catch (error) {
    console.error('Error creating test campaign:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createTestCampaign();
