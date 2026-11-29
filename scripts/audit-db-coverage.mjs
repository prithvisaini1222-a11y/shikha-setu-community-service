import { PrismaClient } from '@prisma/client';
import { startPgServer } from './pg-server.mjs';

async function main() {
  const pg = await startPgServer();
  const prisma = new PrismaClient();

  try {
    const classes = await prisma.class.findMany({
      orderBy: { classNumber: 'asc' },
      include: {
        subjects: {
          orderBy: { order: 'asc' },
          include: {
            chapters: {
              where: { syllabusStatus: 'CURRENT_2026_27' },
              orderBy: { chapterNumber: 'asc' },
              include: {
                videos: {
                  where: {
                    syllabusStatus: 'CURRENT_2026_27',
                  },
                  select: { id: true, youtubeVideoId: true, mappingStatus: true, isPyq: true, syllabusStatus: true, isApproved: true },
                },
                _count: { select: { questions: true } },
              },
            },
          },
        },
      },
    });

    const qAll = await prisma.question.findMany({
      select: {
        id: true,
        classId: true,
        subjectId: true,
        chapterId: true,
        questionFormat: true,
        verificationStatus: true,
        isPyq: true,
        examYear: true,
        source: true,
      },
    });

    console.log('=== DB SUBJECT, VIDEO & QUESTION AUDIT ===');
    console.log('Total Questions in DB:', qAll.length);
    const statusMap = {};
    for (const q of qAll) {
      const k = `${q.verificationStatus || 'NULL'}|pyq=${q.isPyq}`;
      statusMap[k] = (statusMap[k] || 0) + 1;
    }
    console.log('Breakdown by verificationStatus/isPyq:', statusMap);

    for (const c of classes) {
      const classVideoIds = new Set();
      let classQs = 0;
      let classPyqs = 0;
      console.log(`\n--- Class ${c.classNumber} ---`);
      for (const s of c.subjects) {
        const subjVidIds = new Set();
        let zeroQCh = 0;
        for (const ch of s.chapters) {
          if (ch._count.questions === 0) zeroQCh++;
          for (const v of ch.videos) {
            if (!v.isPyq && (v.mappingStatus || 'VERIFIED') === 'VERIFIED' && v.isApproved !== false && v.youtubeVideoId) {
              subjVidIds.add(v.youtubeVideoId);
              classVideoIds.add(v.youtubeVideoId);
            }
          }
        }
        const sQs = qAll.filter(
          (q) => q.subjectId === s.id || (!q.subjectId && s.chapters.some((ch) => ch.id === q.chapterId))
        );
        const sPyqs = sQs.filter((q) => q.isPyq).length;
        classQs += sQs.length;
        classPyqs += sPyqs;
        console.log(
          `  [${s.subjectGroup}${s.isOptional ? '/OPT' : ''}] ${s.code} | ${s.name} | Ch:${s.chapters.length} (0Q:${zeroQCh}) | VerifiedVids:${subjVidIds.size} | Qs:${sQs.length} (PYQ:${sPyqs})`
        );
      }
      console.log(
        `  => Class ${c.classNumber} Totals: UniqueVerifiedVids=${classVideoIds.size} | Qs=${classQs} | PYQs=${classPyqs}`
      );
    }
  } finally {
    await prisma.$disconnect();
    await new Promise((r) => pg.server.close(r));
    await pg.db.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
