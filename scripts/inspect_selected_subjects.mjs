import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  for (const code of ['ENG-8', 'SST-8', 'HIN-8', 'SKT-8', 'MATH-7', 'SST-7', 'MATH-10', 'SCI-10', 'SST-10', 'ENG-10', 'HIN-10', 'SKT-10']) {
    const sub = await prisma.subject.findFirst({
      where: { code },
      include: { chapters: { orderBy: { chapterNumber: 'asc' }, include: { videos: { take: 2 } } } }
    });
    if (!sub) continue;
    console.log(`\n=== ${code}: ${sub.name} (${sub.bookName}) ===`);
    for (const ch of sub.chapters) {
      console.log(`  Ch ${ch.chapterNumber}: "${ch.title}" | vids sample: ${ch.videos.map(v => v.title).join(' ; ').slice(0, 120)}`);
    }
  }
}
check().catch(console.error).finally(() => prisma.$disconnect());
