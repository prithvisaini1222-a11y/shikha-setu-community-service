import React from 'react';
import { prisma } from '@/lib/db/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { ClassSyllabusView, SyllabusSubject } from '@/components/learning/ClassSyllabusView';
import {
  filterVisibleSubjects,
  getClassUniqueVerifiedVideoIds,
  getSubjectUniqueVerifiedVideoIds,
  normalizeSubjectGroup,
} from '@/lib/learning/video-counts';

export const dynamic = 'force-dynamic';

export default async function LearnOverviewPage() {
  const user = await getCurrentUser();
  const activeClassLevel = user?.classLevel || 8;
  const isLearner = user?.role === 'LEARNER';
  const isAdmin = user?.role === 'ADMIN';
  const studentName = user?.name || (isLearner ? 'Learner' : 'Guest');

  // 1. Fetch complete class curriculum from PostgreSQL (Class → Subject → Chapter → Topic → Video / Lesson)
  let classData = null;
  let completedVideoIds: string[] = [];
  const progressMap: Record<string, number> = {};

  try {
    classData = await prisma.class.findUnique({
      where: { classNumber: activeClassLevel },
      include: {
        subjects: {
          orderBy: { order: 'asc' },
          include: {
            chapters: {
              where: { syllabusStatus: 'CURRENT_2026_27' },
              orderBy: { chapterNumber: 'asc' },
              include: {
                lessons: { where: { mappingStatus: 'VERIFIED' }, orderBy: { lessonNumber: 'asc' } },
                videos: {
                  where: {
                    isApproved: true,
                    syllabusStatus: 'CURRENT_2026_27',
                    isPyq: false,
                    mappingStatus: { in: ['VERIFIED', 'SUPPLEMENTARY'] },
                  },
                  orderBy: { order: 'asc' },
                },
                topics: {
                  orderBy: { order: 'asc' },
                  include: {
                    videos: {
                      where: {
                        isApproved: true,
                        syllabusStatus: 'CURRENT_2026_27',
                        isPyq: false,
                        mappingStatus: { in: ['VERIFIED', 'SUPPLEMENTARY'] },
                      },
                      orderBy: { order: 'asc' },
                    },
                  },
                },
                questions: { select: { id: true } },
                notes: { select: { id: true } },
              },
            },
          },
        },
      },
    });

    // 2. Fetch actual learner progress if user has learner profile
    if (user?.learnerId) {
      const [videoProgressRecords, lessonProgressRecords] = await Promise.all([
        prisma.learnerVideoProgress.findMany({
          where: { learnerId: user.learnerId },
          include: {
            video: {
              include: {
                chapter: {
                  include: { subject: true },
                },
              },
            },
          },
          orderBy: { lastWatchedAt: 'desc' },
        }),
        prisma.learningProgress.findMany({
          where: { learnerId: user.learnerId },
          include: {
            lesson: {
              include: {
                chapter: {
                  include: { subject: true },
                },
              },
            },
          },
          orderBy: { lastAccessedAt: 'desc' },
        }),
      ]);

      // Collect completed video IDs (both DB id and YouTube video ID)
      completedVideoIds = Array.from(
        new Set(
          videoProgressRecords
            .filter((r) => r.completed || r.progressPercentage >= 85)
            .flatMap((r) => [r.videoId, r.video?.youtubeVideoId].filter(Boolean) as string[])
        )
      );

      videoProgressRecords.forEach((r) => {
        const subjName = r.video?.chapter?.subject?.name;
        if (subjName) {
          progressMap[subjName] = Math.max(
            progressMap[subjName] || 0,
            Math.round(r.progressPercentage || 0)
          );
        }
      });
    }
  } catch (e) {
    console.error('LearnOverviewPage query fallback:', (e as Error).message);
  }

  const visibleSubjects = filterVisibleSubjects(classData?.subjects || [], {
    includeAllOptionals: isAdmin,
  });
  const formattedSubjects: SyllabusSubject[] =
    visibleSubjects.length > 0
      ? visibleSubjects.map((s) => ({
          id: s.id,
          name: s.name,
          code: s.code,
          subjectGroup: normalizeSubjectGroup(s),
          isMandatory: s.isMandatory,
          isOptional: s.isOptional,
          verifiedVideoCount: getSubjectUniqueVerifiedVideoIds(s).size,
          bookName: s.bookName,
          description: s.description,
          chapters: s.chapters.map((ch) => ({
            id: ch.id,
            chapterNumber: ch.chapterNumber,
            title: ch.title,
            description: ch.description,
            theme: ch.theme,
            textbookName: ch.textbookName || s.bookName || 'NCERT',
            textbookEdition: ch.textbookEdition || '2026-27',
            academicSession: ch.academicSession || '2026-27',
            syllabusStatus: ch.syllabusStatus || 'CURRENT_2026_27',
            questionCount: ch.questions?.length || 0,
            noteCount: ch.notes?.length || 0,
            lessons: ch.lessons,
            videos: ch.videos,
            topics: ch.topics,
          })),
          color: s.color,
        }))
      : [];

  const totalUniqueVideos = getClassUniqueVerifiedVideoIds(visibleSubjects).size;

  return (
    <ClassSyllabusView
      subjects={formattedSubjects}
      totalUniqueVideos={totalUniqueVideos}
      currentClass={activeClassLevel}
      studentName={studentName}
      userRole={user?.role}
      enrolledClass={user?.classLevel || activeClassLevel}
      isAdmin={isAdmin}
      isLearner={isLearner}
      completedVideoIds={completedVideoIds}
      progressMap={progressMap}
    />
  );
}
