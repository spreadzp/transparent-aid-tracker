import { PrismaClient } from '../generated/prisma/client';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function checkCampaigns() {
  try {
    const campaigns = await prisma.campaign.findMany({
      select: {
        id: true,
        title: true,
        status: true,
        organizerId: true,
        organizer: {
          select: {
            id: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    console.log('Recent campaigns:');
    campaigns.forEach((c: any) => {
      console.log(`ID: ${c.id}, Title: ${c.title}, Status: ${c.status}, Organizer: ${c.organizer.email} (role: ${c.organizer.role})`);
    });
  } catch (error) {
    console.error('Error checking campaigns:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

checkCampaigns();
