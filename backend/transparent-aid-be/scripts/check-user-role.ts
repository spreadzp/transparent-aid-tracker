import { PrismaClient } from '../generated/prisma/client';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function checkUserRole() {
  try {
    const userEmail = 'testuser@example.com';
    
    const user = await prisma.user.findUnique({
      where: { email: userEmail },
      select: { id: true, email: true, role: true, name: true },
    });

    if (!user) {
      console.error(`User with email ${userEmail} not found`);
      process.exit(1);
    }

    console.log('User found:');
    console.log(`  ID: ${user.id}`);
    console.log(`  Email: ${user.email}`);
    console.log(`  Name: ${user.name}`);
    console.log(`  Role: ${user.role}`);
  } catch (error) {
    console.error('Error checking user role:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserRole();
