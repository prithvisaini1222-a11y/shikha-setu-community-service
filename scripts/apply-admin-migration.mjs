import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ALL_ADMIN_MODULES = [
  'overview',
  'users',
  'learners',
  'volunteers',
  'donors',
  'institutions',
  'verification',
  'curriculum',
  'needs',
  'donations',
  'sessions',
  'reports',
  'impact',
  'notifications',
  'settings',
  'admin_team',
];

async function run() {
  const statements = [
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;`,
    `UPDATE "User" SET "isActive" = true WHERE "isActive" IS NULL;`,
    `ALTER TABLE "User" ALTER COLUMN "isActive" SET DEFAULT true, ALTER COLUMN "isActive" SET NOT NULL;`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "adminRole" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "adminPermissionsJson" TEXT NOT NULL DEFAULT '[]';`,
    `UPDATE "User" SET "adminPermissionsJson" = '[]' WHERE "adminPermissionsJson" IS NULL;`,
    `ALTER TABLE "User" ALTER COLUMN "adminPermissionsJson" SET DEFAULT '[]', ALTER COLUMN "adminPermissionsJson" SET NOT NULL;`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "createdByAdminId" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "firebaseUid" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "passwordResetTokenHash" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "passwordResetExpiresAt" TIMESTAMP(3);`,
    `CREATE INDEX IF NOT EXISTS "User_adminRole_idx" ON "User"("adminRole");`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "User_firebaseUid_key" ON "User"("firebaseUid");`,
  ];

  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql);
  }

  // Promote any existing primary ADMIN account to SUPER_ADMIN if it does not yet have an adminRole
  const existingAdmins = await prisma.$queryRawUnsafe(
    `SELECT id, email, "adminRole" FROM "User" WHERE role = 'ADMIN' ORDER BY "createdAt" ASC`
  );

  if (Array.isArray(existingAdmins) && existingAdmins.length > 0) {
    const hasSuperAdmin = existingAdmins.some((u) => u.adminRole === 'SUPER_ADMIN');
    if (!hasSuperAdmin) {
      const rootAdmin =
        existingAdmins.find((u) => u.email === 'admin@shikshasetu.org') || existingAdmins[0];
      await prisma.$executeRawUnsafe(
        `UPDATE "User" SET "adminRole" = 'SUPER_ADMIN', "isActive" = true, "isVerified" = true, "adminPermissionsJson" = $1 WHERE id = $2`,
        JSON.stringify(ALL_ADMIN_MODULES),
        rootAdmin.id
      );
      console.log(`Promoted existing root admin (${rootAdmin.email}) to SUPER_ADMIN.`);
    }

    for (const admin of existingAdmins) {
      if (!admin.adminRole) {
        await prisma.$executeRawUnsafe(
          `UPDATE "User" SET "adminRole" = COALESCE("adminRole", 'ADMIN'), "isActive" = COALESCE("isActive", true) WHERE id = $1`,
          admin.id
        );
      }
    }
  }

  console.log('✓ Admin RBAC columns and Super Admin initialization completed.');
}

run()
  .catch((e) => {
    console.error('Admin migration error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
