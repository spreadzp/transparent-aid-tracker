import { PrismaClient } from '../generated/prisma/client';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function assignModeratorRole() {
  try {
    const userEmail = 'testuser@example.com';

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: userEmail },
    });

    if (!user) {
      console.error(`User with email ${userEmail} not found`);
      process.exit(1);
    }

    console.log(`Found user: ${user.email} (current role: ${user.role})`);

    // Update role to MODERATOR
    const updatedUser = await prisma.user.update({
      where: { email: userEmail },
      data: { role: 'MODERATOR' },
    });

    console.log(`✅ User role updated to MODERATOR`);
    console.log(`User ID: ${updatedUser.id}`);
    console.log(`Email: ${updatedUser.email}`);
    console.log(`Role: ${updatedUser.role}`);
  } catch (error) {
    console.error('Error updating user role:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

assignModeratorRole();
