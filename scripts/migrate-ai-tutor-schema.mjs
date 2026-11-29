import { PGlite } from '@electric-sql/pglite';

async function main() {
  const db = new PGlite('./prisma/pgdata');
  await db.waitReady;

  console.log('[DB] Migrating AI Tutor schema cleanly...');

  await db.exec(`
    ALTER TABLE "AIConversation"
      DROP CONSTRAINT IF EXISTS "AIConversation_learnerId_fkey",
      DROP CONSTRAINT IF EXISTS "AIConversation_chapterId_fkey",
      ADD COLUMN IF NOT EXISTS "userId" TEXT,
      ADD COLUMN IF NOT EXISTS "classNumber" INTEGER,
      ADD COLUMN IF NOT EXISTS "subjectId" TEXT,
      ADD COLUMN IF NOT EXISTS "subjectName" TEXT,
      ADD COLUMN IF NOT EXISTS "chapterNumber" INTEGER,
      ADD COLUMN IF NOT EXISTS "chapterTitle" TEXT,
      ADD COLUMN IF NOT EXISTS "topicTitle" TEXT,
      ADD COLUMN IF NOT EXISTS "lectureTitle" TEXT,
      ADD COLUMN IF NOT EXISTS "lastMessagePreview" TEXT;

    CREATE INDEX IF NOT EXISTS "AIConversation_userId_idx" ON "AIConversation"("userId");
    CREATE INDEX IF NOT EXISTS "AIConversation_updatedAt_idx" ON "AIConversation"("updatedAt");

    ALTER TABLE "AIMessage"
      ADD COLUMN IF NOT EXISTS "language" TEXT,
      ADD COLUMN IF NOT EXISTS "modelUsed" TEXT,
      ADD COLUMN IF NOT EXISTS "groundingStatus" TEXT,
      ADD COLUMN IF NOT EXISTS "hasAttachment" BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS "attachmentName" TEXT;

    CREATE TABLE IF NOT EXISTS "SourceReference" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "messageId" TEXT NOT NULL REFERENCES "AIMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      "type" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "detail" TEXT,
      "url" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS "SourceReference_messageId_idx" ON "SourceReference"("messageId");

    CREATE TABLE IF NOT EXISTS "LectureKnowledge" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "lectureId" TEXT UNIQUE,
      "videoId" TEXT NOT NULL UNIQUE,
      "youtubeVideoId" TEXT,
      "chapterId" TEXT,
      "sourceUrl" TEXT NOT NULL,
      "processingStatus" TEXT NOT NULL DEFAULT 'PENDING',
      "videoSummary" TEXT,
      "transcriptOrVerifiedNotes" TEXT,
      "keyConceptsJson" TEXT NOT NULL DEFAULT '[]',
      "importantExamplesJson" TEXT NOT NULL DEFAULT '[]',
      "formulasJson" TEXT NOT NULL DEFAULT '[]',
      "verifiedTimestampsJson" TEXT NOT NULL DEFAULT '[]',
      "modelUsed" TEXT,
      "errorMessage" TEXT,
      "lastAnalyzedAt" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS "LectureKnowledge_youtubeVideoId_idx" ON "LectureKnowledge"("youtubeVideoId");
    CREATE INDEX IF NOT EXISTS "LectureKnowledge_chapterId_idx" ON "LectureKnowledge"("chapterId");
    CREATE INDEX IF NOT EXISTS "LectureKnowledge_processingStatus_idx" ON "LectureKnowledge"("processingStatus");

    CREATE TABLE IF NOT EXISTS "AIUsageLog" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "learnerId" TEXT,
      "conversationId" TEXT,
      "endpoint" TEXT NOT NULL,
      "model" TEXT NOT NULL,
      "promptTokens" INTEGER NOT NULL DEFAULT 0,
      "outputTokens" INTEGER NOT NULL DEFAULT 0,
      "totalTokens" INTEGER NOT NULL DEFAULT 0,
      "usedVideoInput" BOOLEAN NOT NULL DEFAULT false,
      "latencyMs" INTEGER NOT NULL DEFAULT 0,
      "status" TEXT NOT NULL,
      "errorCode" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS "AIUsageLog_userId_idx" ON "AIUsageLog"("userId");
    CREATE INDEX IF NOT EXISTS "AIUsageLog_learnerId_idx" ON "AIUsageLog"("learnerId");
    CREATE INDEX IF NOT EXISTS "AIUsageLog_createdAt_idx" ON "AIUsageLog"("createdAt");
    CREATE INDEX IF NOT EXISTS "AIUsageLog_status_idx" ON "AIUsageLog"("status");
  `);

  const stats = await db.query(`
    SELECT
      (SELECT COUNT(*)::int FROM "LearningVideo" WHERE "mappingStatus" = 'VERIFIED' AND "syllabusStatus" = 'CURRENT_2026_27') AS verified_videos,
      (SELECT COUNT(*)::int FROM "Chapter" WHERE "syllabusStatus" = 'CURRENT_2026_27') AS active_chapters,
      (SELECT COUNT(*)::int FROM "AIConversation") AS ai_conversations
  `);
  console.log('[DB] Migration complete. Stats:', JSON.stringify(stats.rows[0]));
  await db.close();
}

main().catch((err) => {
  console.error('[DB] Migration failed:', err);
  process.exit(1);
});
