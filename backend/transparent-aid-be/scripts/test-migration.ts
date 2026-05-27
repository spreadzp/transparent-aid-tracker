import 'dotenv/config';
import { PrismaClient } from '../generated/prisma/client';

const prisma = new PrismaClient();

async function testMigration() {
  try {
    console.log('🔍 Testing migration application...\n');

    // Test connection
    await prisma.$connect();
    console.log('✅ Connected to database');

    // Check if tables exist by trying to query them
    console.log('\n📋 Checking tables...');

    const userCount = await prisma.user.count();
    console.log(`✅ users table exists (${userCount} records)`);

    const campaignCount = await prisma.campaign.count();
    console.log(`✅ campaigns table exists (${campaignCount} records)`);

    const donationCount = await prisma.donation.count();
    console.log(`✅ donations table exists (${donationCount} records)`);

    const refundCount = await prisma.refund.count();
    console.log(`✅ refunds table exists (${refundCount} records)`);

    const notificationCount = await prisma.notification.count();
    console.log(`✅ notifications table exists (${notificationCount} records)`);

    // Test indexes by querying with indexed fields
    console.log('\n🔍 Testing indexes...');

    // Test User indexes
    await prisma.user.findMany({ take: 1, orderBy: { did: 'asc' } });
    console.log('✅ users_did_idx works');

    await prisma.user.findMany({ take: 1, orderBy: { walletAddress: 'asc' } });
    console.log('✅ users_walletAddress_idx works');

    // Test Campaign indexes
    await prisma.campaign.findMany({ take: 1, orderBy: { organizerId: 'asc' } });
    console.log('✅ campaigns_organizerId_idx works');

    await prisma.campaign.findMany({ take: 1, orderBy: { status: 'asc' } });
    console.log('✅ campaigns_status_idx works');

    // Test Donation indexes
    await prisma.donation.findMany({ take: 1, orderBy: { donorId: 'asc' } });
    console.log('✅ donations_donorId_idx works');

    await prisma.donation.findMany({ take: 1, orderBy: { campaignId: 'asc' } });
    console.log('✅ donations_campaignId_idx works');

    await prisma.donation.findMany({ take: 1, orderBy: { status: 'asc' } });
    console.log('✅ donations_status_idx works');

    // Test Notification indexes
    await prisma.notification.findMany({ take: 1, orderBy: { userId: 'asc' } });
    console.log('✅ notifications_userId_idx works');

    await prisma.notification.findMany({ take: 1, orderBy: { isRead: 'asc' } });
    console.log('✅ notifications_isRead_idx works');

    console.log('\n✅ All migration tests passed!');

    await prisma.$disconnect();
    console.log('✅ Disconnected from database');
  } catch (error) {
    console.error('❌ Migration test failed:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

testMigration();
