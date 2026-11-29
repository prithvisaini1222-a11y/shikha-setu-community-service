'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Play,
  CheckCircle2,
  Clock,
  Layers,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Search,
  Calculator,
  Atom,
  Globe2,
  Languages,
  Scroll,
  Cpu,
  X,
  MessageCircle,
  HelpCircle,
  AlertCircle,
  ShieldCheck,
  Check,
  Bookmark,
  BookMarked,
  Filter,
  Wrench,
  Palette,
  HeartPulse,
} from 'lucide-react';
import { UnifiedYouTubePlayer } from './UnifiedYouTubePlayer';
import { trackVideoProgressAction } from '@/actions/learning';
import { isVerifiedCurrentLecture } from '@/lib/learning/video-filters';
import {
  getClassUniqueVerifiedVideoIds,
  getSubjectUniqueVerifiedVideoIds,
  normalizeSubjectGroup,
  SubjectGroupType,
} from '@/lib/learning/video-counts';

export interface SyllabusVideo {
  id: string;
  youtubeVideoId: string;
  youtubeUrl?: string | null;
  title: string;
  duration?: string | null;
  durationSeconds?: number;
  thumbnailUrl?: string | null;
  source?: string;
  mappingStatus?: string | null;
  syllabusStatus?: string | null;
  lectureType?: string | null;
  isPyq?: boolean | null;
  isApproved?: boolean;
}

export interface SyllabusLesson {
  id: string;
  lessonNumber: number;
  title: string;
  duration?: string | null;
  completed?: boolean;
}

export interface SyllabusTopic {
  id: string;
  name?: string;
  title?: string;
  order?: number;
  videos?: SyllabusVideo[];
}

export interface SyllabusChapter {
  id: string;
  chapterNumber: number;
  title: string;
  description?: string | null;
  theme?: string | null;
  textbookName?: string | null;
  textbookEdition?: string | null;
  academicSession?: string | null;
  syllabusStatus?: string | null;
  questionCount?: number;
  noteCount?: number;
  lessons?: SyllabusLesson[];
  videos?: SyllabusVideo[];
  topics?: SyllabusTopic[];
}

export interface SyllabusSubject {
  id: string;
  name: string;
  code: string;
  subjectGroup?: SubjectGroupType | string;
  isMandatory?: boolean | null;
  isOptional?: boolean | null;
  verifiedVideoCount?: number;
  bookName?: string | null;
  description?: string | null;
  chapters?: SyllabusChapter[];
  color?: string | null;
}

interface ClassSyllabusViewProps {
  currentClass: number;
  studentName?: string;
  userRole?: string;
  enrolledClass?: number;
  isAdmin?: boolean;
  isLearner?: boolean;
  restrictedNotice?: { attempted: number } | null;
  subjects: SyllabusSubject[];
  totalUniqueVideos?: number;
  completedVideoIds?: string[];
  progressMap?: Record<string, number>;
}

export function ClassSyllabusView({
  currentClass,
  studentName = 'Learner',
  userRole,
  enrolledClass,
  isAdmin = false,
  isLearner = false,
  restrictedNotice = null,
  subjects = [],
  totalUniqueVideos,
  completedVideoIds = [],
  progressMap = {},
}: ClassSyllabusViewProps) {
  const router = useRouter();

  // Tab & Filter States
  // 'all' represents viewing all subjects, or a specific subject ID
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects[0]?.id || ''
  );
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  const [selectedPartFilter, setSelectedPartFilter] = useState<'all' | 'part1' | 'part2'>('all');
  const [activeVideo, setActiveVideo] = useState<{
    video: SyllabusVideo;
    subjectName: string;
    chapterTitle: string;
  } | null>(null);

  // Horizontal scroll container ref & indicator state
  const tabScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Debounce search query by 250ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Check tab scroll positions
  const updateScrollButtons = () => {
    if (!tabScrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = tabScrollRef.current;
    setCanScrollLeft(scrollLeft > 5);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 5);
  };

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener('resize', updateScrollButtons);
    return () => window.removeEventListener('resize', updateScrollButtons);
  }, [subjects]);

  const handleTabScroll = (direction: 'left' | 'right') => {
    if (!tabScrollRef.current) return;
    const offset = direction === 'left' ? -240 : 240;
    tabScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    setTimeout(updateScrollButtons, 300);
  };

  const activeSubject = useMemo(() => {
    if (selectedSubjectId === 'all') return null;
    return subjects.find((s) => s.id === selectedSubjectId) || subjects[0] || null;
  }, [subjects, selectedSubjectId]);

  const getSubjectIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('math')) return <Calculator className="w-4 h-4" />;
    if (n.includes('sci') && !n.includes('social')) return <Atom className="w-4 h-4" />;
    if (n.includes('soc') || n.includes('sst')) return <Globe2 className="w-4 h-4" />;
    if (n.includes('eng')) return <BookOpen className="w-4 h-4" />;
    if (n.includes('hin')) return <Languages className="w-4 h-4" />;
    if (n.includes('san')) return <Scroll className="w-4 h-4" />;
    if (n.includes('kaushal')) return <Wrench className="w-4 h-4" />;
    if (n.includes('art')) return <Palette className="w-4 h-4" />;
    if (n.includes('physical')) return <HeartPulse className="w-4 h-4" />;
    if (n.includes('comp') || n.includes('information') || n.includes('artificial')) return <Cpu className="w-4 h-4" />;
    return <BookOpen className="w-4 h-4" />;
  };

  const toggleChapter = (id: string) => {
    setExpandedChapterId((prev) => (prev === id ? null : id));
  };

  // Check if subject has multi-part chapters (e.g. Ganita Prakash Part I & II)
  const availableParts = useMemo(() => {
    if (!activeSubject?.chapters) return [];
    const parts = new Set<string>();
    activeSubject.chapters.forEach((ch) => {
      if (ch.theme && ch.theme.toLowerCase().includes('part')) {
        parts.add(ch.theme);
      } else if (ch.textbookName && ch.textbookName.toLowerCase().includes('part')) {
        const match = ch.textbookName.match(/part\s*(i+|1|2)/i);
        if (match) parts.add(match[0].toUpperCase());
      }
    });
    return Array.from(parts);
  }, [activeSubject]);

  const academicSubjects = useMemo(
    () => subjects.filter((s) => normalizeSubjectGroup(s) === 'ACADEMIC'),
    [subjects]
  );

  const skillSubjects = useMemo(
    () => subjects.filter((s) => normalizeSubjectGroup(s) !== 'ACADEMIC'),
    [subjects]
  );

  const subjectVideoCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of subjects) {
      map[s.id] =
        typeof s.verifiedVideoCount === 'number'
          ? s.verifiedVideoCount
          : getSubjectUniqueVerifiedVideoIds(s).size;
    }
    return map;
  }, [subjects]);

  // Aggregate total statistics (strictly deduplicated unique verified YouTube video IDs)
  const totalChaptersCount = useMemo(() => {
    return subjects.reduce((acc, s) => acc + (s.chapters?.length || 0), 0);
  }, [subjects]);

  const totalVideosCount = useMemo(() => {
    if (typeof totalUniqueVideos === 'number') return totalUniqueVideos;
    return getClassUniqueVerifiedVideoIds(subjects).size;
  }, [subjects, totalUniqueVideos]);

  // Overall student progress calculation
  const overallProgressPercentage = useMemo(() => {
    const keys = Object.keys(progressMap);
    if (keys.length === 0) return 0;
    const sum = keys.reduce((acc, k) => acc + (progressMap[k] || 0), 0);
    return Math.round(sum / keys.length);
  }, [progressMap]);

  // Filtered Chapters based on selected subject, search query, and part filter
  const displayedChaptersWithSubject = useMemo(() => {
    const q = debouncedQuery.toLowerCase();
    const result: Array<{ chapter: SyllabusChapter; subject: SyllabusSubject }> = [];

    const targetSubjects = activeSubject ? [activeSubject] : subjects;

    for (const sub of targetSubjects) {
      for (const ch of sub.chapters || []) {
        // Part filter (avoid substring bug where 'part ii'.includes('part i'))
        if (selectedPartFilter !== 'all' && activeSubject) {
          const chTheme = (ch.theme || ch.textbookName || '').toLowerCase();
          if (selectedPartFilter === 'part1' && !/\bpart\s*(?:i|1)\b(?!i)/i.test(chTheme)) {
            continue;
          }
          if (selectedPartFilter === 'part2' && !/\bpart\s*(?:ii|2)\b/i.test(chTheme)) {
            continue;
          }
        }

        // Search matching
        if (!q) {
          result.push({ chapter: ch, subject: sub });
          continue;
        }

        const matchTitle = ch.title.toLowerCase().includes(q);
        const matchNumber = `chapter ${ch.chapterNumber}`.includes(q) || `ch ${ch.chapterNumber}`.includes(q);
        const matchTextbook = (ch.textbookName || sub.bookName || '').toLowerCase().includes(q);
        const matchSubject = sub.name.toLowerCase().includes(q) || sub.code.toLowerCase().includes(q);
        const matchTopic = ch.topics?.some((t) =>
          (t.title || t.name || '').toLowerCase().includes(q)
        );
        const matchVideo = ch.videos?.some((v) => v.title.toLowerCase().includes(q));

        if (matchTitle || matchNumber || matchTextbook || matchSubject || matchTopic || matchVideo) {
          result.push({ chapter: ch, subject: sub });
        }
      }
    }

    return result;
  }, [subjects, activeSubject, debouncedQuery, selectedPartFilter]);

  // Helper to format subject slug for routing
  const getSubjectSlug = (sub: SyllabusSubject) => {
    const code = (sub.code || '').toUpperCase();
    if (code === 'HIN-10B') return 'hindi-course-b';
    return sub.code ? sub.code.toLowerCase() : sub.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#18261E] py-6 sm:py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* 0. Access Restriction Alert Banner (If Learner was redirected) */}
        {restrictedNotice && (
          <div className="bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] p-4 sm:p-5 rounded-2xl flex items-start gap-3.5 shadow-2xs animate-fade-in">
            <AlertCircle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm leading-relaxed">
              <span className="font-bold text-[#78350F]">
                Access Scoped to Your Enrolled Grade:
              </span>{' '}
              You were redirected from Class {restrictedNotice.attempted}. As an enrolled student in Class {currentClass}, your learning content, practice questions, and AI tutor are tailored to your 2026–27 CBSE/NCERT curriculum.
            </div>
          </div>
        )}

        {/* 1. Header: Class Title & Academic Context */}
        <div className="bg-white rounded-3xl border border-[#E2E8E0] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                {/* Learner vs Admin Badging */}
                {isLearner ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9]">
                    <GraduationCap className="w-3.5 h-3.5" />
                    Your Class: Class {currentClass}
                  </span>
                ) : isAdmin ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Admin Curriculum Inspector
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#F4F7F4] text-[#2E7D32] border border-[#E2E8E0]">
                    <BookOpen className="w-3.5 h-3.5" />
                    Class {currentClass} Curriculum Preview
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FAF8F5] text-[#4E5C53] border border-[#E2E8E0]">
                  <Sparkles className="w-3.5 h-3.5 text-[#2E7D32]" />
                  CBSE / NCERT 2026–27
                </span>

                <span className="text-xs text-[#75847A]">
                  Official National Curriculum Baseline
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#18261E] tracking-tight">
                Class {currentClass} Academic Curriculum
              </h1>

              <p className="text-xs sm:text-sm text-[#4E5C53] leading-relaxed">
                Comprehensive NCERT 2026–27 syllabus with verified textbooks, chapter breakdowns, conceptual video lectures, practice questions, and chapter-wise AI tutor support.
              </p>
            </div>

            {/* Quick Class Switcher (ADMIN ONLY) */}
            {isAdmin && (
              <div className="bg-[#FAFBF9] p-2 rounded-2xl border border-[#E2E8E0] shrink-0 self-start sm:self-auto space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-bold text-[#4E5C53] uppercase tracking-wider">
                    Admin Preview:
                  </span>
                  <span className="text-[10px] text-[#75847A]">Grades 6–10</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[6, 7, 8, 9, 10].map((num) => {
                    const isCurrent = num === currentClass;
                    return (
                      <Link
                        key={num}
                        href={`/learn/${num}`}
                        className={`w-8 h-8 rounded-xl text-xs font-bold flex items-center justify-center transition-all ${
                          isCurrent
                            ? 'bg-[#2E7D32] text-white shadow-xs'
                            : 'text-[#4E5C53] hover:text-[#18261E] hover:bg-white border border-transparent hover:border-[#E2E8E0]'
                        }`}
                      >
                        {num}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#E2E8E0]">
            <div className="p-3 bg-[#FAFBF9] rounded-xl border border-[#E2E8E0]">
              <span className="text-[11px] font-semibold text-[#75847A] block">Subjects</span>
              <span className="text-base sm:text-lg font-bold text-[#18261E]">
                {academicSubjects.length} Core{skillSubjects.length > 0 ? ` · ${skillSubjects.length} Skill` : ''}
              </span>
            </div>
            <div className="p-3 bg-[#FAFBF9] rounded-xl border border-[#E2E8E0]">
              <span className="text-[11px] font-semibold text-[#75847A] block">Chapters</span>
              <span className="text-base sm:text-lg font-bold text-[#18261E]">
                {totalChaptersCount} Verified
              </span>
            </div>
            <div className="p-3 bg-[#FAFBF9] rounded-xl border border-[#E2E8E0]">
              <span className="text-[11px] font-semibold text-[#75847A] block">Unique Videos</span>
              <span className="text-base sm:text-lg font-bold text-[#18261E]">
                {totalVideosCount} Verified
              </span>
            </div>
            <div className="p-3 bg-[#FAFBF9] rounded-xl border border-[#E2E8E0]">
              <span className="text-[11px] font-semibold text-[#75847A] block">Overall Progress</span>
              <span className="text-base sm:text-lg font-bold text-[#2E7D32]">
                {overallProgressPercentage}% Complete
              </span>
            </div>
          </div>

          {/* Live Subject-Aware Search Bar */}
          <div className="pt-1">
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#75847A]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeSubject
                    ? `Search ${activeSubject.name} chapters or topics (e.g. Fractions, Cell, Force, Poems)...`
                    : 'Search across all Class subjects, chapters, or topics...'
                }
                className="w-full pl-10 pr-10 py-3 rounded-2xl bg-[#FAFBF9] border border-[#E2E8E0] text-xs sm:text-sm text-[#18261E] placeholder:text-[#75847A] focus:outline-none focus:border-[#2E7D32] focus:bg-white focus:ring-2 focus:ring-[#2E7D32]/10 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#75847A] hover:text-[#18261E] p-1 rounded-md"
                  type="button"
                  title="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 2. Subjects Horizontal Navigation Tabs: 1. Main Academic Subjects & 2. Skill & Additional Subjects */}
        <div className="space-y-2.5">
          <div className="relative group">
            {/* Left Scroll Button */}
            {canScrollLeft && (
              <button
                onClick={() => handleTabScroll('left')}
                className="absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-[#E2E8E0] text-[#18261E] shadow-md flex items-center justify-center hover:bg-[#FAF8F5] transition-all cursor-pointer"
                type="button"
                aria-label="Scroll subjects left"
              >
                <ChevronLeft className="w-4 h-4 text-[#2E7D32]" />
              </button>
            )}

            {/* Right Scroll Button */}
            {canScrollRight && (
              <button
                onClick={() => handleTabScroll('right')}
                className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-[#E2E8E0] text-[#18261E] shadow-md flex items-center justify-center hover:bg-[#FAF8F5] transition-all cursor-pointer"
                type="button"
                aria-label="Scroll subjects right"
              >
                <ChevronRight className="w-4 h-4 text-[#2E7D32]" />
              </button>
            )}

            <div
              ref={tabScrollRef}
              onScroll={updateScrollButtons}
              className="bg-white rounded-2xl border border-[#E2E8E0] p-2 shadow-xs overflow-x-auto scrollbar-none scroll-smooth"
              role="tablist"
              aria-label="Main Academic Subjects"
            >
              <div className="flex items-center gap-2 min-w-max px-1">
                {/* All Subjects Tab — Total Unique Verified Videos */}
                <button
                  onClick={() => {
                    setSelectedSubjectId('all');
                    setSelectedPartFilter('all');
                  }}
                  role="tab"
                  aria-selected={selectedSubjectId === 'all'}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedSubjectId === 'all'
                      ? 'bg-[#2E7D32] text-white shadow-xs'
                      : 'text-[#4E5C53] hover:bg-[#F8FAF8] hover:text-[#18261E] border border-transparent'
                  }`}
                  type="button"
                >
                  <Layers className="w-4 h-4" />
                  <span>All Subjects</span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      selectedSubjectId === 'all'
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F4F7F4] text-[#4E5C53]'
                    }`}
                  >
                    {totalVideosCount} Videos
                  </span>
                </button>

                {/* Main Academic Subject Tabs */}
                {academicSubjects.map((s) => {
                  const isSelected = s.id === selectedSubjectId;
                  const videoCount = subjectVideoCountMap[s.id] ?? 0;
                  const progress = progressMap[s.name] || 0;

                  return (
                    <button
                      key={s.id}
                      onClick={() => {
                        setSelectedSubjectId(s.id);
                        setSelectedPartFilter('all');
                        setExpandedChapterId(null);
                      }}
                      role="tab"
                      aria-selected={isSelected}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#2E7D32] text-white shadow-xs'
                          : 'text-[#4E5C53] hover:bg-[#F8FAF8] hover:text-[#18261E] border border-transparent'
                      }`}
                      type="button"
                    >
                      <span className={isSelected ? 'text-white' : 'text-[#2E7D32]'}>
                        {getSubjectIcon(s.name)}
                      </span>
                      <span>{s.name}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-[#F4F7F4] text-[#4E5C53]'
                        }`}
                      >
                        {videoCount} Videos
                      </span>
                      {progress > 0 && (
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isSelected ? 'bg-white' : 'bg-[#2E7D32]'
                          }`}
                          title={`${progress}% completed`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2b. Skill & Additional Subjects (Kaushal Bodh, Art Education, Physical Education, Kaushal Vikas / Electives) */}
          {skillSubjects.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E2E8E0] px-3 py-2.5 shadow-2xs flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-[#4E5C53] uppercase tracking-wider px-1.5 shrink-0">
                Skill &amp; Additional Subjects:
              </span>
              {skillSubjects.map((s) => {
                const isSelected = s.id === selectedSubjectId;
                const vCount = subjectVideoCountMap[s.id] ?? 0;
                const chCount = s.chapters?.length || 0;
                const isOpt = normalizeSubjectGroup(s) === 'OPTIONAL_ELECTIVE';

                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelectedSubjectId(s.id);
                      setSelectedPartFilter('all');
                      setExpandedChapterId(null);
                    }}
                    type="button"
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                        : 'bg-[#FAFBF9] text-[#25352B] border-[#E2E8E0] hover:border-[#4F9D69]'
                    }`}
                  >
                    <span>{s.name}</span>
                    {isOpt && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-[#EFF6FF] text-[#1D4ED8]'
                        }`}
                      >
                        Optional
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-white border border-[#E2E8E0] text-[#4E5C53]'
                      }`}
                    >
                      {vCount > 0 ? `${vCount} Videos` : `${chCount} Units`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Selected Subject Header & Part Filter */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8E0] pb-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-bold text-[#18261E]">
                  {activeSubject ? activeSubject.name : 'All Enrolled Subjects'}
                </h2>
                {activeSubject?.code && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-white border border-[#E2E8E0] text-[#4E5C53]">
                    {activeSubject.code}
                  </span>
                )}
                {activeSubject?.bookName && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#166534] bg-[#EEF7F0] border border-[#C8E6C9] px-2.5 py-0.5 rounded-md">
                    <BookOpen className="w-3 h-3 text-[#2E7D32]" />
                    {activeSubject.bookName}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#4E5C53]">
                {activeSubject?.description ||
                  `Curriculum breakdown for Class ${currentClass} aligned with official NCERT 2026–27.`}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {/* Part I / Part II Filter (if multi-part subject like Class 8 Math Ganita Prakash) */}
              {availableParts.length > 0 && (
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#E2E8E0]">
                  <span className="text-[10px] font-bold text-[#75847A] px-2 uppercase">Parts:</span>
                  <button
                    onClick={() => setSelectedPartFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      selectedPartFilter === 'all'
                        ? 'bg-[#2E7D32] text-white'
                        : 'text-[#4E5C53] hover:text-[#18261E]'
                    }`}
                    type="button"
                  >
                    All
                  </button>
                  <button
                    onClick={() => setSelectedPartFilter('part1')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      selectedPartFilter === 'part1'
                        ? 'bg-[#2E7D32] text-white'
                        : 'text-[#4E5C53] hover:text-[#18261E]'
                    }`}
                    type="button"
                  >
                    Part I
                  </button>
                  <button
                    onClick={() => setSelectedPartFilter('part2')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      selectedPartFilter === 'part2'
                        ? 'bg-[#2E7D32] text-white'
                        : 'text-[#4E5C53] hover:text-[#18261E]'
                    }`}
                    type="button"
                  >
                    Part II
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#4E5C53] bg-white px-3 py-1.5 rounded-xl border border-[#E2E8E0]">
                  {displayedChaptersWithSubject.length} Chapters
                </span>
                <span className="text-xs font-semibold text-[#2E7D32] bg-[#EEF7F0] px-3 py-1.5 rounded-xl border border-[#C8E6C9]">
                  {activeSubject ? (subjectVideoCountMap[activeSubject.id] ?? 0) : totalVideosCount} Videos
                </span>
              </div>
            </div>
          </div>

          {/* 4. Structured Chapters List */}
          <div className="space-y-4">
            {displayedChaptersWithSubject.map(({ chapter, subject }) => {
              const isExpanded = expandedChapterId === chapter.id;

              // Aggregate and deduplicate lectures
              const allVideos: SyllabusVideo[] = [
                ...(chapter.videos || []),
                ...(chapter.topics?.flatMap((t) => t.videos || []) || []),
              ];

              const seen = new Set<string>();
              const uniqueVideos: SyllabusVideo[] = [];
              allVideos.forEach((v) => {
                if (v && v.youtubeVideoId && !seen.has(v.youtubeVideoId)) {
                  seen.add(v.youtubeVideoId);
                  uniqueVideos.push(v);
                }
              });

              const verifiedOnlyVideos = uniqueVideos.filter((v) => isVerifiedCurrentLecture(v));
              const topicCount = chapter.topics?.length || 0;
              const videoCount = verifiedOnlyVideos.length;
              const completedCount = verifiedOnlyVideos.filter((v) =>
                completedVideoIds.includes(v.youtubeVideoId)
              ).length;
              const isChapterComplete =
                videoCount > 0 && completedCount === videoCount;
              const chapterProgressPercent =
                videoCount > 0 ? Math.round((completedCount / videoCount) * 100) : 0;

              const subjectSlug = getSubjectSlug(subject);
              const workspaceHref = `/learn/${currentClass}/${subjectSlug}/${chapter.id}`;

              return (
                <div
                  key={chapter.id}
                  className={`group bg-white rounded-3xl border transition-all duration-200 overflow-hidden ${
                    isExpanded
                      ? 'border-[#2E7D32]/40 shadow-sm'
                      : 'border-[#E2E8E0] hover:border-[#2E7D32]/40 hover:shadow-xs'
                  }`}
                >
                  {/* Card Header & Content */}
                  <div className="p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      {/* Left: Chapter Number, Badge, Title & Details */}
                      <div className="flex items-start gap-4 min-w-0">
                        <div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 transition-transform group-hover:scale-105 ${
                            isChapterComplete
                              ? 'bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9]'
                              : 'bg-[#EEF7F0] text-[#166534] border border-[#C8E6C9]'
                          }`}
                        >
                          {isChapterComplete ? (
                            <CheckCircle2 className="w-6 h-6 text-[#2E7D32]" />
                          ) : (
                            <span>{String(chapter.chapterNumber).padStart(2, '0')}</span>
                          )}
                        </div>

                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[#75847A] uppercase tracking-wider">
                              Chapter {chapter.chapterNumber}
                            </span>

                            {selectedSubjectId === 'all' && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#F4F7F4] text-[#2E7D32]">
                                {subject.name}
                              </span>
                            )}

                            {chapter.textbookName && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#FAF8F5] text-[#4E5C53] border border-[#E2E8E0]">
                                <BookOpen className="w-3 h-3 text-[#2E7D32]" />
                                {chapter.textbookName}
                              </span>
                            )}

                            {chapter.theme && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                                {chapter.theme}
                              </span>
                            )}

                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9]">
                              NCERT 2026–27
                            </span>

                            {isChapterComplete && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#2E7D32]">
                                <CheckCircle2 className="w-3 h-3 text-[#2E7D32]" />
                                Completed
                              </span>
                            )}
                          </div>

                          <h3 className="text-base sm:text-lg font-bold text-[#18261E] group-hover:text-[#2E7D32] transition-colors">
                            {chapter.title}
                          </h3>

                          {chapter.description && (
                            <p className="text-xs text-[#4E5C53] leading-relaxed line-clamp-2">
                              {chapter.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right: Quick Action CTAs */}
                      <div className="flex items-center gap-2.5 sm:self-center shrink-0">
                        {/* Primary CTA: Dedicated Chapter Workspace */}
                        <Link
                          href={workspaceHref}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer"
                        >
                          <span>Open Chapter Workspace</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>

                        {/* Secondary Toggle: In-page Preview */}
                        <button
                          onClick={() => toggleChapter(chapter.id)}
                          className="p-2.5 rounded-xl border border-[#E2E8E0] text-[#4E5C53] hover:text-[#18261E] hover:bg-[#FAFBF9] transition-colors cursor-pointer"
                          type="button"
                          title={isExpanded ? 'Collapse preview' : 'Preview topics & lectures'}
                          aria-expanded={isExpanded}
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-[#2E7D32]" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Meta Badges & Progress Bar */}
                    <div className="pt-3 border-t border-[#F0F2F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAFBF9] border border-[#E2E8E0] text-[#4E5C53]">
                          <Layers className="w-3 h-3 text-[#2E7D32]" />
                          {topicCount} Topics
                        </span>

                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAFBF9] border border-[#E2E8E0] text-[#4E5C53]">
                          <Play className="w-3 h-3 text-[#2E7D32]" />
                          {videoCount} {videoCount === 1 ? 'Video' : 'Videos'}
                        </span>

                        <Link
                          href={`/learner/practice?subjectId=${encodeURIComponent(subject.id)}&chapterId=${encodeURIComponent(chapter.id)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAFBF9] border border-[#E2E8E0] text-[#4E5C53] hover:border-[#2E7D32] hover:text-[#2E7D32] transition-colors"
                        >
                          <HelpCircle className="w-3 h-3 text-[#2E7D32]" />
                          Practice Questions{chapter.questionCount ? ` (${chapter.questionCount})` : ''}
                        </Link>

                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF7F0] border border-[#C8E6C9] text-[#166534] font-medium">
                          <MessageCircle className="w-3.5 h-3.5 text-[#2E7D32]" />
                          Ask Setu Ready
                        </span>
                      </div>

                      {/* Chapter Progress */}
                      {chapterProgressPercent > 0 && (
                        <div className="flex items-center gap-2.5 text-xs sm:w-48">
                          <div className="flex-1 bg-[#E2E8E0] h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-[#2E7D32] h-full rounded-full transition-all duration-300"
                              style={{ width: `${chapterProgressPercent}%` }}
                            />
                          </div>
                          <span className="font-bold text-[#2E7D32] shrink-0 text-[11px]">
                            {chapterProgressPercent}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Chapter Expanded In-Place Preview (Topics + Video Lectures) */}
                  {isExpanded && (
                    <div className="border-t border-[#E2E8E0] bg-[#FAFBF9] p-5 sm:p-6 space-y-5 animate-fade-in">
                      {/* Topics Breakdown */}
                      {chapter.topics && chapter.topics.length > 0 && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-[#18261E] uppercase tracking-wider flex items-center gap-1.5">
                              <Layers className="w-3.5 h-3.5 text-[#2E7D32]" />
                              Key Topics ({chapter.topics.length})
                            </h4>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {chapter.topics.map((t, idx) => (
                              <div
                                key={t.id || idx}
                                className="p-3 rounded-xl bg-white border border-[#E2E8E0] text-xs font-medium text-[#18261E] flex items-center gap-2.5 shadow-2xs"
                              >
                                <span className="w-5 h-5 rounded-md bg-[#EEF7F0] text-[#2E7D32] text-[10px] font-bold flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <span className="truncate">{t.title || t.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Verified Video Lectures */}
                      {verifiedOnlyVideos.length > 0 ? (
                        <div className="space-y-2.5 pt-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-[#18261E] uppercase tracking-wider flex items-center gap-1.5">
                              <Play className="w-3.5 h-3.5 text-[#2E7D32]" />
                              Verified Video Lectures ({verifiedOnlyVideos.length})
                            </h4>
                            <Link
                              href={workspaceHref}
                              className="text-xs font-bold text-[#2E7D32] hover:underline flex items-center gap-1"
                            >
                              <span>Watch in Workspace</span>
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {verifiedOnlyVideos.map((video, vIdx) => {
                              const isVideoCompleted = completedVideoIds.includes(
                                video.youtubeVideoId
                              );
                              return (
                                <div
                                  key={video.id || vIdx}
                                  className="bg-white p-3.5 rounded-2xl border border-[#E2E8E0] flex items-center justify-between gap-3 hover:border-[#2E7D32]/40 transition-colors shadow-2xs"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <button
                                      onClick={() =>
                                        setActiveVideo({
                                          video,
                                          subjectName: subject.name,
                                          chapterTitle: chapter.title,
                                        })
                                      }
                                      className="w-8 h-8 rounded-xl bg-[#EEF7F0] text-[#2E7D32] flex items-center justify-center shrink-0 hover:bg-[#2E7D32] hover:text-white transition-colors cursor-pointer"
                                      type="button"
                                      title="Preview Lecture"
                                    >
                                      <Play className="w-3.5 h-3.5 fill-current" />
                                    </button>
                                    <div className="min-w-0">
                                      <h5 className="text-xs font-bold text-[#18261E] truncate">
                                        {video.title}
                                      </h5>
                                      <div className="flex items-center gap-2 text-[11px] text-[#75847A]">
                                        <span className="flex items-center gap-1">
                                          <Clock className="w-3 h-3" />
                                          {video.duration || '15m'}
                                        </span>
                                        <span>• {video.source || 'Magnet Brains'}</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    {isVideoCompleted ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2E7D32] bg-[#E8F5E9] px-2 py-0.5 rounded-full">
                                        <CheckCircle2 className="w-3 h-3" />
                                        Watched
                                      </span>
                                    ) : (
                                      <button
                                        onClick={() =>
                                          setActiveVideo({
                                            video,
                                            subjectName: subject.name,
                                            chapterTitle: chapter.title,
                                          })
                                        }
                                        className="text-xs font-bold text-[#2E7D32] hover:underline cursor-pointer"
                                        type="button"
                                      >
                                        Watch →
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 bg-white rounded-2xl border border-[#E2E8E0] text-center space-y-1">
                          <p className="text-xs font-bold text-[#18261E]">
                            Official NCERT 2026–27 Syllabus Aligned
                          </p>
                          <p className="text-[11px] text-[#4E5C53]">
                            Lectures for this chapter are verified with Magnet Brains curriculum and available directly in the Chapter Workspace.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Empty State */}
            {displayedChaptersWithSubject.length === 0 && (
              <div className="text-center py-12 sm:py-16 bg-white rounded-3xl border border-[#E2E8E0] space-y-4 px-4">
                <div className="w-12 h-12 rounded-2xl bg-[#F4F7F4] text-[#75847A] flex items-center justify-center mx-auto">
                  <Search className="w-6 h-6" />
                </div>
                <div className="space-y-1 max-w-sm mx-auto">
                  <h3 className="text-base font-bold text-[#18261E]">No chapters found</h3>
                  <p className="text-xs text-[#75847A] leading-relaxed">
                    No results found matching &quot;{debouncedQuery}&quot;. Try adjusting your keywords or clearing the active filters.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => setSearchQuery('')}
                    className="px-4 py-2 rounded-xl bg-[#2E7D32] text-white text-xs font-bold hover:bg-[#1B5E20] transition-colors cursor-pointer"
                    type="button"
                  >
                    Clear Search
                  </button>
                  {selectedSubjectId !== 'all' && (
                    <button
                      onClick={() => setSelectedSubjectId('all')}
                      className="px-4 py-2 rounded-xl bg-white border border-[#E2E8E0] text-[#18261E] text-xs font-bold hover:bg-[#FAF8F5] transition-colors cursor-pointer"
                      type="button"
                    >
                      Search All Subjects
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 5. In-Page Video Playback Modal */}
        {activeVideo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
            <div className="relative w-full max-w-3xl rounded-3xl bg-white border border-[#E2E8E0] overflow-hidden shadow-2xl">
              <div className="p-4 sm:p-5 border-b border-[#E2E8E0] flex items-center justify-between bg-[#FAFBF9]">
                <div className="min-w-0 pr-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#2E7D32] block">
                    Class {currentClass} • {activeVideo.subjectName} • {activeVideo.chapterTitle}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-[#18261E] truncate">
                    {activeVideo.video.title}
                  </h3>
                </div>
                <button
                  onClick={() => setActiveVideo(null)}
                  className="p-1.5 rounded-xl text-[#75847A] hover:bg-[#F4F7F4] hover:text-[#18261E] transition-colors cursor-pointer"
                  type="button"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-black">
                <UnifiedYouTubePlayer
                  videoId={activeVideo.video.id || activeVideo.video.youtubeVideoId}
                  youtubeIdOrUrl={activeVideo.video.youtubeVideoId}
                  title={activeVideo.video.title}
                  duration={activeVideo.video.duration}
                  autoPlay={true}
                  onProgress={(ev) => {
                    trackVideoProgressAction({
                      videoId: ev.videoId,
                      progressPercentage: ev.progressPercentage,
                      watchTimeSeconds: ev.watchTimeSeconds,
                      lastPositionSeconds: ev.lastPositionSeconds,
                      completed: ev.completed,
                    }).catch(() => {});
                  }}
                />
              </div>

              <div className="p-4 sm:p-5 flex items-center justify-between text-xs text-[#4E5C53] bg-white">
                <span>Duration: {activeVideo.video.duration || '15m'} • Magnet Brains</span>
                <button
                  onClick={() => setActiveVideo(null)}
                  className="px-4 py-2 rounded-xl bg-[#2E7D32] text-white font-bold hover:bg-[#1B5E20] transition-colors cursor-pointer"
                  type="button"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
