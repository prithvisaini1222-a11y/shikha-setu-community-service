import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function run() {
  const statements = [
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "subjectId" TEXT;`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "classNumber" INTEGER;`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "sourceCourseUrl" TEXT;`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "mappingNotes" TEXT;`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "textbookPart" TEXT;`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "sourceVerifiedAt" TIMESTAMP(3);`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "isPyq" BOOLEAN NOT NULL DEFAULT false;`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "examYear" INTEGER;`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "setNumber" TEXT;`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "mathVariant" TEXT;`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "courseVariant" TEXT;`,
    `ALTER TABLE "LearningVideo" ADD COLUMN IF NOT EXISTS "pyqSyllabusStatus" TEXT;`,
    `ALTER TABLE "LearnerVideoProgress" ADD COLUMN IF NOT EXISTS "lastPositionSeconds" INTEGER NOT NULL DEFAULT 0;`,
    `CREATE INDEX IF NOT EXISTS "LearningVideo_subjectId_idx" ON "LearningVideo"("subjectId");`,
    `CREATE INDEX IF NOT EXISTS "LearningVideo_classNumber_idx" ON "LearningVideo"("classNumber");`,
    `CREATE INDEX IF NOT EXISTS "LearningVideo_isPyq_idx" ON "LearningVideo"("isPyq");`,
    `CREATE INDEX IF NOT EXISTS "LearningVideo_mappingStatus_idx" ON "LearningVideo"("mappingStatus");`,
  ];

  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql);
  }
  console.log('✓ All schema columns and indexes safely applied to PostgreSQL (PGlite).');
}

run()
  .catch((e) => {
    console.error('Schema update error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
