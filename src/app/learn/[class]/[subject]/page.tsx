import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/db/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { ArrowLeft } from 'lucide-react';
import { SubjectLearningContentView } from '@/components/learning/SubjectLearningContentView';

export const dynamic = 'force-dynamic';

export default async function SubjectChaptersPage({
  params,
}: {
  params: Promise<{ class: string; subject: string }>;
}) {
  const { class: classParam, subject: subjectParam } = await params;
  const classNumber = parseInt(classParam, 10);

  if (isNaN(classNumber) || classNumber < 6 || classNumber > 10) notFound();

  const user = await getCurrentUser();

  // STRICT LEARNER ACCESS CONTROL
  if (user && user.role === 'LEARNER' && user.classLevel && user.classLevel !== classNumber) {
    redirect(`/learn/${user.classLevel}?restricted=true&attempted=${classNumber}`);
  }

  const slugLower = subjectParam.toLowerCase();
  const isHindiCourseB = slugLower.includes('course-b') || slugLower === 'hin-10b' || slugLower === 'hindi-course-b';
  const slugCodeMap: Record<string, string> = {
    'kaushal-bodh': `KB-${classNumber}`,
    'kaushal-vikas': `KV-${classNumber}`,
    'arts': `ART-${classNumber}`,
    'art-education': `ART-${classNumber}`,
    'physical-education': `PE-${classNumber}`,
    'physical-education-and-well-being': `PE-${classNumber}`,
    'information-technology': `IT-${classNumber}`,
    'computer-applications': `CA-${classNumber}`,
    'artificial-intelligence': `AI-${classNumber}`,
  };
  const mappedCode = slugCodeMap[slugLower];
  const subjectSearchName = subjectParam.replace(/-/g, ' ');

  // Find subject for this specific class
  let subjectRecord = isHindiCourseB
    ? await prisma.subject.findFirst({
        where: {
          class: { classNumber },
          OR: [
            { code: { equals: `HIN-${classNumber}B`, mode: 'insensitive' } },
            { name: { contains: 'Course B', mode: 'insensitive' } },
          ],
        },
        include: {
          class: true,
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
            },
          },
        },
      })
    : await prisma.subject.findFirst({
        where: {
          class: { classNumber },
          OR: [
            ...(mappedCode ? [{ code: { equals: mappedCode, mode: 'insensitive' as const } }] : []),
            { name: { equals: subjectSearchName, mode: 'insensitive' } },
            { code: { equals: subjectParam, mode: 'insensitive' } },
            { name: { contains: subjectSearchName, mode: 'insensitive' } },
            { code: { contains: subjectParam, mode: 'insensitive' } },
          ],
        },
        include: {
          class: true,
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
            },
          },
        },
      });

  if (!subjectRecord) {
    // Fallback: search available current subjects for this class
    const fallbackClass = await prisma.class.findUnique({
      where: { classNumber },
      include: {
        subjects: {
          include: {
            chapters: { where: { syllabusStatus: 'CURRENT_2026_27' } },
          },
        },
      },
    });
    const activeSubjects = (fallbackClass?.subjects || []).filter((s) => s.chapters.length > 0);
    if (!fallbackClass || activeSubjects.length === 0) notFound();
    return (
      <div className="min-h-screen bg-[#FAF8F5] p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <Link href={`/learn/${classNumber}`} className="text-xs font-semibold text-[#2E7D32] flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Class {classNumber}
          </Link>
          <h1 className="text-xl font-bold text-[#18261E]">Please select from available subjects in Class {classNumber}:</h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeSubjects.map((s) => (
              <Link
                key={s.id}
                href={`/learn/${classNumber}/${s.code.startsWith('HIN-') && s.code.endsWith('B') ? 'hindi-course-b' : s.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                className="p-4 bg-white rounded-2xl border border-[#E2E8E0] hover:border-[#2E7D32] font-semibold text-[#18261E] text-sm transition-all"
              >
                {s.name} ({s.chapters.length} Chapters)
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const [pyqVideos, subjectOverviewVideos] = await Promise.all([
    classNumber === 10
      ? prisma.learningVideo.findMany({
          where: { subjectId: subjectRecord.id, isPyq: true, isApproved: true },
          orderBy: [{ examYear: 'desc' }, { title: 'asc' }],
        })
      : [],
    prisma.learningVideo.findMany({
      where: {
        subjectId: subjectRecord.id,
        chapterId: null,
        isPyq: false,
        mappingStatus: 'SUPPLEMENTARY',
        isApproved: true,
      },
      orderBy: { order: 'asc' },
    }),
  ]);

  // Fetch actual learner progress for this subject
  let progressPercentage = 0;
  let recentLecture = null;
  let completedVideoIds: string[] = [];

  let learnerId = user?.learnerId;
  if (!learnerId && user?.id) {
    const l = await prisma.learner.findFirst({ where: { userId: user.id } });
    learnerId = l?.id;
  }

  if (learnerId) {
    try {
      const subjectChapterIds = new Set(subjectRecord.chapters.map((c) => c.id));

      const [videoProgressRecords, lessonProgressRecords] = await Promise.all([
        prisma.learnerVideoProgress.findMany({
          where: { learnerId },
          include: {
            video: true,
          },
          orderBy: { lastWatchedAt: 'desc' },
        }),
        prisma.learningProgress.findMany({
          where: { learnerId },
          include: {
            lesson: true,
          },
          orderBy: { lastAccessedAt: 'desc' },
        }),
      ]);

      completedVideoIds = Array.from(
        new Set(
          videoProgressRecords
            .filter((r) => r.completed || r.progressPercentage >= 85)
            .flatMap((r) => [r.videoId, r.video?.youtubeVideoId].filter(Boolean) as string[])
        )
      );

      const verifiedVidSet = new Set<string>();
      subjectRecord.chapters.forEach((c) => {
        c.videos
          .filter((v) => v.mappingStatus === 'VERIFIED' && !v.isPyq)
          .forEach((v) => verifiedVidSet.add(v.youtubeVideoId));
        c.topics.forEach((t) =>
          t.videos
            .filter((v) => v.mappingStatus === 'VERIFIED' && !v.isPyq)
            .forEach((v) => verifiedVidSet.add(v.youtubeVideoId))
        );
      });
      const completedVerifiedSet = new Set(
        videoProgressRecords
          .filter(
            (vp) =>
              (vp.completed || vp.progressPercentage >= 85) &&
              vp.video?.youtubeVideoId &&
              verifiedVidSet.has(vp.video.youtubeVideoId)
          )
          .map((vp) => vp.video.youtubeVideoId)
      );
      if (verifiedVidSet.size > 0) {
        progressPercentage = Math.round((completedVerifiedSet.size / verifiedVidSet.size) * 100);
      }

      // Find recent lecture
      const recentVid = videoProgressRecords.find(
        (vp) => vp.video?.chapterId && subjectChapterIds.has(vp.video.chapterId)
      );
      if (recentVid && recentVid.video) {
        recentLecture = {
          id: recentVid.video.id,
          youtubeVideoId: recentVid.video.youtubeVideoId,
          youtubeUrl: recentVid.video.youtubeUrl || `https://www.youtube.com/watch?v=${recentVid.video.youtubeVideoId}`,
          title: recentVid.video.title,
          duration: recentVid.video.duration || '15m',
          thumbnailUrl: recentVid.video.thumbnailUrl,
          source: recentVid.video.source || 'Magnet Brains',
          lessonNumber: recentVid.video.order || 1,
          completed: recentVid.completed,
        };
      }
    } catch (e) {
      console.error('Error computing subject progress:', e);
    }
  }

  return (
    <SubjectLearningContentView
      subjectName={subjectRecord.name}
      subjectCode={subjectRecord.code}
      bookName={subjectRecord.bookName}
      currentClass={classNumber}
      chapters={subjectRecord.chapters}
      progressPercentage={progressPercentage}
      recentLecture={recentLecture}
      completedVideoIds={completedVideoIds}
      pyqVideos={pyqVideos}
      subjectOverviewVideos={subjectOverviewVideos}
    />
  );
}
