import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';
import path from 'node:path';

const prisma = new PrismaClient();

async function audit() {
  console.log('=== 1. DB COUNTS ===');
  const totalVideos = await prisma.learningVideo.count();
  const totalLessons = await prisma.lesson.count();
  const totalChapters = await prisma.chapter.count();
  const totalTopics = await prisma.topic.count();
  const totalProgress = await prisma.learnerVideoProgress.count();
  const totalLessonProg = await prisma.learningProgress.count();
  const totalSaved = await prisma.savedVideo.count();
  console.log({
    totalVideos,
    totalLessons,
    totalChapters,
    totalTopics,
    totalProgress,
    totalLessonProg,
    totalSaved,
  });

  console.log('\n=== 2. CLASS 8 MATH CHAPTER 1 ("A Square and A Cube") ===');
  const c8Math = await prisma.subject.findFirst({
    where: { code: 'MATH-8' },
    include: {
      chapters: {
        orderBy: { chapterNumber: 'asc' },
        include: {
          videos: { orderBy: { order: 'asc' } },
          topics: {
            orderBy: { order: 'asc' },
            include: { videos: { orderBy: { order: 'asc' } } },
          },
          lessons: { orderBy: { lessonNumber: 'asc' } },
        },
      },
    },
  });

  if (c8Math) {
    for (const ch of c8Math.chapters) {
      const chVidIds = new Set(ch.videos.map((v) => v.youtubeVideoId));
      const topVidIds = new Set(ch.topics.flatMap((t) => t.videos.map((v) => v.youtubeVideoId)));
      const allUnique = new Set([...chVidIds, ...topVidIds]);
      console.log(
        `Ch ${ch.chapterNumber}: ${ch.title} | ch.videos=${ch.videos.length} | topic.videos=${ch.topics.reduce((a, t) => a + t.videos.length, 0)} | uniqueYtIds=${allUnique.size} | lessons=${ch.lessons.length}`
      );
      if (ch.chapterNumber === 1) {
        console.log('--- Detailed Ch 1 Videos (chapter.videos) ---');
        ch.videos.forEach((v, idx) => {
          console.log(
            `  [${idx + 1}] id=${v.id} yt=${v.youtubeVideoId} | title="${v.title}" | course="${v.sourceCourse}" | type="${v.lectureType}" | status="${v.mappingStatus}" | syl="${v.syllabusStatus}" | approved=${v.isApproved} | topicId=${v.topicId}`
          );
        });
        console.log('--- Detailed Ch 1 Topic Videos ---');
        ch.topics.forEach((t) => {
          console.log(`  Topic: ${t.name} (${t.id}) -> ${t.videos.length} videos`);
          t.videos.forEach((v, idx) => {
            console.log(
              `    [${idx + 1}] id=${v.id} yt=${v.youtubeVideoId} | title="${v.title}" | course="${v.sourceCourse}" | chId=${v.chapterId}`
            );
          });
        });
        console.log('--- Detailed Ch 1 Lessons ---');
        ch.lessons.forEach((l, idx) => {
          console.log(
            `  [L${idx + 1}] id=${l.id} | title="${l.title}" | url=${l.videoUrl} | type=${l.lectureType} | status=${l.mappingStatus}`
          );
        });
      }
    }
  }

  console.log('\n=== 3. DISTINCT sourceCourse VALUES IN LearningVideo ===');
  const courses = await prisma.learningVideo.groupBy({
    by: ['sourceCourse', 'mappingStatus', 'syllabusStatus'],
    _count: { _all: true },
  });
  for (const c of courses) {
    console.log(`  count=${c._count._all} | course="${c.sourceCourse}" | mapping=${c.mappingStatus} | syl=${c.syllabusStatus}`);
  }

  console.log('\n=== 4. CHECK raw_all_classes_videos.json IF EXISTS ===');
  const rawPath = path.resolve(process.cwd(), 'scripts', 'raw_all_classes_videos.json');
  if (fs.existsSync(rawPath)) {
    const raw = JSON.parse(fs.readFileSync(rawPath, 'utf8'));
    if (Array.isArray(raw)) {
      console.log('raw_all_classes_videos.json array length:', raw.length);
      console.log('Sample keys:', raw[0] ? Object.keys(raw[0]) : []);
    } else {
      console.log('raw_all_classes_videos.json top keys:', Object.keys(raw));
      for (const k of Object.keys(raw)) {
        const val = raw[k];
        if (Array.isArray(val)) {
          console.log(`  key "${k}": ${val.length} items`);
        } else if (val && typeof val === 'object') {
          console.log(`  key "${k}": object keys =`, Object.keys(val).slice(0, 10));
        }
      }
    }
  }
}

audit().catch(console.error).finally(() => prisma.$disconnect());
