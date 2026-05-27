const { PrismaClient } = require('/home/dev/Projects/my/Trading/PROJECTS/Transparent-Aid-Tracker/apps/backend/transparent-aid-be/generated/prisma/index.js');

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed...');

  // Create test recipients
  const recipients = await Promise.all([
    prisma.recipient.create({
      data: {
        name: 'Школа №1, Киев',
        did: 'did:ethr:0x1234567890abcdef1234567890abcdef12345678',
        verified: true,
        region: 'Киев',
        avatar: 'https://example.com/avatar1.jpg',
        description: 'Школа для детей с особенностями развития',
        totalReceived: 15000,
        donationCount: 45,
      },
    }),
    prisma.recipient.create({
      data: {
        name: 'Больница "Охматдит"',
        did: 'did:ethr:0xabcdef1234567890abcdef1234567890abcdef12',
        verified: true,
        region: 'Киев',
        avatar: 'https://example.com/avatar2.jpg',
        description: 'Детская специализированная больница',
        totalReceived: 25000,
        donationCount: 120,
      },
    }),
    prisma.recipient.create({
      data: {
        name: 'Детский дом "Надежда"',
        did: 'did:ethr:0x9876543210fedcba9876543210fedcba98765432',
        verified: true,
        region: 'Харьков',
        avatar: 'https://example.com/avatar3.jpg',
        description: 'Дом для детей-сирот',
        totalReceived: 8500,
        donationCount: 32,
      },
    }),
    prisma.recipient.create({
      data: {
        name: 'Школа №42, Львов',
        did: 'did:ethr:0xfedcba0987654321fedcba0987654321fedcba09',
        verified: true,
        region: 'Львов',
        avatar: 'https://example.com/avatar4.jpg',
        description: 'Средняя школа с углубленным изучением языков',
        totalReceived: 12000,
        donationCount: 28,
      },
    }),
    prisma.recipient.create({
      data: {
        name: 'Благотворительный фонд "Помощь"',
        did: 'did:ethr:0x1111222233334444555566667777888899990000',
        verified: false,
        region: 'Одесса',
        avatar: 'https://example.com/avatar5.jpg',
        description: 'Фонд помощи малоимущим семьям',
        totalReceived: 5000,
        donationCount: 15,
      },
    }),
  ]);

  console.log(`Created ${recipients.length} recipients`);

  // Create test campaign for first recipient
  const campaign1 = await prisma.campaign.create({
    data: {
      organizerId: 'test-organizer-id',
      recipientId: recipients[0].id,
      title: 'Помощь школе №1',
      description: 'Сбор средств на ремонт школы',
      category: 'Education',
      goalAmount: 20000,
      currentAmount: 15000,
      status: 'ACTIVE',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-12-31'),
    },
  });

  console.log(`Created campaign: ${campaign1.title}`);

  // Create test donation for first recipient
  const donation1 = await prisma.donation.create({
    data: {
      amount: 100,
      currency: 'USDT',
      status: 'COMPLETED',
      donorId: 'test-donor-id',
      campaignId: campaign1.id,
      recipientId: recipients[0].id,
      transactionHash: '0x1234567890abcdef',
    },
  });

  console.log(`Created donation: ${donation1.amount} ${donation1.currency}`);

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
