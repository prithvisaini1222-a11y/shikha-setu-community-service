import { PrismaClient } from '@prisma/client';

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3002';

async function main() {
  const prisma = new PrismaClient();
  console.log('=== 1. Unauthenticated API Security Checks ===');

  const unauthChat = await fetch(`${BASE_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Hello', context: {} }),
  });
  console.log('POST /api/ai/chat (unauth):', unauthChat.status, await unauthChat.json());

  const unauthHist = await fetch(`${BASE_URL}/api/ai/conversations`);
  console.log('GET /api/ai/conversations (unauth):', unauthHist.status, await unauthHist.json());

  const unauthAdmin = await fetch(`${BASE_URL}/api/admin/lecture-knowledge/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ videoId: 'test' }),
  });
  console.log('POST /api/admin/lecture-knowledge/refresh (unauth):', unauthAdmin.status, await unauthAdmin.json());

  const askPageRes = await fetch(`${BASE_URL}/learner/ask-doubt`);
  const askPageHtml = await askPageRes.text();
  console.log('GET /learner/ask-doubt (unauth):', askPageRes.status, 'shows sign-in gate:', askPageHtml.includes('Sign In to Continue'));

  console.log('\n=== 2. Curriculum & Video Grounding Coverage Audit (Classes 6-10) ===');
  const classes = await prisma.class.findMany({
    where: { classNumber: { gte: 6, lte: 10 } },
    orderBy: { classNumber: 'asc' },
    include: {
      subjects: {
        orderBy: { order: 'asc' },
        include: {
          chapters: {
            where: { syllabusStatus: 'CURRENT_2026_27' },
            include: {
              videos: {
                where: { isApproved: true, syllabusStatus: 'CURRENT_2026_27', isPyq: false },
                select: { id: true, youtubeVideoId: true, youtubeUrl: true, title: true },
              },
              notes: { select: { id: true } },
            },
          },
        },
      },
    },
  });

  let totalChapters = 0;
  let totalVerifiedVideos = 0;
  let sampleUrls = [];

  for (const cls of classes) {
    for (const sub of cls.subjects) {
      const chapCount = sub.chapters.length;
      const vidCount = sub.chapters.reduce((sum, ch) => sum + ch.videos.length, 0);
      totalChapters += chapCount;
      totalVerifiedVideos += vidCount;
      console.log(`Class ${cls.classNumber} | ${sub.name} | ${chapCount} chapters | ${vidCount} verified videos`);
      if (sampleUrls.length < 5 && sub.chapters[0]?.videos[0]) {
        const v = sub.chapters[0].videos[0];
        sampleUrls.push({
          cls: cls.classNumber,
          sub: sub.name,
          title: v.title,
          url: v.youtubeUrl || `https://www.youtube.com/watch?v=${v.youtubeVideoId}`,
        });
      }
    }
  }

  console.log(`\nTotals -> Active Chapters: ${totalChapters} | Verified Non-PYQ Videos: ${totalVerifiedVideos}`);

  console.log('\n=== 3. Public YouTube Metadata Check (Sample) ===');
  for (const s of sampleUrls) {
    try {
      const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(s.url)}&format=json`, {
        signal: AbortSignal.timeout(4500),
      });
      console.log(`Class ${s.cls} ${s.sub} -> HTTP ${r.status} | ${s.title.slice(0, 60)}`);
    } catch (e) {
      console.log(`Class ${s.cls} ${s.sub} -> Network error:`, e.message);
    }
  }

  const lkCount = await prisma.lectureKnowledge.count();
  const readyCount = await prisma.lectureKnowledge.count({ where: { processingStatus: 'READY' } });
  const convCount = await prisma.aIConversation.count();
  const usageCount = await prisma.aIUsageLog.count();
  console.log(`\nDB AI Tables -> LectureKnowledge: ${lkCount} (READY: ${readyCount}) | Conversations: ${convCount} | UsageLogs: ${usageCount}`);

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
