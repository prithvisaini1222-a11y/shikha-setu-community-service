'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { UnifiedYouTubePlayer } from './UnifiedYouTubePlayer';
import { buildAskSetuHref, saveActiveLearningContext } from '@/lib/ai/active-context';
import { getSubjectUniqueVerifiedVideoIds } from '@/lib/learning/video-counts';
import {
  ArrowLeft,
  BookOpen,
  Play,
  CheckCircle2,
  Clock,
  Video,
  Layers,
  ChevronDown,
  ChevronUp,
  Sparkles,
  X,
  Award,
  MessageCircle,
  FileText,
} from 'lucide-react';
import { trackVideoProgressAction } from '@/actions/learning';
import {
  isSolutionLecture,
  isVerifiedCurrentLecture,
  isSupplementaryCurrentVideo,
  isPreviousEditionItem,
  getCanonicalSubjectSlug,
} from '@/lib/learning/video-filters';

export interface LectureItem {
  id: string;
  youtubeVideoId: string;
  youtubeUrl?: string | null;
  title: string;
  duration?: string | null;
  durationSeconds?: number;
  thumbnailUrl?: string | null;
  source?: string;
  lessonNumber?: number;
  completed?: boolean;
  lectureType?: string;
  mappingStatus?: string;
  syllabusStatus?: string;
  isPyq?: boolean;
  examYear?: number | null;
  setNumber?: string | null;
  mathVariant?: string | null;
  courseVariant?: string | null;
  pyqSyllabusStatus?: string | null;
}

export interface ChapterItem {
  id: string;
  chapterNumber: number;
  title: string;
  description?: string | null;
  theme?: string | null;
  syllabusStatus?: string | null;
  textbookEdition?: string | null;
  lessons?: any[];
  videos?: any[];
  topics?: any[];
}

export interface SubjectLearningContentProps {
  subjectName: string;
  subjectCode: string;
  bookName?: string | null;
  currentClass: number;
  chapters: ChapterItem[];
  progressPercentage?: number;
  recentLecture?: LectureItem | null;
  completedVideoIds?: string[];
  pyqVideos?: LectureItem[];
  subjectOverviewVideos?: LectureItem[];
  onBackToSubjects?: () => void;
}

export function SubjectLearningContentView({
  subjectName,
  subjectCode,
  bookName,
  currentClass,
  chapters = [],
  progressPercentage = 0,
  recentLecture,
  completedVideoIds = [],
  pyqVideos = [],
  subjectOverviewVideos = [],
  onBackToSubjects,
}: SubjectLearningContentProps) {
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(
    chapters[0]?.id || null
  );
  const [activeVideo, setActiveVideo] = useState<LectureItem | null>(null);
  const [completedIds, setCompletedIds] = useState<string[]>(completedVideoIds);
  const [chapterSectionTab, setChapterSectionTab] = useState<Record<string, 'lectures' | 'solutions' | 'supplementary'>>({});
  const [pyqYearFilter, setPyqYearFilter] = useState<string>('ALL');
  const [pyqVariantFilter, setPyqVariantFilter] = useState<string>('ALL');
  const playerDockRef = useRef<HTMLDivElement | null>(null);

  const canonicalSlug = getCanonicalSubjectSlug({ code: subjectCode, name: subjectName });

  useEffect(() => {
    const fallbackChapter = chapters.find((c) => c.id === expandedChapterId) || chapters[0];
    saveActiveLearningContext({
      chapterId: fallbackChapter?.id,
      videoId: activeVideo?.id,
      mode: activeVideo ? 'CURRENT_LECTURE' : 'ENTIRE_CHAPTER',
      backUrl: `/learn/${currentClass}/${canonicalSlug}`,
    });
  }, [chapters, expandedChapterId, activeVideo, currentClass, canonicalSlug]);

  const toggleChapter = (id: string) => {
    setExpandedChapterId((prev) => (prev === id ? null : id));
  };

  const handleWatchLecture = (lecture: LectureItem) => {
    setActiveVideo(lecture);
    setTimeout(() => {
      playerDockRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleMarkComplete = async (videoId: string) => {
    if (activeVideo) {
      setCompletedIds((prev) => Array.from(new Set([...prev, activeVideo.id, activeVideo.youtubeVideoId, videoId])));
    } else {
      setCompletedIds((prev) => [...prev, videoId]);
    }
    await trackVideoProgressAction({
      videoId,
      progressPercentage: 100,
      watchTimeSeconds: 600,
      completed: true,
    });
  };

  // Color styling based on subject
  const getSubjectBadgeColor = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('math')) return 'bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]';
    if (n.includes('sci')) return 'bg-[#EFF6FF] text-[#1E88E5] border-[#BFDBFE]';
    if (n.includes('soc') || n.includes('sst')) return 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]';
    if (n.includes('eng')) return 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE]';
    if (n.includes('hin')) return 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';
    if (n.includes('san')) return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
    return 'bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]';
  };

  const badgeColorClass = getSubjectBadgeColor(subjectName);

  return (
    <div className="min-h-screen bg-[#FCFBF7] text-[#18261E] pb-16 animate-fade-in">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-8">
        {/* Top Navigation: ← Back to Subjects */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              if (onBackToSubjects) {
                onBackToSubjects();
              } else if (typeof window !== 'undefined') {
                window.location.href = `/learn/${currentClass}`;
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E2E8E0] text-xs font-bold text-[#18261E] hover:bg-[#E8F5E9] hover:border-[#2E7D32] hover:text-[#2E7D32] shadow-xs transition-all cursor-pointer group active:scale-95"
            type="button"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1 text-[#2E7D32]" />
            <span>Back to Subjects</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#4E5C53]">
              Class {currentClass} • {chapters.length} Chapters • {getSubjectUniqueVerifiedVideoIds({ id: subjectCode, name: subjectName, code: subjectCode, chapters }).size} Videos
            </span>
          </div>
        </div>

        {/* Subject Header (Requirement 7) */}
        <div className="relative overflow-hidden rounded-3xl bg-white border border-[#E2E8E0] p-6 sm:p-10 shadow-xs">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${badgeColorClass}`}>
                {subjectCode}
              </span>
              <span className="text-xs font-semibold text-[#4E5C53]">
                Academic Year 2026–27
              </span>
              {bookName && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]">
                  <BookOpen className="w-3 h-3 text-[#16A34A]" /> {bookName}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#18261E] tracking-tight uppercase">
              {subjectName}
            </h1>

            <h3 className="text-lg sm:text-xl font-bold text-[#2E7D32]">
              Class {currentClass}
            </h3>

            <p className="text-xs sm:text-sm text-[#4E5C53] leading-relaxed">
              Official NCERT curriculum with conceptual Magnet Brains video lectures, revision sheets, and quizzes.
            </p>

            {/* Overall Subject Progress */}
            <div className="pt-2 max-w-md space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#18261E]">Subject Progress</span>
                <span className="font-bold text-[#2E7D32]">
                  {progressPercentage > 0 ? `${progressPercentage}% complete` : 'Not Started'}
                </span>
              </div>
              <div className="w-full bg-[#E2E8E0] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#2E7D32] h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>

            {/* Ask Setu for Subject Link */}
            <div className="pt-2">
              <Link
                href={buildAskSetuHref({
                  chapterId: (chapters.find((c) => c.id === expandedChapterId) || chapters[0])?.id,
                  mode: 'ENTIRE_CHAPTER',
                  backUrl: `/learn/${currentClass}/${canonicalSlug}`,
                })}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#25663f] text-white text-xs font-bold transition-all shadow-xs active:scale-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Ask Setu for {subjectName}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Continue Learning Card (Requirement 7 & 17: If learner has previous progress) */}
        {recentLecture && (
          <div className="relative overflow-hidden rounded-2xl bg-white border border-[#C8E6C9] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center shrink-0">
                <Play className="w-6 h-6 fill-current" />
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2E7D32] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Continue Learning
                </span>
                <h4 className="text-base font-bold text-[#18261E]">
                  {recentLecture.title}
                </h4>
                <p className="text-xs text-[#4E5C53]">
                  {subjectName} • Class {currentClass} • Lesson {recentLecture.lessonNumber || 1}
                </p>
              </div>
            </div>

            <button
              onClick={() => handleWatchLecture(recentLecture)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#256629] text-white font-bold text-xs shadow-xs transition-all active:scale-95 shrink-0"
              type="button"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Continue →</span>
            </button>
          </div>
        )}

        {/* Unified In-Page Video Player Dock (Loads & switches any clicked lecture directly inside the page) */}
        <div ref={playerDockRef}>
          {activeVideo && (
            <div className="rounded-3xl bg-white border border-[#C8E6C9] shadow-sm overflow-hidden animate-fade-in">
              <div className="px-5 py-3.5 border-b border-[#E2E8E0] bg-[#FAFBF9] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-[#2E7D32] uppercase tracking-wider block">
                    Now Playing • {subjectName} • Class {currentClass}
                    {activeVideo.isPyq ? ` • CBSE PYQ ${activeVideo.examYear || ''}` : ''}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-[#18261E] truncate">
                    {activeVideo.title}
                  </h3>
                </div>
                <button
                  onClick={() => setActiveVideo(null)}
                  className="p-1.5 rounded-lg text-[#4E5C53] hover:bg-[#E8F5E9] hover:text-[#18261E] transition-colors cursor-pointer"
                  type="button"
                  aria-label="Close player"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <UnifiedYouTubePlayer
                videoId={activeVideo.id || activeVideo.youtubeVideoId}
                youtubeIdOrUrl={activeVideo.youtubeVideoId}
                title={activeVideo.title}
                duration={activeVideo.duration}
                autoPlay={true}
                onProgress={(ev) => {
                  if (ev.completed) {
                    setCompletedIds((prev) => Array.from(new Set([...prev, ev.videoId, ev.youtubeVideoId])));
                  }
                  trackVideoProgressAction({
                    videoId: ev.videoId,
                    progressPercentage: ev.progressPercentage,
                    watchTimeSeconds: ev.watchTimeSeconds,
                    lastPositionSeconds: ev.lastPositionSeconds,
                    completed: ev.completed,
                  }).catch(() => {});
                }}
              />
              <div className="px-5 py-3 bg-white border-t border-[#E2E8E0] flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-[#4E5C53]">
                  Source: <strong className="text-[#18261E]">{activeVideo.source || 'Magnet Brains'}</strong>
                  {activeVideo.duration ? ` • ${activeVideo.duration}` : ''}
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    href={buildAskSetuHref({
                      chapterId: expandedChapterId || chapters[0]?.id,
                      videoId: activeVideo.id,
                      mode: 'CURRENT_LECTURE',
                      backUrl: `/learn/${currentClass}/${canonicalSlug}`,
                    })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#C8E6C9] bg-[#EBF5EE] hover:bg-[#d6ecde] text-[#2E7D4E] text-xs font-bold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Ask Doubt</span>
                  </Link>
                  <button
                    onClick={() => handleMarkComplete(activeVideo.id || activeVideo.youtubeVideoId)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      completedIds.includes(activeVideo.id) || completedIds.includes(activeVideo.youtubeVideoId)
                        ? 'bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9]'
                        : 'bg-[#2E7D32] hover:bg-[#256629] text-white'
                    }`}
                    type="button"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {completedIds.includes(activeVideo.id) || completedIds.includes(activeVideo.youtubeVideoId)
                        ? 'Completed'
                        : 'Mark as Completed'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Chapters & Lectures Section */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#18261E] tracking-tight">
                Chapters & Lectures
              </h2>
              <p className="text-xs text-[#4E5C53] mt-0.5">
                Strict NCERT 2026–27 verified lessons per chapter. Select any lecture to play immediately in-page.
              </p>
            </div>
            {subjectOverviewVideos.length > 0 && (
              <button
                type="button"
                onClick={() => handleWatchLecture(subjectOverviewVideos[0])}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E2E8E0] text-xs font-bold text-[#2E7D32] hover:border-[#2E7D32] transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Book Overview & Strategy</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {chapters
              .filter((ch) => ch.syllabusStatus !== 'PREVIOUS_EDITION')
              .map((chapter) => {
                const isExpanded = expandedChapterId === chapter.id;

                const rawVideos: any[] = [
                  ...(chapter.videos || []),
                  ...(chapter.topics?.flatMap((t: any) => t.videos || []) || []),
                ];

                const seenIds = new Set<string>();
                const allChapterVideos: LectureItem[] = [];

                rawVideos.forEach((v, idx) => {
                  if (v && v.youtubeVideoId && !seenIds.has(v.youtubeVideoId) && !isPreviousEditionItem(v)) {
                    seenIds.add(v.youtubeVideoId);
                    allChapterVideos.push({
                      id: v.id || `vid-${idx}`,
                      youtubeVideoId: v.youtubeVideoId,
                      youtubeUrl: v.youtubeUrl || `https://www.youtube.com/watch?v=${v.youtubeVideoId}`,
                      title: v.title,
                      duration: v.duration || '15m',
                      durationSeconds: v.durationSeconds || 900,
                      thumbnailUrl: v.thumbnailUrl || `https://i.ytimg.com/vi/${v.youtubeVideoId}/hqdefault.jpg`,
                      source: v.source || 'Magnet Brains',
                      lessonNumber: idx + 1,
                      completed: completedIds.includes(v.youtubeVideoId),
                      lectureType: v.lectureType || 'Lecture',
                      mappingStatus: v.mappingStatus || 'VERIFIED',
                      syllabusStatus: v.syllabusStatus || chapter.syllabusStatus || 'CURRENT_2026_27',
                    });
                  }
                });

                const verifiedAll = allChapterVideos.filter(isVerifiedCurrentLecture);
                const mainLectures = verifiedAll.filter((v) => !isSolutionLecture(v));
                const solutionsAndNotes = verifiedAll.filter((v) => isSolutionLecture(v));
                const supplementaryItems = allChapterVideos.filter(isSupplementaryCurrentVideo);

                const totalLecturesCount = verifiedAll.length;
                const completedCount = verifiedAll.filter((l) => completedIds.includes(l.youtubeVideoId)).length;
                const chapterProgressPct =
                  totalLecturesCount > 0 ? Math.round((completedCount / totalLecturesCount) * 100) : 0;

              return (
                <div
                  key={chapter.id}
                  className="rounded-2xl bg-white border border-[#E2E8E0] shadow-xs overflow-hidden transition-all hover:border-[#2E7D32]/40"
                >
                  {/* Chapter Header Bar */}
                  <div className="w-full p-5 sm:p-6 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <button
                      onClick={() => toggleChapter(chapter.id)}
                      className="flex items-start sm:items-center gap-4 flex-1 text-left cursor-pointer"
                      type="button"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center font-bold text-sm shrink-0">
                        {chapter.chapterNumber}
                      </div>

                      <div className="space-y-1 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-[#4E5C53] uppercase tracking-wider">
                            Chapter {chapter.chapterNumber}
                          </span>
                          {chapter.theme && (
                            <span className="text-[10px] font-medium bg-[#F4F7F4] text-[#4E5C53] px-2 py-0.5 rounded-md border border-[#E2E8E0]">
                              {chapter.theme}
                            </span>
                          )}
                        </div>

                        <h3 className="text-base sm:text-lg font-bold text-[#18261E]">
                          {chapter.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#4E5C53] pt-0.5">
                          <span className="font-semibold text-[#2E7D32]">
                            {chapterProgressPct > 0 ? `${chapterProgressPct}% complete` : 'Not Started'}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1 font-medium">
                            <Video className="w-3.5 h-3.5 text-[#1E88E5]" />
                            {totalLecturesCount} {totalLecturesCount === 1 ? 'Lecture' : 'Lectures'}
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
                      <Link
                        href={`/learn/${currentClass}/${canonicalSlug}/${chapter.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F5E9] hover:bg-[#2E7D32] text-[#2E7D32] hover:text-white font-bold text-xs transition-colors shrink-0"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Chapter Workspace</span>
                      </Link>
                      <button
                        onClick={() => toggleChapter(chapter.id)}
                        className="flex items-center gap-1 text-xs font-bold text-[#2E7D32] cursor-pointer p-1"
                        type="button"
                      >
                        <span className="hidden sm:inline">
                          {isExpanded ? 'Hide Lectures' : 'Show Lectures'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-5 h-5 text-[#4E5C53]" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-[#4E5C53]" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Clean Two-Section Chapter View: A. Lectures & B. NCERT Solutions & Notes */}
                  {isExpanded && (() => {
                    const activeSec = chapterSectionTab[chapter.id] || 'lectures';
                    const displayedItems =
                      activeSec === 'lectures'
                        ? mainLectures
                        : activeSec === 'solutions'
                          ? solutionsAndNotes
                          : supplementaryItems;

                    return (
                      <div className="border-t border-[#E2E8E0] bg-[#FAFBF9] p-5 sm:p-6 space-y-4 animate-fade-in">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setChapterSectionTab((prev) => ({ ...prev, [chapter.id]: 'lectures' }))}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                activeSec === 'lectures'
                                  ? 'bg-[#2E7D32] text-white shadow-2xs'
                                  : 'bg-white text-[#4E5C53] hover:text-[#18261E] border border-[#E2E8E0]'
                              }`}
                            >
                              Lectures ({mainLectures.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setChapterSectionTab((prev) => ({ ...prev, [chapter.id]: 'solutions' }))}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                activeSec === 'solutions'
                                  ? 'bg-[#2E7D32] text-white shadow-2xs'
                                  : 'bg-white text-[#4E5C53] hover:text-[#18261E] border border-[#E2E8E0]'
                              }`}
                            >
                              NCERT Solutions & Notes ({solutionsAndNotes.length})
                            </button>
                            {supplementaryItems.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setChapterSectionTab((prev) => ({ ...prev, [chapter.id]: 'supplementary' }))}
                                className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                                  activeSec === 'supplementary'
                                    ? 'bg-[#18261E] text-white'
                                    : 'bg-white text-[#4E5C53] hover:text-[#18261E] border border-dashed border-[#CBD5E1]'
                                }`}
                              >
                                Optional Revision / MCQ ({supplementaryItems.length})
                              </button>
                            )}
                          </div>
                          <span className="text-[11px] font-semibold text-[#2E7D32]">
                            {completedCount} of {totalLecturesCount} Verified Watched
                          </span>
                        </div>

                        {totalLecturesCount === 0 ? (
                          <div className="p-8 text-center bg-white rounded-2xl border border-[#E2E8E0] space-y-2">
                            <div className="w-10 h-10 rounded-xl bg-[#F4F7F4] text-[#4E5C53] flex items-center justify-center mx-auto">
                              <BookOpen className="w-5 h-5 text-[#2E7D32]" />
                            </div>
                            <h4 className="text-sm font-bold text-[#18261E]">
                              No verified lecture available for this chapter yet.
                            </h4>
                            <p className="text-xs text-[#4E5C53] max-w-md mx-auto">
                              This chapter follows the official CBSE/NCERT 2026–27 textbook syllabus. Unverified or unrelated videos are never shown here.
                            </p>
                          </div>
                        ) : displayedItems.length === 0 ? (
                          <div className="p-5 text-center text-xs text-[#4E5C53] bg-white rounded-xl border border-[#E2E8E0]">
                            No videos in this section. Select another section above to view available verified content.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {displayedItems.map((lecture, lIdx) => {
                              const isDone = completedIds.includes(lecture.youtubeVideoId);
                              const isActiveCard = activeVideo?.youtubeVideoId === lecture.youtubeVideoId;

                              return (
                                <button
                                  type="button"
                                  onClick={() => handleWatchLecture(lecture)}
                                  key={lecture.id || lIdx}
                                  className={`card-interactive w-full text-left rounded-xl border p-3.5 bg-white flex items-center justify-between gap-3 cursor-pointer ${
                                    isActiveCard
                                      ? 'border-[#2E7D32] ring-2 ring-[#2E7D32]/20 bg-[#F4FBF5]'
                                      : isDone
                                        ? 'border-[#C8E6C9] bg-[#F8FDF9]'
                                        : 'border-[#E2E8E0] hover:border-[#2E7D32]'
                                  }`}
                                >
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div className="relative w-20 h-14 rounded-lg overflow-hidden bg-slate-900 shrink-0">
                                      <img
                                        src={lecture.thumbnailUrl || `https://i.ytimg.com/vi/${lecture.youtubeVideoId}/hqdefault.jpg`}
                                        alt={lecture.title}
                                        className="w-full h-full object-cover"
                                      />
                                      <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                                        <Play className="w-5 h-5 text-white fill-white opacity-90" />
                                      </div>
                                      {lecture.duration && (
                                        <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[9px] font-semibold px-1 py-0.2 rounded">
                                          {lecture.duration}
                                        </span>
                                      )}
                                    </div>

                                    <div className="min-w-0 flex-1 space-y-1">
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-bold text-[#2E7D32] uppercase tracking-wider">
                                          {activeSec === 'solutions' ? 'NCERT' : 'Lesson'} {String(lIdx + 1).padStart(2, '0')}
                                        </span>
                                        {lecture.lectureType && (
                                          <span className="text-[9px] font-bold bg-[#E8F5E9] text-[#2E7D32] px-1.5 py-0.2 rounded border border-[#C8E6C9]">
                                            {lecture.lectureType}
                                          </span>
                                        )}
                                      </div>
                                      <h4 className="text-xs font-bold text-[#18261E] truncate" title={lecture.title}>
                                        {lecture.title}
                                      </h4>
                                      <span className="text-[10px] text-[#4E5C53] block">
                                        {lecture.source || 'Magnet Brains'}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="shrink-0 flex items-center gap-2">
                                    {isDone && (
                                      <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
                                    )}
                                    <span
                                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                                        isActiveCard
                                          ? 'bg-[#18261E] text-white'
                                          : 'bg-[#2E7D32] text-white'
                                      }`}
                                    >
                                      <Play className="w-3 h-3 fill-current" />
                                      <span>{isActiveCard ? 'Playing' : 'Watch'}</span>
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        </div>

        {/* Dedicated Previous Year Questions (PYQs) Section for Class 10 */}
        {currentClass === 10 && pyqVideos.length > 0 && (() => {
          const pyqYears = Array.from(
            new Set(pyqVideos.map((p) => p.examYear).filter((y): y is number => Boolean(y)))
          ).sort((a, b) => b - a);
          const hasMathVariants = pyqVideos.some((p) => p.mathVariant && p.mathVariant !== 'Combined');
          const filteredPyqs = pyqVideos.filter((p) => {
            if (pyqYearFilter !== 'ALL' && String(p.examYear || '') !== pyqYearFilter) return false;
            if (pyqVariantFilter !== 'ALL' && p.mathVariant !== pyqVariantFilter) return false;
            return true;
          });

          return (
            <div className="rounded-3xl bg-white border border-[#E2E8E0] p-6 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2E7D32] mb-1">
                    <FileText className="w-3.5 h-3.5" /> CBSE Class 10 Board Exam Archive
                  </span>
                  <h2 className="text-xl font-extrabold text-[#18261E]">
                    Previous Year Questions (PYQs) — {subjectName} ({pyqVideos.length})
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={pyqYearFilter}
                    onChange={(e) => setPyqYearFilter(e.target.value)}
                    aria-label="Filter PYQ by year"
                    className="text-xs font-semibold bg-[#FAFBF9] border border-[#E2E8E0] rounded-xl px-3 py-1.5 text-[#18261E]"
                  >
                    <option value="ALL">All Years</option>
                    {pyqYears.map((yr) => (
                      <option key={yr} value={String(yr)}>{yr}</option>
                    ))}
                  </select>
                  {hasMathVariants && (
                    <select
                      value={pyqVariantFilter}
                      onChange={(e) => setPyqVariantFilter(e.target.value)}
                      aria-label="Filter Math PYQ by Standard or Basic"
                      className="text-xs font-semibold bg-[#FAFBF9] border border-[#E2E8E0] rounded-xl px-3 py-1.5 text-[#18261E]"
                    >
                      <option value="ALL">Standard & Basic</option>
                      <option value="Standard">Standard Only</option>
                      <option value="Basic">Basic Only</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredPyqs.map((pyq, idx) => (
                  <button
                    key={pyq.id || idx}
                    type="button"
                    onClick={() => handleWatchLecture({ ...pyq, isPyq: true })}
                    className={`card-interactive w-full text-left rounded-xl border p-3.5 flex items-center justify-between gap-3 cursor-pointer ${
                      activeVideo?.youtubeVideoId === pyq.youtubeVideoId
                        ? 'border-[#2E7D32] ring-2 ring-[#2E7D32]/20 bg-[#F4FBF5]'
                        : 'border-[#E2E8E0] bg-[#FAFBF9] hover:border-[#2E7D32]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {pyq.examYear && (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#E8F5E9] text-[#2E7D32]">
                            {pyq.examYear}
                          </span>
                        )}
                        {pyq.setNumber && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-[#E2E8E0] text-[#4E5C53]">
                            {pyq.setNumber}
                          </span>
                        )}
                        {pyq.mathVariant && pyq.mathVariant !== 'Combined' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8]">
                            {pyq.mathVariant}
                          </span>
                        )}
                        {pyq.pyqSyllabusStatus === 'CONTAINS_OLD_SYLLABUS_QUESTIONS' && (
                          <span className="text-[9px] font-semibold px-2 py-0.5 rounded bg-[#FEF3C7] text-[#B45309]">
                            May include pre-rationalised syllabus Qs
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-[#18261E] truncate">{pyq.title}</h4>
                      <span className="text-[10px] text-[#4E5C53] block">
                        {pyq.duration || 'Solved Paper'} • Magnet Brains
                      </span>
                    </div>
                    <span className="shrink-0 px-3 py-1.5 rounded-lg bg-[#2E7D32] text-white text-xs font-bold flex items-center gap-1">
                      <Play className="w-3 h-3 fill-current" />
                      <span>Solve</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
