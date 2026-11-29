import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/db/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { ChapterWorkspaceView } from '@/components/learning/ChapterWorkspaceView';

export const dynamic = 'force-dynamic';

export default async function ChapterDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ class: string; subject: string; chapterId: string }>;
  searchParams?: Promise<{ v?: string; videoId?: string; tab?: string }>;
}) {
  const { class: classParam, chapterId } = await params;
  const resolvedSearch = searchParams ? await searchParams : {};
  const classNumber = parseInt(classParam, 10);
  const user = await getCurrentUser();

  // STRICT LEARNER ACCESS CONTROL
  if (user && user.role === 'LEARNER' && user.classLevel && user.classLevel !== classNumber) {
    redirect(`/learn/${user.classLevel}?restricted=true&attempted=${classNumber}`);
  }

  if (isNaN(classNumber)) notFound();

  let learnerId = user?.learnerId;
  if (!learnerId && user?.id && user.role === 'LEARNER') {
    const l = await prisma.learner.findFirst({ where: { userId: user.id } });
    learnerId = l?.id;
  }

  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    include: {
      subject: {
        include: {
          class: true,
        },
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
            orderBy: [{ isRecommended: 'desc' }, { order: 'asc' }],
          },
        },
      },
      videos: {
        where: {
          isApproved: true,
          syllabusStatus: 'CURRENT_2026_27',
          isPyq: false,
          mappingStatus: { in: ['VERIFIED', 'SUPPLEMENTARY'] },
        },
        include: { topic: true },
        orderBy: [{ isRecommended: 'desc' }, { order: 'asc' }],
      },
      notes: true,
      questions: true,
      quizzes: true,
      lessons: {
        where: { mappingStatus: 'VERIFIED' },
        orderBy: { lessonNumber: 'asc' },
      },
    },
  });

  if (!chapter || (chapter.subject.class.classNumber && chapter.subject.class.classNumber !== classNumber)) {
    notFound();
  }

  const [savedRecords, progressRecords, pyqVideos] = await Promise.all([
    learnerId
      ? prisma.savedVideo.findMany({
        where: { learnerId },
        select: { videoId: true },
      })
      : [],
    learnerId
      ? prisma.learnerVideoProgress.findMany({
        where: { learnerId },
        include: { video: { select: { id: true, youtubeVideoId: true } } },
      })
      : [],
    classNumber === 10
      ? prisma.learningVideo.findMany({
        where: { subjectId: chapter.subjectId, isPyq: true, isApproved: true },
        orderBy: [{ examYear: 'desc' }, { title: 'asc' }],
      })
      : [],
  ]);

  const savedVideoIds = savedRecords.map((s) => s.videoId);
  const completedVideoIds: string[] = [];
  const videoProgressMap: Record<
    string,
    { progressPercentage: number; lastPositionSeconds: number; completed: boolean }
  > = {};

  for (const r of progressRecords) {
    const entry = {
      progressPercentage: r.progressPercentage || 0,
      lastPositionSeconds: r.lastPositionSeconds || 0,
      completed: Boolean(r.completed || r.progressPercentage >= 85),
    };
    videoProgressMap[r.videoId] = entry;
    if (r.video?.youtubeVideoId) videoProgressMap[r.video.youtubeVideoId] = entry;
    if (entry.completed) {
      completedVideoIds.push(r.videoId);
      if (r.video?.youtubeVideoId) completedVideoIds.push(r.video.youtubeVideoId);
    }
  }

  const allowedTabs = ['overview', 'lectures', 'practice', 'doubt', 'points', 'notes', 'pyq', 'progress'];
  const initialTab =
    resolvedSearch.tab && allowedTabs.includes(resolvedSearch.tab)
      ? (resolvedSearch.tab as any)
      : 'lectures';
  const initialVideoId = resolvedSearch.v || resolvedSearch.videoId || undefined;

  return (
    <ChapterWorkspaceView
      chapter={chapter as any}
      savedVideoIds={savedVideoIds}
      initialTab={initialTab}
      initialVideoId={initialVideoId}
      completedVideoIds={completedVideoIds}
      videoProgressMap={videoProgressMap}
      pyqVideos={pyqVideos}
    />
  );
}
