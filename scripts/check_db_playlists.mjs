import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  const rows = await prisma.learningVideo.groupBy({
    by: ['sourceCourse', 'playlistId'],
    _count: { _all: true },
  });
  for (const r of rows) {
    console.log(`${r._count._all} vids | pl=${r.playlistId} | course="${r.sourceCourse}"`);
  }
}
run().catch(console.error).finally(() => prisma.$disconnect());
