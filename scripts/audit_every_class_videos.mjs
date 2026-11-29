import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';

const prisma = new PrismaClient();

async function auditAll() {
  const classes = await prisma.class.findMany({
    orderBy: { classNumber: 'asc' },
    include: {
      subjects: {
        orderBy: { order: 'asc' },
        include: {
          chapters: {
            orderBy: { chapterNumber: 'asc' },
            include: {
              videos: { orderBy: { order: 'asc' } },
              topics: { include: { videos: true } },
              lessons: true,
            },
          },
        },
      },
    },
  });

  const summary = [];
  const anomalies = [];

  for (const cls of classes) {
    for (const sub of cls.subjects) {
      let subVideoSet = new Set();
      let subVerifiedSet = new Set();
      for (const ch of sub.chapters) {
        // Deduplicated videos in ch
        const allChVids = [...ch.videos];
        for (const t of ch.topics) {
          for (const tv of t.videos) {
            if (!allChVids.find((x) => x.id === tv.id)) {
              allChVids.push(tv);
            }
          }
        }
        for (const v of allChVids) {
          subVideoSet.add(v.youtubeVideoId);
          if (v.mappingStatus === 'VERIFIED') subVerifiedSet.add(v.youtubeVideoId);

          // Check obvious chapter number mismatch in video title!
          const chNumMatch = v.title.match(/(?:chapter|ch|chaapter|पाठ)\s*(\d{1,2})\b/i);
          if (chNumMatch) {
            const mentionedCh = parseInt(chNumMatch[1], 10);
            if (mentionedCh !== ch.chapterNumber && mentionedCh >= 1 && mentionedCh <= 25) {
              anomalies.push({
                class: cls.classNumber,
                subject: sub.name,
                book: sub.bookName,
                dbChapterNum: ch.chapterNumber,
                dbChapterTitle: ch.title,
                videoId: v.id,
                ytId: v.youtubeVideoId,
                videoTitle: v.title,
                mentionedCh,
                sourceCourse: v.sourceCourse,
                mappingStatus: v.mappingStatus,
                syllabusStatus: v.syllabusStatus,
                reason: `Title says Ch ${mentionedCh} but mapped to Ch ${ch.chapterNumber}`,
              });
            }
          }

          // Check overview / syllabus / strategy in title
          if (/book\s*overview|complete\s*strategy|syllabus\s*overview|paper\s*pattern/i.test(v.title)) {
            anomalies.push({
              class: cls.classNumber,
              subject: sub.name,
              book: sub.bookName,
              dbChapterNum: ch.chapterNumber,
              dbChapterTitle: ch.title,
              videoId: v.id,
              ytId: v.youtubeVideoId,
              videoTitle: v.title,
              sourceCourse: v.sourceCourse,
              mappingStatus: v.mappingStatus,
              reason: 'Book/Syllabus overview mapped to chapter',
            });
          }

          // Check null sourceCourse (old seed data!)
          if (!v.sourceCourse) {
            anomalies.push({
              class: cls.classNumber,
              subject: sub.name,
              book: sub.bookName,
              dbChapterNum: ch.chapterNumber,
              dbChapterTitle: ch.title,
              videoId: v.id,
              ytId: v.youtubeVideoId,
              videoTitle: v.title,
              sourceCourse: null,
              mappingStatus: v.mappingStatus,
              reason: 'Null sourceCourse (legacy seed video?)',
            });
          }
        }
      }
      summary.push({
        class: cls.classNumber,
        subject: sub.name,
        code: sub.code,
        book: sub.bookName,
        chapters: sub.chapters.length,
        uniqueVideos: subVideoSet.size,
        verifiedVideos: subVerifiedSet.size,
      });
    }
  }

  console.log('=== SUBJECT SUMMARY ===');
  console.table(summary);

  console.log(`\n=== TOTAL ANOMALIES DETECTED: ${anomalies.length} ===`);
  const byReason = {};
  for (const a of anomalies) {
    byReason[a.reason] = (byReason[a.reason] || 0) + 1;
  }
  console.log('Anomalies by reason/title mismatch (top 20):');
  console.log(anomalies.slice(0, 30));

  fs.writeFileSync(
    'scripts/audit_anomalies_report.json',
    JSON.stringify({ summary, anomalies }, null, 2)
  );
  console.log('Saved detailed report to scripts/audit_anomalies_report.json');
}

auditAll().catch(console.error).finally(() => prisma.$disconnect());
