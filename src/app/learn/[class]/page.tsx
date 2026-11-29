import React from 'react';
import { notFound, redirect } from 'next/navigation';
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

export default async function ClassSubjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ class: string }>;
  searchParams?: Promise<{ restricted?: string; attempted?: string }>;
}) {
  const { class: classParam } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const classNumber = parseInt(classParam, 10);

  if (isNaN(classNumber) || classNumber < 6 || classNumber > 10) {
    notFound();
  }

  const user = await getCurrentUser();

  // STRICT LEARNER ACCESS CONTROL (Requirement: Learners must see ONLY their own class)
  // If user is logged in as LEARNER with an enrolled class, ensure they can only access their enrolled class.
  if (user && user.role === 'LEARNER' && user.classLevel && user.classLevel !== classNumber) {
    redirect(`/learn/${user.classLevel}?restricted=true&attempted=${classNumber}`);
  }

  const isAdmin = user?.role === 'ADMIN';
  const isLearner = user?.role === 'LEARNER';
  const enrolledClass = user?.classLevel || classNumber;
  const studentName = user?.name || (isLearner ? 'Learner' : 'Guest');

  let learnerId = user?.learnerId;
  let selectedOptionalCodes: string[] = [];
  if (user?.id && isLearner) {
    const l = await prisma.learner.findFirst({
      where: { userId: user.id },
      select: { id: true, selectedOptionalSubjectsJson: true, hindiCourseVariant: true },
    });
    if (l) {
      learnerId = l.id;
      try {
        const parsed = JSON.parse(l.selectedOptionalSubjectsJson || '[]');
        if (Array.isArray(parsed)) selectedOptionalCodes = parsed.map(String);
      } catch {}
      if (l.hindiCourseVariant) selectedOptionalCodes.push(l.hindiCourseVariant);
    }
  }

  const [classData, videoProgressRecords] = await Promise.all([
    prisma.class.findUnique({
      where: { classNumber },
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
    }),
    learnerId
      ? prisma.learnerVideoProgress.findMany({
          where: { learnerId },
          include: {
            video: {
              include: {
                chapter: {
                  include: { subject: true },
                },
              },
            },
          },
        })
      : [],
  ]);

  if (!classData) {
    notFound();
  }

  const completedVideoIds: string[] = [];
  const progressMap: Record<string, number> = {};
  videoProgressRecords.forEach((r) => {
    if ((r.completed || r.progressPercentage >= 85) && r.videoId) {
      completedVideoIds.push(r.videoId);
      if (r.video?.youtubeVideoId) completedVideoIds.push(r.video.youtubeVideoId);
    }
    const subjName = r.video?.chapter?.subject?.name;
    if (subjName) {
      progressMap[subjName] = Math.max(
        progressMap[subjName] || 0,
        Math.round(r.progressPercentage || 0)
      );
    }
  });

  const visibleSubjects = filterVisibleSubjects(classData.subjects, {
    selectedOptionalCodes,
    includeAllOptionals: isAdmin,
  });

  const formattedSubjects: SyllabusSubject[] = visibleSubjects.map((s) => ({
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
  }));

  const totalClassUniqueVideos = getClassUniqueVerifiedVideoIds(visibleSubjects).size;

  const restrictedNotice =
    resolvedSearchParams.restricted === 'true' && resolvedSearchParams.attempted
      ? { attempted: parseInt(resolvedSearchParams.attempted, 10) }
      : null;

  return (
    <ClassSyllabusView
      currentClass={classNumber}
      studentName={studentName}
      userRole={user?.role}
      enrolledClass={enrolledClass}
      isAdmin={isAdmin}
      isLearner={isLearner}
      restrictedNotice={restrictedNotice}
      subjects={formattedSubjects}
      totalUniqueVideos={totalClassUniqueVideos}
      completedVideoIds={completedVideoIds}
      progressMap={progressMap}
    />
  );
}
