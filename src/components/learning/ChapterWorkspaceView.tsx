'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AITutorChat } from './AITutorChat';
import { PracticeQuestionsView } from './PracticeQuestionsView';
import { ImportantPointsView } from './ImportantPointsView';
import { ReportVideoModal } from './ReportVideoModal';
import { UnifiedYouTubePlayer } from './UnifiedYouTubePlayer';
import { toggleSaveVideoAction, trackVideoProgressAction } from '@/actions/learning';
import { partitionChapterVideos, getCanonicalSubjectSlug, getCanonicalYtId } from '@/lib/learning/video-filters';
import { buildAskSetuHref, saveActiveLearningContext } from '@/lib/ai/active-context';
import { PracticeQuestionContext } from '@/lib/ai/types';
import {
  LayoutGrid,
  PlayCircle,
  HelpCircle,
  MessageSquare,
  Sparkles,
  FileText,
  BarChart2,
  ArrowLeft,
  BookOpen,
  Clock,
  Bookmark,
  Share2,
  Printer,
  Flag,
  ChevronRight,
  CheckCircle2,
  Check,
  Tv,
  Target,
  Play,
  RotateCcw,
  Compass,
  Folder,
} from 'lucide-react';

export type WorkspaceTab =
  | 'overview'
  | 'lectures'
  | 'practice'
  | 'doubt'
  | 'points'
  | 'notes'
  | 'pyq'
  | 'progress';

interface ChapterWorkspaceViewProps {
  chapter: {
    id: string;
    chapterNumber: number;
    title: string;
    description?: string | null;
    textbookName?: string | null;
    subjectId: string;
    subject: {
      id: string;
      name: string;
      code?: string;
      class: {
        grade?: number;
        classNumber?: number;
      };
    };
    topics: {
      id: string;
      name: string;
      order: number;
      description?: string | null;
      videos?: any[];
    }[];
    videos: any[];
    notes: any[];
    questions: any[];
    quizzes: any[];
    lessons: any[];
  };
  savedVideoIds?: string[];
  initialTab?: WorkspaceTab;
  initialVideoId?: string;
  completedVideoIds?: string[];
  videoProgressMap?: Record<string, { progressPercentage: number; lastPositionSeconds: number; completed: boolean }>;
  pyqVideos?: any[];
}

function getEmbedUrl(urlOrId: string): string {
  if (!urlOrId) return '';
  if (urlOrId.includes('youtube-nocookie.com/embed/')) {
    return urlOrId.includes('?') ? urlOrId : `${urlOrId}?rel=0&modestbranding=1`;
  }
  if (/^[a-zA-Z0-9_-]{11}$/.test(urlOrId)) {
    return `https://www.youtube-nocookie.com/embed/${urlOrId}?rel=0&modestbranding=1`;
  }
  const match = urlOrId.match(/(?:v=|youtu\.be\/|\/embed\/)([a-zA-Z0-9_-]{11})/);
  if (match && match[1]) {
    return `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0&modestbranding=1`;
  }
  return urlOrId;
}

function getSubjectGlyph(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('math')) return '√x';
  if (n.includes('sci') && !n.includes('social')) return 'Sci';
  if (n.includes('soc') || n.includes('hist') || n.includes('geo')) return 'SST';
  if (n.includes('eng')) return 'Aa';
  if (n.includes('hin')) return 'अ';
  if (n.includes('san')) return 'ॐ';
  return 'NCERT';
}

export function ChapterWorkspaceView({
  chapter,
  savedVideoIds = [],
  initialTab = 'lectures',
  initialVideoId,
  completedVideoIds: initialCompletedIds = [],
  videoProgressMap = {},
  pyqVideos = [],
}: ChapterWorkspaceViewProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [lectureSubTab, setLectureSubTab] = useState<'this_lecture' | 'points' | 'practice' | 'resources'>('this_lecture');
  const [playlistSection, setPlaylistSection] = useState<'lectures' | 'solutions' | 'supplementary'>('lectures');

  const rawVideosList =
    chapter.videos.length > 0
      ? chapter.videos
      : chapter.topics.flatMap((t) => t.videos || []);
  const { verifiedAll, verifiedLectures, verifiedSolutions, supplementary } =
    partitionChapterVideos(rawVideosList);
  const allVideos = verifiedAll;

  const initialSelected = initialVideoId
    ? [...verifiedAll, ...supplementary].find(
      (v) => v.id === initialVideoId || v.youtubeVideoId === initialVideoId || v.youtubeId === initialVideoId
    )
    : null;

  const [selectedVideo, setSelectedVideo] = useState<any>(
    initialSelected || verifiedAll.find((v) => v.isRecommended) || verifiedAll[0] || supplementary[0] || null
  );
  const [userInitiatedPlay, setUserInitiatedPlay] = useState<boolean>(Boolean(initialVideoId));
  const [savedIds, setSavedIds] = useState<string[]>(savedVideoIds);
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedIds);
  const [reportOpen, setReportOpen] = useState(false);
  const [aiPrefillPrompt, setAiPrefillPrompt] = useState('');
  const [aiPracticeContext, setAiPracticeContext] = useState<PracticeQuestionContext | undefined>(undefined);
  const playerWrapperRef = React.useRef<HTMLDivElement | null>(null);

  const classNumber =
    chapter.subject.class.grade || chapter.subject.class.classNumber || 8;
  const subjectName = chapter.subject.name;
  const subjectSlug = getCanonicalSubjectSlug({ code: chapter.subject.code, name: subjectName });
  const glyph = getSubjectGlyph(subjectName);

  useEffect(() => {
    saveActiveLearningContext({
      chapterId: chapter.id,
      subjectId: chapter.subjectId,
      videoId: selectedVideo?.id,
      mode: selectedVideo ? 'CURRENT_LECTURE' : 'ENTIRE_CHAPTER',
      backUrl: `/learn/${classNumber}/${subjectSlug}/${chapter.id}${selectedVideo?.id ? `?v=${encodeURIComponent(selectedVideo.id)}` : ''}`,
    });
  }, [chapter.id, chapter.subjectId, selectedVideo?.id, classNumber, subjectSlug]);

  const isCompleted = selectedVideo
    ? completedIds.includes(selectedVideo.id) || completedIds.includes(getCanonicalYtId(selectedVideo))
    : false;
  const setIsCompleted = (val: boolean) => {
    if (!selectedVideo) return;
    const yt = getCanonicalYtId(selectedVideo);
    setCompletedIds((prev) =>
      val
        ? Array.from(new Set([...prev, selectedVideo.id, yt].filter(Boolean)))
        : prev.filter((x) => x !== selectedVideo.id && x !== yt)
    );
    if (val) {
      trackVideoProgressAction({
        videoId: selectedVideo.id || yt,
        progressPercentage: 100,
        watchTimeSeconds: selectedVideo.durationSeconds || 600,
        lastPositionSeconds: selectedVideo.durationSeconds || 0,
        completed: true,
      }).catch(() => { });
    }
  };
  const completedCount = allVideos.filter(
    (v) => completedIds.includes(v.id) || completedIds.includes(getCanonicalYtId(v))
  ).length;
  const chapterProgressPct = allVideos.length > 0 ? Math.round((completedCount / allVideos.length) * 100) : 0;

  const selectVideoAndPlay = (video: any) => {
    setSelectedVideo(video);
    setUserInitiatedPlay(true);
    setActiveTab('lectures');
    playerWrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const isCurrentVideoSaved = selectedVideo ? savedIds.includes(selectedVideo.id) : false;

  const handleToggleSave = async (videoId: string) => {
    const isCurrentlySaved = savedIds.includes(videoId);
    setSavedIds((prev) =>
      isCurrentlySaved ? prev.filter((id) => id !== videoId) : [...prev, videoId]
    );
    try {
      await toggleSaveVideoAction(videoId);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAskAIWithPrompt = (prompt: string, practiceCtx?: PracticeQuestionContext) => {
    setAiPracticeContext(practiceCtx);
    setAiPrefillPrompt(prompt);
    setActiveTab('doubt');
  };

  const currentLectureIndex = selectedVideo
    ? allVideos.findIndex((v) => v.id === selectedVideo.id) + 1
    : 1;

  const sidebarItems: { id: WorkspaceTab; label: string; icon: any }[] = [
    { id: 'overview', label: 'Chapter Overview', icon: LayoutGrid },
    { id: 'lectures', label: 'Watch Lectures', icon: PlayCircle },
    { id: 'practice', label: 'Practice Questions', icon: Target },
    { id: 'doubt', label: 'Ask Doubt', icon: MessageSquare },
    { id: 'points', label: 'Important Points', icon: Sparkles },
    { id: 'notes', label: 'Chapter Notes', icon: FileText },
    ...(classNumber === 10 && pyqVideos.length > 0 ? [{ id: 'pyq' as WorkspaceTab, label: 'Previous Year Qs', icon: BookOpen }] : []),
    { id: 'progress', label: 'My Progress', icon: BarChart2 },
  ];

  const aiContext = {
    studentClass: classNumber,
    board: 'CBSE',
    academicSession: '2026-27',
    subjectId: chapter.subjectId,
    subject: subjectName,
    textbookEdition: 'NCERT (2026-27)',
    chapterId: chapter.id,
    chapterNumber: chapter.chapterNumber,
    chapterTitle: chapter.title,
    chapterDescription: chapter.description || undefined,
    topicTitle: selectedVideo?.topic?.name || undefined,
    lectureVideoId: selectedVideo?.id || undefined,
    youtubeVideoId: selectedVideo ? getCanonicalYtId(selectedVideo) : undefined,
    lectureTitle: selectedVideo?.title || undefined,
    lectureNumber: currentLectureIndex,
    contextMode: (selectedVideo ? 'CURRENT_LECTURE' : 'ENTIRE_CHAPTER') as 'CURRENT_LECTURE' | 'ENTIRE_CHAPTER',
    language: 'English' as const,
    practiceQuestion: aiPracticeContext,
  };

  return (
    <div className="min-h-screen bg-[#F8FAF8] pb-12 pt-4 sm:pt-6">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-5">
        {/* Breadcrumb Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#4E5C53]">
          <div className="flex items-center gap-2">
            <Link href="/" className="hover:text-[#2E7D4E]">
              Home
            </Link>
            <span>›</span>
            <Link href={`/learn/${classNumber}`} className="hover:text-[#2E7D4E]">
              Class {classNumber}
            </Link>
            <span>›</span>
            <Link
              href={`/learn/${classNumber}/${subjectSlug}`}
              className="hover:text-[#2E7D4E]"
            >
              {subjectName}
            </Link>
            <span>›</span>
            <span className="text-[#18261E] font-semibold truncate max-w-xs">
              Chapter {chapter.chapterNumber}: {chapter.title}
            </span>
          </div>

          <Link
            href={`/learn/${classNumber}/${subjectSlug}`}
            className="inline-flex items-center gap-1.5 font-semibold text-[#4E5C53] hover:text-[#18261E] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {subjectName}</span>
          </Link>
        </div>

        {/* Dedicated Chapter Header Banner (Exact Match to Screenshot) */}
        <div className="bg-white p-5 sm:p-6 rounded-[22px] border border-[#E2E8E0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            {/* Subject Glyph Square Icon */}
            <div className="w-13 h-13 sm:w-15 sm:h-15 rounded-[18px] bg-[#2E7D4E] text-white flex items-center justify-center font-bold text-2xl sm:text-3xl shrink-0 shadow-2xs">
              {glyph}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#4E5C53]">
                  Class {classNumber} • {subjectName}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EBF5EE] text-[#1B4D2F] border border-[#C8E6C9]">
                  <BookOpen className="w-3 h-3" />
                  {chapter.textbookName || 'NCERT (2026-27)'}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold text-[#18261E] tracking-tight">
                Chapter {chapter.chapterNumber}: {chapter.title}
              </h1>

              <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#4E5C53]">
                <span>{allVideos.length} Lectures</span>
                <span>|</span>
                <span>{chapter.topics.length || 4} Topics</span>
                <span>|</span>
                <span>Practice Questions</span>
                <span>|</span>
                <span>Notes</span>
              </div>
            </div>
          </div>

          {/* Right Progress and Continue Learning */}
          <div className="flex items-center gap-5 shrink-0 self-end md:self-center">
            <div className="text-right space-y-1">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-[#4E5C53]">Chapter Progress</span>
                <span className="font-bold text-[#18261E]">{chapterProgressPct}%</span>
              </div>
              <div className="w-36 sm:w-44 bg-[#E2E8E0] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#2E7D4E] h-full rounded-full transition-all duration-500"
                  style={{ width: `${chapterProgressPct}%` }}
                />
              </div>
            </div>

            <button
              onClick={() => setActiveTab('lectures')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[14px] bg-white border border-[#2E7D4E] text-[#2E7D4E] hover:bg-[#EBF5EE] font-bold text-xs transition-colors shadow-2xs cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Continue Learning</span>
            </button>
          </div>
        </div>

        {/* WORKSPACE LAYOUT (Matching Screenshot) */}
        <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6 items-start">
          {/* LEFT SUB-SIDEBAR (Sticky Chapter Nav) */}
          <aside className="lg:sticky lg:top-20 bg-white rounded-[20px] border border-[#E2E8E0] p-2.5 shadow-sm space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id !== 'doubt') setAiPrefillPrompt('');
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-[14px] text-xs font-semibold transition-all cursor-pointer ${isActive
                    ? 'bg-[#EBF5EE] text-[#2E7D4E] border-l-4 border-[#2E7D4E] font-bold shadow-2xs'
                    : 'text-[#4E5C53] hover:text-[#18261E] hover:bg-[#F4F7F4]'
                    }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#2E7D4E]' : 'text-[#4E5C53]'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* Curriculum Info pill */}
            <div className="mt-4 pt-3 border-t border-[#E2E8E0] px-3 pb-2 text-[10px] text-[#4E5C53] space-y-1">
              <span className="font-bold text-[#18261E] block">Syllabus Baseline</span>
              <div>Class {classNumber} • CBSE 2026-27</div>
              <div className="text-[#2E7D4E] font-semibold">NCERT Rationalised</div>
            </div>
          </aside>

          {/* MAIN DYNAMIC CONTENT */}
          <main className="min-w-0">
            {/* 1. WATCH LECTURES (SPLIT SCREEN MATCHING USER SCREENSHOT) */}
            {activeTab === 'lectures' && (
              <div className="grid grid-cols-1 xl:grid-cols-[1fr_390px] gap-6 items-start">
                {/* Center Column: Video Player & Lecture Meta */}
                <div className="space-y-4">
                  {selectedVideo ? (
                    <div ref={playerWrapperRef} className="bg-white rounded-[22px] border border-[#E2E8E0] overflow-hidden shadow-sm space-y-4">
                      {/* Unified YouTube Player (Poster -> Loading -> Playback + Resume + Error Fallback) */}
                      <UnifiedYouTubePlayer
                        videoId={selectedVideo.id || getCanonicalYtId(selectedVideo)}
                        youtubeIdOrUrl={getCanonicalYtId(selectedVideo) || selectedVideo.videoUrl}
                        title={selectedVideo.title}
                        duration={selectedVideo.duration}
                        resumeSeconds={
                          videoProgressMap[selectedVideo.id]?.lastPositionSeconds ||
                          videoProgressMap[getCanonicalYtId(selectedVideo)]?.lastPositionSeconds ||
                          0
                        }
                        autoPlay={userInitiatedPlay}
                        onProgress={(ev) => {
                          if (ev.completed) {
                            setCompletedIds((prev) =>
                              Array.from(new Set([...prev, ev.videoId, ev.youtubeVideoId].filter(Boolean)))
                            );
                          }
                          trackVideoProgressAction({
                            videoId: ev.videoId,
                            progressPercentage: ev.progressPercentage,
                            watchTimeSeconds: ev.watchTimeSeconds,
                            lastPositionSeconds: ev.lastPositionSeconds,
                            completed: ev.completed,
                          }).catch(() => { });
                        }}
                      />

                      {/* Video Title and Mark Complete */}
                      <div className="px-5 pb-5 space-y-3.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <h2 className="text-base sm:text-lg font-bold text-[#18261E]">
                              Lecture {currentLectureIndex}: {selectedVideo.title}
                            </h2>
                            <div className="flex items-center gap-2 text-xs text-[#4E5C53]">
                              <span>Topic: {selectedVideo.topic?.name || 'Curriculum Topic'}</span>
                              <span>|</span>
                              <span>Duration: {selectedVideo.duration || '18:24'}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <Link
                              href={buildAskSetuHref({
                                chapterId: chapter.id,
                                subjectId: chapter.subjectId,
                                videoId: selectedVideo.id,
                                mode: 'CURRENT_LECTURE',
                                backUrl: `/learn/${classNumber}/${subjectSlug}/${chapter.id}?v=${encodeURIComponent(selectedVideo.id)}`,
                              })}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] text-xs font-semibold border border-[#C8E6C9] bg-[#EBF5EE] text-[#2E7D4E] hover:bg-[#d6ecde] transition-colors"
                              title="Ask Setu about this lecture"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Ask Doubt</span>
                            </Link>

                            <button
                              onClick={() => setIsCompleted(!isCompleted)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] text-xs font-semibold border transition-all cursor-pointer ${isCompleted
                                ? 'bg-[#EBF5EE] border-[#2E7D4E] text-[#2E7D4E]'
                                : 'bg-white border-[#2E7D4E] text-[#2E7D4E] hover:bg-[#EBF5EE]'
                                }`}
                            >
                              <CheckCircle2 className="w-4 h-4 text-[#2E7D4E]" />
                              <span>{isCompleted ? 'Completed' : 'Mark as Complete'}</span>
                            </button>

                            <button
                              onClick={() => handleToggleSave(selectedVideo.id)}
                              className={`p-2 rounded-[12px] border transition-colors ${isCurrentVideoSaved
                                ? 'bg-[#EBF5EE] border-[#2E7D4E] text-[#2E7D4E]'
                                : 'bg-white border-[#E2E8E0] text-[#4E5C53] hover:text-[#18261E]'
                                }`}
                              title={isCurrentVideoSaved ? 'Saved' : 'Save Video'}
                            >
                              <Bookmark className={`w-4 h-4 ${isCurrentVideoSaved ? 'fill-[#2E7D4E]' : ''}`} />
                            </button>

                            <button
                              onClick={() => setReportOpen(true)}
                              className="p-2 rounded-[12px] border border-[#E2E8E0] bg-white text-[#4E5C53] hover:text-[#EF4444] transition-colors"
                              title="Report Video"
                            >
                              <Flag className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Lecture Sub-Tabs (Exact Match to Screenshot) */}
                        <div className="flex items-center gap-2 pt-2 border-t border-[#E2E8E0] overflow-x-auto text-xs">
                          <button
                            onClick={() => setLectureSubTab('this_lecture')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${lectureSubTab === 'this_lecture'
                              ? 'bg-[#EBF5EE] text-[#2E7D4E]'
                              : 'text-[#4E5C53] hover:text-[#18261E]'
                              }`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>This Lecture</span>
                          </button>

                          <button
                            onClick={() => setLectureSubTab('points')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${lectureSubTab === 'points'
                              ? 'bg-[#EBF5EE] text-[#2E7D4E]'
                              : 'text-[#4E5C53] hover:text-[#18261E]'
                              }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Important Points</span>
                          </button>

                          <button
                            onClick={() => setLectureSubTab('practice')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${lectureSubTab === 'practice'
                              ? 'bg-[#EBF5EE] text-[#2E7D4E]'
                              : 'text-[#4E5C53] hover:text-[#18261E]'
                              }`}
                          >
                            <Target className="w-3.5 h-3.5" />
                            <span>Practice Questions</span>
                          </button>

                          <button
                            onClick={() => setLectureSubTab('resources')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${lectureSubTab === 'resources'
                              ? 'bg-[#EBF5EE] text-[#2E7D4E]'
                              : 'text-[#4E5C53] hover:text-[#18261E]'
                              }`}
                          >
                            <Folder className="w-3.5 h-3.5" />
                            <span>Resources</span>
                          </button>
                        </div>

                        {/* Sub-tab 1: Key Highlights from this Lecture (Exact Match to Screenshot) */}
                        {lectureSubTab === 'this_lecture' && (
                          <div className="bg-[#FAF8F5] border border-[#E2E8E0] rounded-[18px] p-4 sm:p-5 flex items-center justify-between gap-4">
                            <div className="space-y-2">
                              <span className="text-xs font-bold text-[#18261E] flex items-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4 text-[#2E7D4E]" />
                                <span>Key Highlights from this Lecture</span>
                              </span>
                              <div className="space-y-1.5 text-xs text-[#334138]">
                                <div className="flex items-center gap-2">
                                  <Check className="w-3.5 h-3.5 text-[#2E7D4E] shrink-0" />
                                  <span>Fundamental concept of {chapter.title}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Check className="w-3.5 h-3.5 text-[#2E7D4E] shrink-0" />
                                  <span>Step-by-step methodology and definitions in {selectedVideo.title}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Check className="w-3.5 h-3.5 text-[#2E7D4E] shrink-0" />
                                  <span>Textbook examples and practice based on NCERT syllabus</span>
                                </div>
                              </div>
                            </div>

                            {/* Book Illustration Icon */}
                            <div className="w-16 h-16 rounded-2xl bg-white border border-[#E2E8E0] flex items-center justify-center shrink-0 text-[#2E7D4E] shadow-2xs">
                              <BookOpen className="w-8 h-8" />
                            </div>
                          </div>
                        )}

                        {lectureSubTab === 'points' && (
                          <div className="pt-2">
                            <ImportantPointsView
                              chapterId={chapter.id}
                              chapterTitle={chapter.title}
                              classNumber={classNumber}
                              subjectName={subjectName}
                              onAskAI={handleAskAIWithPrompt}
                            />
                          </div>
                        )}

                        {lectureSubTab === 'practice' && (
                          <div className="pt-2">
                            <PracticeQuestionsView
                              chapterId={chapter.id}
                              chapterTitle={chapter.title}
                              classNumber={classNumber}
                              subjectName={subjectName}
                              onAskAI={handleAskAIWithPrompt}
                            />
                          </div>
                        )}

                        {lectureSubTab === 'resources' && (
                          <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#E2E8E0] text-xs text-[#4E5C53] space-y-2">
                            <span className="font-bold text-[#18261E] block">Verified Learning Resources</span>
                            <p>Official NCERT textbook e-Book and CBSE curriculum guidelines for Chapter {chapter.chapterNumber}.</p>
                            <a
                              href="https://ncert.nic.in/textbook.php"
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-[#2E7D4E] font-semibold hover:underline"
                            >
                              <span>Open NCERT Textbook Portal</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white p-12 rounded-[22px] border border-[#E2E8E0] text-center space-y-3">
                      <Tv className="w-8 h-8 text-[#4E5C53] mx-auto opacity-50" />
                      <p className="text-sm font-semibold text-[#18261E]">No video lectures mapped for this chapter.</p>
                    </div>
                  )}

                  {/* Clean Sectioned Lecture Playlist: Lectures vs NCERT Solutions & Notes */}
                  <div className="bg-white rounded-[22px] border border-[#E2E8E0] p-5 shadow-sm space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#18261E]">
                        Chapter Learning Playlist ({allVideos.length} Verified)
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPlaylistSection('lectures')}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${playlistSection === 'lectures'
                            ? 'bg-[#2E7D4E] text-white'
                            : 'bg-[#F4F7F4] text-[#4E5C53] hover:text-[#18261E]'
                            }`}
                        >
                          Lectures ({verifiedLectures.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setPlaylistSection('solutions')}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${playlistSection === 'solutions'
                            ? 'bg-[#2E7D4E] text-white'
                            : 'bg-[#F4F7F4] text-[#4E5C53] hover:text-[#18261E]'
                            }`}
                        >
                          NCERT Solutions & Notes ({verifiedSolutions.length})
                        </button>
                        {supplementary.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setPlaylistSection('supplementary')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${playlistSection === 'supplementary'
                              ? 'bg-[#18261E] text-white'
                              : 'bg-white border border-dashed border-[#CBD5E1] text-[#4E5C53] hover:text-[#18261E]'
                              }`}
                          >
                            Optional MCQ / One-Shot ({supplementary.length})
                          </button>
                        )}
                      </div>
                    </div>

                    {(() => {
                      const activeList =
                        playlistSection === 'lectures'
                          ? verifiedLectures
                          : playlistSection === 'solutions'
                            ? verifiedSolutions
                            : supplementary;

                      if (activeList.length === 0) {
                        return (
                          <p className="text-xs text-[#4E5C53] py-4 text-center bg-[#FAF8F5] rounded-xl border border-[#E2E8E0]">
                            No verified videos in this section for Chapter {chapter.chapterNumber}.
                          </p>
                        );
                      }

                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {activeList.map((v, vIdx) => {
                            const isSelected = selectedVideo?.id === v.id || getCanonicalYtId(selectedVideo) === getCanonicalYtId(v);
                            const vDone = completedIds.includes(v.id) || completedIds.includes(getCanonicalYtId(v));
                            return (
                              <button
                                key={v.id || vIdx}
                                type="button"
                                onClick={() => selectVideoAndPlay(v)}
                                className={`card-interactive flex items-start gap-2.5 p-2.5 rounded-[12px] border text-left cursor-pointer ${isSelected
                                  ? 'bg-[#EBF5EE] border-[#2E7D4E] ring-1 ring-[#2E7D4E]/30 shadow-2xs'
                                  : vDone
                                    ? 'bg-[#F8FDF9] border-[#C8E6C9] hover:border-[#2E7D4E]/60'
                                    : 'bg-[#FAF8F5] border-[#E2E8E0] hover:bg-white hover:border-[#2E7D4E]/40'
                                  }`}
                              >
                                <span className={`w-6 h-6 rounded-md border flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5 ${isSelected
                                  ? 'bg-[#2E7D4E] text-white border-[#2E7D4E]'
                                  : 'bg-white text-[#2E7D4E] border-[#E2E8E0]'
                                  }`}>
                                  {vIdx + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <span className="text-xs font-semibold text-[#18261E] block truncate" title={v.title}>
                                    {v.title}
                                  </span>
                                  <span className="text-[10px] text-[#4E5C53] block">
                                    {v.duration || 'Full Lecture'}{vDone ? ' • Watched' : ''}
                                  </span>
                                </div>
                                {isSelected && (
                                  <span className="text-[9px] font-bold text-[#2E7D4E] bg-white px-1.5 py-0.5 rounded border border-[#2E7D4E]/30 shrink-0">
                                    Playing
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Right Docked Column: Ask Setu */}
                <div className="h-[740px] xl:sticky xl:top-20">
                  <AITutorChat
                    initialContext={aiContext}
                    prefilledPrompt={aiPrefillPrompt}
                    showFullPageLink={true}
                    className="h-full"
                  />
                </div>
              </div>
            )}

            {/* 2. CHAPTER OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="bg-white p-6 sm:p-7 rounded-[22px] border border-[#E2E8E0] shadow-sm space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-[#18261E]">Chapter Overview & Objectives</h2>
                  <p className="text-xs text-[#4E5C53] mt-1">
                    Official CBSE / NCERT curriculum breakdown and learning milestones for Chapter {chapter.chapterNumber}.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-[#FAF8F5] p-4 rounded-[16px] border border-[#E2E8E0]">
                    <span className="text-2xl font-bold text-[#18261E] block">
                      {chapter.topics.length || 4}
                    </span>
                    <span className="text-xs text-[#4E5C53]">Curriculum Topics</span>
                  </div>
                  <div className="bg-[#FAF8F5] p-4 rounded-[16px] border border-[#E2E8E0]">
                    <span className="text-2xl font-bold text-[#18261E] block">{allVideos.length}</span>
                    <span className="text-xs text-[#4E5C53]">Video Lectures</span>
                  </div>
                  <div className="bg-[#FAF8F5] p-4 rounded-[16px] border border-[#E2E8E0]">
                    <span className="text-2xl font-bold text-[#2E7D4E] block">
                      {chapter.questions.length || '10+'}
                    </span>
                    <span className="text-xs text-[#4E5C53]">Practice Questions</span>
                  </div>
                  <div className="bg-[#FAF8F5] p-4 rounded-[16px] border border-[#E2E8E0]">
                    <span className="text-2xl font-bold text-[#18261E] block">~45m</span>
                    <span className="text-xs text-[#4E5C53]">Est. Completion</span>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#E2E8E0]">
                  <span className="text-xs font-bold text-[#18261E] block">Curriculum Topics Covered</span>
                  <div className="space-y-2">
                    {chapter.topics.map((t, idx) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between p-3.5 rounded-[14px] bg-[#FAF8F5] border border-[#E2E8E0]"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-[#EBF5EE] text-[#2E7D4E] font-bold text-xs flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div>
                            <span className="text-xs font-semibold text-[#18261E] block">{t.name}</span>
                            {t.description && (
                              <span className="text-[11px] text-[#4E5C53] block">{t.description}</span>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            const related = allVideos.find((v) => v.topicId === t.id);
                            if (related) selectVideoAndPlay(related);
                            else setActiveTab('lectures');
                          }}
                          className="text-xs font-semibold text-[#2E7D4E] hover:underline shrink-0"
                        >
                          Watch Topic ›
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E2E8E0] flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setActiveTab('lectures')}
                    className="px-4 py-2.5 rounded-[12px] bg-[#2E7D4E] hover:bg-[#25663f] text-white text-xs font-semibold transition-colors"
                  >
                    Start Watching Lectures
                  </button>
                  <button
                    onClick={() => setActiveTab('practice')}
                    className="px-4 py-2.5 rounded-[12px] bg-[#FAF8F5] hover:bg-white text-[#18261E] border border-[#E2E8E0] text-xs font-semibold transition-colors"
                  >
                    Take Practice Questions
                  </button>
                </div>
              </div>
            )}

            {/* 3. PRACTICE QUESTIONS */}
            {activeTab === 'practice' && (
              <PracticeQuestionsView
                chapterId={chapter.id}
                chapterTitle={chapter.title}
                classNumber={classNumber}
                subjectName={subjectName}
                onAskAI={handleAskAIWithPrompt}
              />
            )}

            {/* 4. ASK DOUBT */}
            {activeTab === 'doubt' && (
              <div className="h-[740px]">
                <AITutorChat
                  initialContext={aiContext}
                  prefilledPrompt={aiPrefillPrompt}
                  showFullPageLink={true}
                  className="h-full"
                />
              </div>
            )}

            {/* 5. IMPORTANT POINTS */}
            {activeTab === 'points' && (
              <ImportantPointsView
                chapterId={chapter.id}
                chapterTitle={chapter.title}
                classNumber={classNumber}
                subjectName={subjectName}
                onAskAI={handleAskAIWithPrompt}
              />
            )}

            {/* 6. CHAPTER NOTES */}
            {activeTab === 'notes' && (
              <div className="bg-white p-6 sm:p-8 rounded-[22px] border border-[#E2E8E0] shadow-sm space-y-6">
                <div className="flex items-center justify-between gap-3 border-b border-[#E2E8E0] pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#18261E]">Chapter Revision Notes</h2>
                    <p className="text-xs text-[#4E5C53] mt-0.5">
                      Structured curriculum notes for NCERT Class {classNumber} {subjectName}
                    </p>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] bg-[#FAF8F5] hover:bg-white border border-[#E2E8E0] text-xs font-semibold text-[#18261E] transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Notes</span>
                  </button>
                </div>

                <div className="prose prose-sm max-w-none text-[#334138] space-y-4">
                  <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-[#E2E8E0]">
                    <h3 className="text-sm font-bold text-[#18261E] mb-1">Chapter Summary</h3>
                    <p className="text-xs text-[#4E5C53] leading-relaxed">
                      {chapter.description ||
                        `This chapter develops foundational understanding of ${chapter.title}. Concepts covered are directly tested in assessments as per CBSE guidelines.`}
                    </p>
                  </div>

                  <h3 className="text-base font-bold text-[#18261E]">Key NCERT Concepts</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#4E5C53]">
                    {chapter.topics.map((t) => (
                      <li key={t.id}>
                        <strong className="text-[#18261E]">{t.name}:</strong>{' '}
                        {t.description || `Core principles and practical problem-solving in ${chapter.title}.`}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* 6.5. CLASS 10 PREVIOUS YEAR QUESTIONS */}
            {activeTab === 'pyq' && classNumber === 10 && (
              <div className="bg-white p-6 sm:p-8 rounded-[22px] border border-[#E2E8E0] shadow-sm space-y-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2E7D4E] mb-1">
                    CBSE Class 10 Board Exam Archive
                  </span>
                  <h2 className="text-xl font-bold text-[#18261E]">
                    Previous Year Questions (PYQs) — {subjectName}
                  </h2>
                  <p className="text-xs text-[#4E5C53] mt-0.5">
                    Click any board paper or chapter-wise PYQ walkthrough to watch immediately in the workspace player.
                  </p>
                </div>

                {pyqVideos.length === 0 ? (
                  <p className="text-xs text-[#4E5C53] bg-[#FAF8F5] p-5 rounded-2xl border border-[#E2E8E0]">
                    No Previous Year Question videos found for this subject yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {pyqVideos.map((pyq: any, idx: number) => (
                      <button
                        key={pyq.id || idx}
                        type="button"
                        onClick={() => selectVideoAndPlay(pyq)}
                        className="card-interactive text-left p-4 rounded-2xl bg-[#FAF8F5] border border-[#E2E8E0] hover:border-[#2E7D4E] flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {pyq.examYear && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#EBF5EE] text-[#2E7D4E]">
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
                                Includes older syllabus Qs
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-bold text-[#18261E] block truncate">
                            {pyq.title}
                          </span>
                          <span className="text-[10px] text-[#4E5C53] block">
                            {pyq.duration || 'Solved Paper'}
                          </span>
                        </div>
                        <span className="shrink-0 px-3 py-1.5 rounded-xl bg-[#2E7D4E] text-white text-xs font-bold">
                          Watch
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 7. MY PROGRESS */}
            {activeTab === 'progress' && (
              <div className="bg-white p-6 sm:p-8 rounded-[22px] border border-[#E2E8E0] shadow-sm space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-[#18261E]">My Chapter Progress</h2>
                  <p className="text-xs text-[#4E5C53] mt-0.5">
                    Your learning milestone tracker for Chapter {chapter.chapterNumber}.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-[#FAF8F5] p-4 rounded-[16px] border border-[#E2E8E0]">
                    <span className="text-xs text-[#4E5C53] block">Lectures Watched</span>
                    <span className="text-2xl font-bold text-[#18261E] mt-1">
                      {completedCount} / {allVideos.length}
                    </span>
                    <div className="w-full bg-[#E2E8E0] h-1.5 rounded-full mt-2 overflow-hidden">
                      <div
                        className="bg-[#2E7D4E] h-full rounded-full transition-all"
                        style={{
                          width: `${chapterProgressPct}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="bg-[#FAF8F5] p-4 rounded-[16px] border border-[#E2E8E0]">
                    <span className="text-xs text-[#4E5C53] block">Practice Questions</span>
                    <span className="text-2xl font-bold text-[#2E7D4E] mt-1">Active</span>
                    <span className="text-[11px] text-[#4E5C53] block mt-2">
                      Instant scoring & attempt logging enabled
                    </span>
                  </div>

                  <div className="bg-[#FAF8F5] p-4 rounded-[16px] border border-[#E2E8E0]">
                    <span className="text-xs text-[#4E5C53] block">Syllabus Status</span>
                    <span className="text-2xl font-bold text-[#18261E] mt-1">Verified</span>
                    <span className="text-[11px] text-[#2E7D4E] block mt-2">
                      CBSE / NCERT 2026-27 Compliant
                    </span>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Report Modal */}
      {selectedVideo && (
        <ReportVideoModal
          videoId={selectedVideo.id}
          videoTitle={selectedVideo.title}
          isOpen={reportOpen}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}

