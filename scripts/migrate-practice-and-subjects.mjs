import { PGlite } from '@electric-sql/pglite';

async function main() {
  const db = new PGlite('./prisma/pgdata');
  await db.waitReady;

  console.log('[DB] Migrating Subject classification and Practice schema...');

  await db.exec(`
    ALTER TABLE "Learner"
      ADD COLUMN IF NOT EXISTS "selectedOptionalSubjectsJson" TEXT NOT NULL DEFAULT '[]',
      ADD COLUMN IF NOT EXISTS "mathVariant" TEXT NOT NULL DEFAULT 'Standard',
      ADD COLUMN IF NOT EXISTS "hindiCourseVariant" TEXT NOT NULL DEFAULT 'Course A',
      ADD COLUMN IF NOT EXISTS "englishCourseVariant" TEXT NOT NULL DEFAULT 'Language & Literature',
      ADD COLUMN IF NOT EXISTS "sanskritCourseVariant" TEXT NOT NULL DEFAULT 'Shemushi';

    ALTER TABLE "Subject"
      ADD COLUMN IF NOT EXISTS "subjectGroup" TEXT NOT NULL DEFAULT 'ACADEMIC',
      ADD COLUMN IF NOT EXISTS "isMandatory" BOOLEAN NOT NULL DEFAULT true,
      ADD COLUMN IF NOT EXISTS "isOptional" BOOLEAN NOT NULL DEFAULT false;

    ALTER TABLE "Question"
      ADD COLUMN IF NOT EXISTS "classId" TEXT,
      ADD COLUMN IF NOT EXISTS "subjectId" TEXT,
      ADD COLUMN IF NOT EXISTS "topicId" TEXT,
      ADD COLUMN IF NOT EXISTS "academicSession" TEXT NOT NULL DEFAULT '2026-27',
      ADD COLUMN IF NOT EXISTS "textbookEdition" TEXT NOT NULL DEFAULT 'NCERT 2026-27',
      ADD COLUMN IF NOT EXISTS "questionFormat" TEXT NOT NULL DEFAULT 'MCQ',
      ADD COLUMN IF NOT EXISTS "acceptedAnswersJson" TEXT,
      ADD COLUMN IF NOT EXISTS "markingRubric" TEXT,
      ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'NCERT 2026-27 Curriculum',
      ADD COLUMN IF NOT EXISTS "sourceReference" TEXT,
      ADD COLUMN IF NOT EXISTS "verificationStatus" TEXT NOT NULL DEFAULT 'CURATED_NCERT',
      ADD COLUMN IF NOT EXISTS "isPyq" BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS "examYear" INTEGER,
      ADD COLUMN IF NOT EXISTS "setNumber" TEXT,
      ADD COLUMN IF NOT EXISTS "mathVariant" TEXT,
      ADD COLUMN IF NOT EXISTS "courseVariant" TEXT;

    CREATE INDEX IF NOT EXISTS "Question_classId_idx" ON "Question"("classId");
    CREATE INDEX IF NOT EXISTS "Question_subjectId_idx" ON "Question"("subjectId");
    CREATE INDEX IF NOT EXISTS "Question_chapterId_idx" ON "Question"("chapterId");
    CREATE INDEX IF NOT EXISTS "Question_topicId_idx" ON "Question"("topicId");
    CREATE INDEX IF NOT EXISTS "Question_questionFormat_idx" ON "Question"("questionFormat");
    CREATE INDEX IF NOT EXISTS "Question_isPyq_idx" ON "Question"("isPyq");
    CREATE INDEX IF NOT EXISTS "Question_verificationStatus_idx" ON "Question"("verificationStatus");

    ALTER TABLE "PracticeAttempt"
      ADD COLUMN IF NOT EXISTS "sessionId" TEXT,
      ADD COLUMN IF NOT EXISTS "score" DOUBLE PRECISION NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "aiFeedback" TEXT;
    CREATE INDEX IF NOT EXISTS "PracticeAttempt_sessionId_idx" ON "PracticeAttempt"("sessionId");

    CREATE TABLE IF NOT EXISTS "PracticeSession" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "learnerId" TEXT NOT NULL REFERENCES "Learner"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      "classId" TEXT NOT NULL,
      "subjectId" TEXT,
      "chapterId" TEXT,
      "topicId" TEXT,
      "mode" TEXT NOT NULL,
      "totalQuestions" INTEGER NOT NULL,
      "correctAnswers" INTEGER NOT NULL DEFAULT 0,
      "score" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "maxScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "accuracy" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "timeTakenSeconds" INTEGER NOT NULL DEFAULT 0,
      "answersJson" TEXT NOT NULL DEFAULT '[]',
      "completedAt" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS "PracticeSession_learnerId_idx" ON "PracticeSession"("learnerId");
    CREATE INDEX IF NOT EXISTS "PracticeSession_classId_idx" ON "PracticeSession"("classId");
    CREATE INDEX IF NOT EXISTS "PracticeSession_subjectId_idx" ON "PracticeSession"("subjectId");
    CREATE INDEX IF NOT EXISTS "PracticeSession_completedAt_idx" ON "PracticeSession"("completedAt");
  `);

  // Backfill classId & subjectId cleanly on existing Question rows
  await db.exec(`
    UPDATE "Question" q
    SET "subjectId" = c."subjectId",
        "classId" = s."classId"
    FROM "Chapter" c
    JOIN "Subject" s ON s."id" = c."subjectId"
    WHERE q."chapterId" = c."id"
      AND (q."subjectId" IS NULL OR q."classId" IS NULL);
  `);

  console.log('[DB] Practice and Subject schema migration completed cleanly.');
  await db.close();
}

main().catch((err) => {
  console.error('[DB] Migration failed:', err);
  process.exit(1);
});
