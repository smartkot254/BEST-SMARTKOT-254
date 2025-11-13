const bcrypt = require('bcryptjs');
const { db } = require('./db/index');
const { users } = require('./db/schema');
const { eq } = require('drizzle-orm');

const seedUsers = async () => {
  console.log('[Seed] Starting user seeding...');
  
  const usersToSeed = [
    {
      email: 'smartkot@irishmedia.co.ke',
      password: 'Afrisports@2025',
      role: 'super_admin',
      firstName: 'SmartKot',
      lastName: 'Admin',
      clubId: null
    },
    {
      email: 'impadke@gmail.com',
      password: 'Padelscore@025',
      role: 'club_admin',
      firstName: 'Club',
      lastName: 'Admin',
      clubId: null
    }
  ];

  for (const userData of usersToSeed) {
    try {
      // Check if user already exists
      const existingUser = await db.select().from(users).where(eq(users.email, userData.email.toLowerCase())).limit(1);
      
      if (existingUser && existingUser.length > 0) {
        console.log(`[Seed] User ${userData.email} already exists, skipping...`);
        continue;
      }

      // Hash password
      const passwordHash = await bcrypt.hash(userData.password, 10);
      
      // Create user ID
      const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Insert user
      await db.insert(users).values({
        id: userId,
        email: userData.email.toLowerCase(),
        passwordHash,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role,
        status: 'active',
        clubId: userData.clubId,
        createdAt: new Date(),
        createdBy: null
      });

      console.log(`[Seed] ✓ Created user: ${userData.email} (${userData.role})`);
    } catch (error) {
      console.error(`[Seed] Error creating user ${userData.email}:`, error);
    }
  }

  console.log('[Seed] User seeding complete!');
};

// Run seed if called directly
if (require.main === module) {
  seedUsers()
    .then(() => {
      console.log('[Seed] Done!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('[Seed] Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { seedUsers };
