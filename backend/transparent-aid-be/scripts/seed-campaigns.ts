import 'dotenv/config';
import { PrismaClient, CampaignStatus, UserRole } from '../generated/prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting campaign seed...');

  // Get or create a test user as organizer
  let user = await prisma.user.findFirst({
    where: { role: UserRole.ADMIN },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        did: 'did:ethr:0x0000000000000000000000000000000000000000',
        email: 'admin@example.com',
        name: 'Admin User',
        role: UserRole.ADMIN,
      },
    });
  }

  // Get first recipient to associate with campaigns
  const recipient = await prisma.recipient.findFirst();
  if (!recipient) {
    console.error('No recipients found. Please seed recipients first.');
    process.exit(1);
  }

  // Create test campaigns
  const campaigns = await Promise.all([
    prisma.campaign.create({
      data: {
        title: 'Допомога школам України',
        description: 'Збір коштів на ремонт та обладнання шкіл, постраждалих від війни',
        goalAmount: 100000,
        currentAmount: 35000,
        category: 'Education',
        status: CampaignStatus.ACTIVE,
        organizerId: user.id,
        recipientId: recipient.id,
        startDate: new Date('2026-05-01'),
        endDate: new Date('2026-12-31'),
      },
    }),
    prisma.campaign.create({
      data: {
        title: 'Медична допомога дітям',
        description: 'Підтримка дитячих лікарень та закупівля медичного обладнання',
        goalAmount: 150000,
        currentAmount: 75000,
        category: 'Health',
        status: CampaignStatus.ACTIVE,
        organizerId: user.id,
        recipientId: recipient.id,
        startDate: new Date('2026-05-01'),
        endDate: new Date('2026-12-31'),
      },
    }),
    prisma.campaign.create({
      data: {
        title: 'Збір на теплий одяг',
        description: 'Закупівля теплого одягу для переселенців та нужденних сімей',
        goalAmount: 50000,
        currentAmount: 12000,
        category: 'Emergency',
        status: CampaignStatus.ACTIVE,
        organizerId: user.id,
        recipientId: recipient.id,
        startDate: new Date('2026-05-01'),
        endDate: new Date('2026-11-30'),
      },
    }),
  ]);

  console.log(`Created ${campaigns.length} campaigns`);
  console.log('Campaign seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Campaign seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
