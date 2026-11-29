import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function enhanceParts() {
  // Class 8 Math: Part 1 (Ch 1-7), Part 2 (Ch 8-14)
  const c8Math = await prisma.subject.findFirst({
    where: { class: { classNumber: 8 }, code: 'MATH-8' },
    include: { chapters: { orderBy: { chapterNumber: 'asc' } } }
  });

  if (c8Math) {
    for (const ch of c8Math.chapters) {
      const part = ch.chapterNumber <= 7 ? 'Part I' : 'Part II';
      await prisma.chapter.update({
        where: { id: ch.id },
        data: {
          textbookName: `Ganita Prakash (${part})`,
          theme: part
        }
      });
    }
    console.log('Updated Class 8 Math parts I & II');
  }

  // Class 7 Math: Part 1 (Ch 1-6), Part 2 (Ch 7-12)
  const c7Math = await prisma.subject.findFirst({
    where: { class: { classNumber: 7 }, code: 'MATH-7' },
    include: { chapters: { orderBy: { chapterNumber: 'asc' } } }
  });
  if (c7Math) {
    for (const ch of c7Math.chapters) {
      const part = ch.chapterNumber <= 6 ? 'Part I' : 'Part II';
      await prisma.chapter.update({
        where: { id: ch.id },
        data: {
          textbookName: `Ganita Prakash (${part})`,
          theme: part
        }
      });
    }
    console.log('Updated Class 7 Math parts I & II');
  }

  // Ensure all chapters have textbookName populated from subject.bookName if null
  const allSubjects = await prisma.subject.findMany({
    include: { chapters: true }
  });
  for (const s of allSubjects) {
    for (const ch of s.chapters) {
      if (!ch.textbookName && s.bookName) {
        await prisma.chapter.update({
          where: { id: ch.id },
          data: { textbookName: s.bookName }
        });
      }
    }
  }
  console.log('Enhanced all chapter textbook names');
}

enhanceParts().catch(console.error).finally(() => prisma.$disconnect());
