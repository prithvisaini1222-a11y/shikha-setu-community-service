import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';

const prisma = new PrismaClient();

async function run() {
  // Check all subjects and chapters across Class 6-10
  const classes = await prisma.class.findMany({
    orderBy: { classNumber: 'asc' },
    include: {
      subjects: {
        orderBy: { order: 'asc' },
        include: {
          chapters: {
            orderBy: { chapterNumber: 'asc' },
            include: {
              videos: true,
              lessons: true,
            }
          }
        }
      }
    }
  });

  for (const c of classes) {
    console.log(`\n==================== CLASS ${c.classNumber} ====================`);
    for (const s of c.subjects) {
      console.log(`  Subject: ${s.name} (${s.code}) | book="${s.bookName}" | chapters=${s.chapters.length}`);
      for (const ch of s.chapters) {
        console.log(`    Ch ${ch.chapterNumber}: "${ch.title}" [syl=${ch.syllabusStatus}] -> vids=${ch.videos.length}, lessons=${ch.lessons.length}`);
      }
    }
  }

  // Also check why "Wrong Chapter Number in Title" triggered in audit_anomalies_report.json
  const rep = JSON.parse(fs.readFileSync('scripts/audit_anomalies_report.json', 'utf8'));
  const wrongCh = rep.anomalies.filter(a => a.reason.startsWith('Title says Ch'));
  console.log(`\n=== SAMPLE "Title says Ch X" ANOMALIES BY CLASS/SUBJ ===`);
  const grouped = {};
  for (const w of wrongCh) {
    const k = `C${w.class} ${w.subject} (dbCh ${w.dbChapterNum} vs titleCh ${w.mentionedCh})`;
    if (!grouped[k]) grouped[k] = [];
    grouped[k].push(w.videoTitle);
  }
  for (const [k, titles] of Object.entries(grouped)) {
    console.log(`  ${k}: (${titles.length}) -> e.g. "${titles[0]}"`);
  }
}

run().catch(console.error).finally(() => prisma.$disconnect());
