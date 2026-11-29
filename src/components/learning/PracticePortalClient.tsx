'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Filter,
  HelpCircle,
  History,
  Layers,
  ListChecks,
  Play,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Target,
  Wrench,
  XCircle,
} from 'lucide-react';
import { MarkdownMathRenderer } from '@/components/learning/MarkdownMathRenderer';

export type PracticeMode =
  | 'QUICK_PRACTICE'
  | 'CHAPTER_PRACTICE'
  | 'MIXED_PRACTICE'
  | 'EXAM_PRACTICE'
  | 'PYQ_MODE'
  | 'REVISE_MISTAKES';

export interface PracticeQuestionItem {
  id: string;
  chapterId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  chapterNumber: number;
  chapterTitle: string;
  topicId: string | null;
  topicName: string | null;
  questionFormat: string;
  difficulty: string;
  questionText: string;
  options: string[];
  source: string;
  sourceReference: string | null;
  verificationStatus: string;
  isPyq: boolean;
  examYear: number | null;
  setNumber: string | null;
  mathVariant: string | null;
  courseVariant: string | null;
}

export interface PracticePortalOverviewData {
  classNumber: number;
  academicSession: string;
  learnerPreferences: {
    mathVariant: string;
    hindiCourseVariant: string;
    englishCourseVariant: string;
    sanskritCourseVariant: string;
  };
  subjects: Array<{
    id: string;
    name: string;
    code: string;
    bookName: string | null;
    subjectGroup: string;
    isOptional: boolean;
    questionCount: number;
    allowedFormats: string[];
    chapters: Array<{
      id: string;
      chapterNumber: number;
      title: string;
      questionCount: number;
      topics: Array<{ id: string; name: string }>;
    }>;
  }>;
  availableModes: {
    quickPractice: boolean;
    chapterPractice: boolean;
    mixedPractice: boolean;
    examPractice: boolean;
    pyqMode: boolean;
    reviseMistakes: boolean;
  };
  counts: {
    totalQuestions: number;
    pyqCount: number;
    activeMistakeCount: number;
  };
  progress: {
    totalAttempted: number;
    totalCorrect: number;
    totalIncorrect: number;
    overallAccuracy: number;
    subjectAccuracy: Array<{
      subjectId: string;
      subjectName: string;
      attempted: number;
      correct: number;
      accuracy: number;
    }>;
    chapterAccuracy: Array<{
      chapterId: string;
      chapterTitle: string;
      subjectName: string;
      attempted: number;
      correct: number;
      accuracy: number;
    }>;
    completedSessions: Array<{
      id: string;
      mode: string;
      subjectName: string;
      chapterTitle: string | null;
      totalQuestions: number;
      correctAnswers: number;
      score: number;
      maxScore: number;
      accuracy: number;
      timeTakenSeconds: number;
      completedAt: string;
    }>;
  };
}

interface SubmissionEvaluation {
  attemptId?: string;
  isCorrect: boolean;
  score: number;
  correctAnswer: string;
  explanation: string;
  aiFeedback: string | null;
  mistakeNote: string | null;
  reviseHref: string;
  submittedAnswer: string;
}

interface CompletedSessionReviewItem {
  id: string;
  questionId: string;
  questionText: string;
  questionFormat: string;
  subjectName: string;
  chapterTitle: string;
  submittedAnswer: string;
  correctAnswer: string;
  explanation: string;
  isCorrect: boolean;
  score: number;
  aiFeedback: string | null;
  isPyq: boolean;
  examYear: number | null;
}

interface PracticePortalClientProps {
  initialOverview: PracticePortalOverviewData;
  initialSubjectId?: string;
  initialChapterId?: string;
  initialTopicId?: string;
  initialMode?: PracticeMode;
  initialDifficulty?: string;
  initialFormat?: string;
}

const FORMAT_LABELS: Record<string, string> = {
  MCQ: 'Multiple Choice',
  TRUE_FALSE: 'True / False',
  FILL_BLANK: 'Fill in the Blank',
  NUMERICAL: 'Numerical Answer',
  SHORT_ANSWER: 'Short Answer',
  LONG_ANSWER: 'Long Answer',
  ASSERTION_REASON: 'Assertion–Reason',
  CASE_BASED: 'Case-Based',
  COMPETENCY_BASED: 'Competency-Based',
  APPLICATION_BASED: 'Application-Based',
  MATCH_FOLLOWING: 'Match the Following',
};

const MODE_LABELS: Record<PracticeMode, string> = {
  QUICK_PRACTICE: 'Quick Practice',
  CHAPTER_PRACTICE: 'Chapter Practice',
  MIXED_PRACTICE: 'Mixed Practice',
  EXAM_PRACTICE: 'Exam Practice',
  PYQ_MODE: 'Official PYQs',
  REVISE_MISTAKES: 'Revise Mistakes',
};

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PracticePortalClient({
  initialOverview,
  initialSubjectId = '',
  initialChapterId = '',
  initialTopicId = '',
  initialMode = 'QUICK_PRACTICE',
  initialDifficulty = '',
  initialFormat = '',
}: PracticePortalClientProps) {
  const router = useRouter();
  const overview = initialOverview;

  const [portalView, setPortalView] = useState<'SETUP' | 'ACTIVE' | 'RESULTS' | 'PROGRESS' | 'REVIEW_PAST'>('SETUP');

  // Filter & Mode state
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(initialSubjectId);
  const [selectedChapterId, setSelectedChapterId] = useState<string>(initialChapterId);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialTopicId);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>(initialDifficulty);
  const [selectedFormat, setSelectedFormat] = useState<string>(initialFormat);
  const [activeMode, setActiveMode] = useState<PracticeMode>(initialMode);

  // Class 9-10 Preferences Panel
  const [showPreferences, setShowPreferences] = useState(false);
  const [mathVariant, setMathVariant] = useState(overview.learnerPreferences.mathVariant);
  const [hindiVariant, setHindiVariant] = useState(overview.learnerPreferences.hindiCourseVariant);
  const [englishVariant, setEnglishVariant] = useState(overview.learnerPreferences.englishCourseVariant);
  const [sanskritVariant, setSanskritVariant] = useState(overview.learnerPreferences.sanskritCourseVariant);
  const [optionalElectives, setOptionalElectives] = useState<string[]>(() =>
    overview.subjects.filter((s) => s.isOptional).map((s) => s.code)
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Active Practice Session state
  const [questions, setQuestions] = useState<PracticeQuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [evaluations, setEvaluations] = useState<Record<string, SubmissionEvaluation>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isLoadingSet, setIsLoadingSet] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'error' | 'info'; text: string } | null>(null);
  const [pastReview, setPastReview] = useState<{
    session: {
      id: string;
      mode: string;
      totalQuestions: number;
      correctAnswers: number;
      score: number;
      maxScore: number;
      accuracy: number;
      timeTakenSeconds: number;
    };
    items: CompletedSessionReviewItem[];
  } | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStartedRef = useRef(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [portalView]);

  // Live timer during ACTIVE session
  useEffect(() => {
    if (portalView === 'ACTIVE') {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [portalView]);

  const academicSubjects = useMemo(
    () => overview.subjects.filter((s) => s.subjectGroup === 'ACADEMIC'),
    [overview.subjects]
  );
  const skillAdditionalSubjects = useMemo(
    () => overview.subjects.filter((s) => s.subjectGroup !== 'ACADEMIC'),
    [overview.subjects]
  );

  const activeSubject = useMemo(
    () => overview.subjects.find((s) => s.id === selectedSubjectId) || null,
    [overview.subjects, selectedSubjectId]
  );

  const availableChapters = useMemo(() => {
    if (activeSubject) return activeSubject.chapters;
    return [];
  }, [activeSubject]);

  const activeChapter = useMemo(
    () => availableChapters.find((c) => c.id === selectedChapterId) || null,
    [availableChapters, selectedChapterId]
  );

  const availableTopics = useMemo(() => activeChapter?.topics || [], [activeChapter]);

  const allowedFormats = useMemo(() => {
    if (activeSubject) return activeSubject.allowedFormats;
    return Array.from(new Set(overview.subjects.flatMap((s) => s.allowedFormats)));
  }, [activeSubject, overview.subjects]);

  // Clean start of a practice session via API
  const startPracticeSession = async (override?: {
    mode?: PracticeMode;
    subjectId?: string;
    chapterId?: string;
    topicId?: string;
    difficulty?: string;
    format?: string;
  }) => {
    const modeToUse = override?.mode ?? activeMode;
    const subjToUse = override?.subjectId !== undefined ? override.subjectId : selectedSubjectId;
    const chapToUse = override?.chapterId !== undefined ? override.chapterId : selectedChapterId;
    const topicToUse = override?.topicId !== undefined ? override.topicId : selectedTopicId;
    const diffToUse = override?.difficulty !== undefined ? override.difficulty : selectedDifficulty;
    const fmtToUse = override?.format !== undefined ? override.format : selectedFormat;

    setIsLoadingSet(true);
    setStatusMessage(null);

    try {
      const qs = new URLSearchParams();
      qs.set('mode', modeToUse);
      if (subjToUse) qs.set('subjectId', subjToUse);
      if (chapToUse) qs.set('chapterId', chapToUse);
      if (topicToUse) qs.set('topicId', topicToUse);
      if (diffToUse) qs.set('difficulty', diffToUse);
      if (fmtToUse) qs.set('questionFormat', fmtToUse);

      const res = await fetch(`/api/practice/questions?${qs.toString()}`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setStatusMessage({ type: 'error', text: data.error || 'Could not load questions.' });
        return;
      }

      const loaded: PracticeQuestionItem[] = data.questions || [];
      if (loaded.length === 0) {
        setStatusMessage({
          type: 'info',
          text:
            chapToUse
              ? 'No saved questions match these filters yet for this chapter. Try clearing difficulty/type filters or click "Generate Extra Practice (AI)".'
              : 'No saved questions match these filters yet. Try choosing a different subject, chapter, or clearing filters.',
        });
        return;
      }

      // Create tracked PracticeSession row on server
      let createdSessionId: string | null = null;
      try {
        const sRes = await fetch('/api/practice/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'START',
            mode: modeToUse,
            subjectId: subjToUse || undefined,
            chapterId: chapToUse || undefined,
            topicId: topicToUse || undefined,
            totalQuestions: loaded.length,
          }),
        });
        const sData = await sRes.json();
        if (sData.success && sData.sessionId) {
          createdSessionId = sData.sessionId;
        }
      } catch {
        // Non-fatal; individual attempts still persist
      }

      setQuestions(loaded);
      setSessionId(createdSessionId);
      setCurrentIndex(0);
      setDraftAnswers({});
      setEvaluations({});
      setElapsedSeconds(0);
      setPortalView('ACTIVE');
    } catch {
      setStatusMessage({ type: 'error', text: 'Network error while loading questions.' });
    } finally {
      setIsLoadingSet(false);
    }
  };

  // Auto-launch when navigated directly with ?chapterId=... or ?mode=REVISE_MISTAKES
  useEffect(() => {
    if (!autoStartedRef.current && (initialChapterId || initialMode === 'REVISE_MISTAKES' || initialMode === 'PYQ_MODE')) {
      autoStartedRef.current = true;
      void startPracticeSession({
        mode: initialMode,
        subjectId: initialSubjectId,
        chapterId: initialChapterId,
        topicId: initialTopicId,
        difficulty: initialDifficulty,
        format: initialFormat,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerateExtraQuestions = async () => {
    if (!selectedChapterId) {
      setStatusMessage({ type: 'info', text: 'Select a specific chapter first to generate targeted NCERT practice questions.' });
      return;
    }
    setIsGeneratingAi(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/practice/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chapterId: selectedChapterId,
          topicId: selectedTopicId || undefined,
          difficulty: selectedDifficulty || 'MEDIUM',
          count: 4,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusMessage({
          type: 'error',
          text: data.error || 'Could not generate AI questions right now.',
        });
        return;
      }
      setStatusMessage({
        type: 'info',
        text: `Added ${data.generatedCount} verified NCERT-aligned AI questions to this chapter. Starting practice...`,
      });
      router.refresh();
      await startPracticeSession({ chapterId: selectedChapterId, mode: 'CHAPTER_PRACTICE' });
    } catch {
      setStatusMessage({ type: 'error', text: 'Failed to reach question generator.' });
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const currentQuestion = questions[currentIndex] || null;
  const currentDraft = currentQuestion ? draftAnswers[currentQuestion.id] || '' : '';
  const currentEval = currentQuestion ? evaluations[currentQuestion.id] || null : null;

  const handleSubmitCurrentAnswer = async () => {
    if (!currentQuestion || !currentDraft.trim() || currentEval) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/practice/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          submittedAnswer: currentDraft.trim(),
          sessionId: sessionId || undefined,
          timeTakenSeconds: Math.max(5, Math.round(elapsedSeconds / Math.max(1, Object.keys(evaluations).length + 1))),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusMessage({ type: 'error', text: data.error || 'Could not evaluate answer.' });
        return;
      }
      setEvaluations((prev) => ({
        ...prev,
        [currentQuestion.id]: {
          attemptId: data.attemptId,
          isCorrect: Boolean(data.isCorrect),
          score: Number(data.score ?? (data.isCorrect ? 1 : 0)),
          correctAnswer: data.correctAnswer,
          explanation: data.explanation,
          aiFeedback: data.aiFeedback || null,
          mistakeNote: data.mistakeNote || null,
          reviseHref: data.reviseHref || `/learn/${overview.classNumber}`,
          submittedAnswer: currentDraft.trim(),
        },
      }));
      setStatusMessage(null);
    } catch {
      setStatusMessage({ type: 'error', text: 'Network error submitting answer.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinishSession = async () => {
    if (sessionId) {
      try {
        await fetch('/api/practice/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'COMPLETE',
            sessionId,
            timeTakenSeconds: Math.max(5, elapsedSeconds),
          }),
        });
      } catch {
        // Non-fatal
      }
    }
    setPortalView('RESULTS');
    router.refresh();
  };

  const handleOpenPastSessionReview = async (pastSessionId: string) => {
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/practice/sessions/${encodeURIComponent(pastSessionId)}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusMessage({ type: 'error', text: data.error || 'Could not load session details.' });
        return;
      }
      setPastReview({ session: data.session, items: data.reviewItems || [] });
      setPortalView('REVIEW_PAST');
    } catch {
      setStatusMessage({ type: 'error', text: 'Could not load session review.' });
    }
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    try {
      const res = await fetch('/api/practice/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mathVariant,
          hindiCourseVariant: hindiVariant,
          englishCourseVariant: englishVariant,
          sanskritCourseVariant: sanskritVariant,
          selectedOptionalSubjects: optionalElectives,
        }),
      });
      if (res.ok) {
        setShowPreferences(false);
        router.refresh();
      }
    } finally {
      setSavingPrefs(false);
    }
  };

  // Computed results summary for completed active set
  const sessionStats = useMemo(() => {
    const answeredEntries = questions
      .map((q) => ({ q, ev: evaluations[q.id] }))
      .filter((item): item is { q: PracticeQuestionItem; ev: SubmissionEvaluation } => Boolean(item.ev));

    const total = questions.length;
    const answered = answeredEntries.length;
    const correct = answeredEntries.filter((x) => x.ev.isCorrect).length;
    const incorrect = answered - correct;
    const totalScore = answeredEntries.reduce((sum, x) => sum + x.ev.score, 0);
    const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    const mistakes = answeredEntries.filter((x) => !x.ev.isCorrect);

    return { total, answered, correct, incorrect, totalScore, accuracy, mistakes };
  }, [questions, evaluations]);

  const electiveOptionsForClass = useMemo(() => {
    if (overview.classNumber === 9) return [{ code: 'IT-9', label: 'Information Technology (402)' }];
    if (overview.classNumber === 10) {
      return [
        { code: 'CA-10', label: 'Computer Applications (165)' },
        { code: 'IT-10', label: 'Information Technology (402)' },
        { code: 'AI-10', label: 'Artificial Intelligence (417)' },
      ];
    }
    return [];
  }, [overview.classNumber]);

  const handleSubjectSelect = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setSelectedChapterId('');
    setSelectedTopicId('');
    if (selectedFormat && subjectId) {
      const subj = overview.subjects.find((s) => s.id === subjectId);
      if (subj && !subj.allowedFormats.includes(selectedFormat)) {
        setSelectedFormat('');
      }
    }
  };

  const renderSourceBadge = (q: PracticeQuestionItem) => {
    if (q.isPyq) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
          <Award className="w-3 h-3" />
          Official CBSE PYQ · {q.examYear || 'Board'}
          {q.setNumber ? ` (${q.setNumber})` : ''}
        </span>
      );
    }
    if (q.verificationStatus === 'AI_GENERATED_VERIFIED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]">
          <Sparkles className="w-3 h-3" />
          AI-Generated · NCERT Verified
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF7F0] text-[#2E7D4E] border border-[#C8E6C9]">
        <CheckCircle2 className="w-3 h-3" />
        NCERT Curated
      </span>
    );
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8F7F2] text-[#18261E] pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Clean Focused Header */}
        <header className="bg-white rounded-2xl border border-[#E2E8E0] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#2E7D4E]">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EEF7F0] border border-[#C8E6C9]">
                  <Target className="w-3.5 h-3.5" />
                  Class {overview.classNumber} · Academic Session {overview.academicSession}
                </span>
                {overview.classNumber === 10 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]">
                    Math: {mathVariant} · Hindi: {hindiVariant}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#18261E]">
                Practice & Questions
              </h1>
              <p className="text-xs sm:text-sm text-[#5B6B60]">
                Strengthen your understanding, one question at a time.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPortalView('SETUP')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  portalView === 'SETUP' || portalView === 'ACTIVE' || portalView === 'RESULTS'
                    ? 'bg-[#2E7D4E] text-white border-[#2E7D4E]'
                    : 'bg-[#FAFBF9] text-[#25352B] border-[#E2E8E0] hover:bg-white'
                }`}
              >
                <ListChecks className="w-3.5 h-3.5" />
                Practice Workspace
              </button>
              <button
                type="button"
                onClick={() => setPortalView('PROGRESS')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  portalView === 'PROGRESS' || portalView === 'REVIEW_PAST'
                    ? 'bg-[#2E7D4E] text-white border-[#2E7D4E]'
                    : 'bg-[#FAFBF9] text-[#25352B] border-[#E2E8E0] hover:bg-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                My Progress ({overview.progress.overallAccuracy}%)
              </button>
              {(overview.classNumber === 9 || overview.classNumber === 10) && (
                <button
                  type="button"
                  onClick={() => setShowPreferences((p) => !p)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#FAFBF9] text-[#25352B] border border-[#E2E8E0] hover:bg-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Settings2 className="w-3.5 h-3.5 text-[#3765BC]" />
                  Course Options
                </button>
              )}
              <Link
                href={`/learn/${overview.classNumber}`}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#FAFBF9] text-[#25352B] border border-[#E2E8E0] hover:bg-white transition-colors inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#2E7D4E]" />
                Syllabus
              </Link>
            </div>
          </div>

          {/* Class 9 / 10 Subject Course Variants & Electives Selector */}
          {showPreferences && (overview.classNumber === 9 || overview.classNumber === 10) && (
            <div className="mt-4 pt-4 border-t border-[#E2E8E0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {overview.classNumber === 10 && (
                <>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#4E5C53]">CBSE Mathematics Level</span>
                    <select
                      value={mathVariant}
                      onChange={(e) => setMathVariant(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-[#18261E] font-medium"
                    >
                      <option value="Standard">Mathematics Standard (041)</option>
                      <option value="Basic">Mathematics Basic (241)</option>
                    </select>
                  </label>

                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#4E5C53]">Hindi Course</span>
                    <select
                      value={hindiVariant}
                      onChange={(e) => setHindiVariant(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-[#18261E] font-medium"
                    >
                      <option value="Course A">Hindi Course A (Kshitij + Kritika)</option>
                      <option value="Course B">Hindi Course B (Sparsh + Sanchayan)</option>
                    </select>
                  </label>

                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#4E5C53]">English Course</span>
                    <select
                      value={englishVariant}
                      onChange={(e) => setEnglishVariant(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-[#18261E] font-medium"
                    >
                      <option value="Language & Literature">Language & Literature</option>
                      <option value="Communicative">Communicative</option>
                    </select>
                  </label>
                </>
              )}

              <div className="space-y-1">
                <span className="font-semibold text-[#4E5C53]">Optional Skill Electives</span>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {electiveOptionsForClass.map((opt) => {
                    const checked = optionalElectives.includes(opt.code);
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() =>
                          setOptionalElectives((prev) =>
                            prev.includes(opt.code) ? prev.filter((c) => c !== opt.code) : [...prev, opt.code]
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#EEF7F0] text-[#2E7D4E] border-[#81C784]'
                            : 'bg-[#FAFBF9] text-[#5B6B60] border-[#E2E8E0]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  disabled={savingPrefs}
                  className="px-4 py-2 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {savingPrefs ? 'Saving Preferences...' : 'Save Course Settings'}
                </button>
              </div>
            </div>
          )}
        </header>

        {statusMessage && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 ${
              statusMessage.type === 'error'
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E3A8A]'
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-xs font-semibold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* VIEW 1: PRACTICE SETUP & FILTERS */}
        {portalView === 'SETUP' && (
          <div className="space-y-5">
            {/* Subject Tabs (Clean Main Academic + Skill & Additional) */}
            <section className="bg-white rounded-2xl border border-[#E2E8E0] p-4 sm:p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5B6B60]">
                  1. Choose Subject
                </span>
                <span className="text-xs text-[#5B6B60]">
                  {overview.counts.totalQuestions} Verified Class {overview.classNumber} Questions
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSubjectSelect('')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-2 ${
                    selectedSubjectId === ''
                      ? 'bg-[#2E7D4E] text-white border-[#2E7D4E]'
                      : 'bg-[#FAFBF9] text-[#25352B] border-[#E2E8E0] hover:border-[#81C784]'
                  }`}
                >
                  <span>All Subjects</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      selectedSubjectId === '' ? 'bg-white/20 text-white' : 'bg-[#EEF2EE] text-[#4E5C53]'
                    }`}
                  >
                    {overview.counts.totalQuestions}
                  </span>
                </button>

                {academicSubjects.map((s) => {
                  const isActive = selectedSubjectId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSubjectSelect(s.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-2 ${
                        isActive
                          ? 'bg-[#2E7D4E] text-white border-[#2E7D4E]'
                          : 'bg-[#FAFBF9] text-[#25352B] border-[#E2E8E0] hover:border-[#81C784]'
                      }`}
                    >
                      <span>{s.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isActive ? 'bg-white/20 text-white' : 'bg-[#EEF2EE] text-[#4E5C53]'
                        }`}
                      >
                        {s.questionCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              {skillAdditionalSubjects.length > 0 && (
                <div className="pt-2.5 border-t border-[#F0F3EE] flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B6B60] inline-flex items-center gap-1 mr-1">
                    <Wrench className="w-3 h-3 text-[#2E7D4E]" />
                    Skill &amp; Additional:
                  </span>
                  {skillAdditionalSubjects.map((s) => {
                    const isActive = selectedSubjectId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSubjectSelect(s.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-[#2E7D4E] text-white border-[#2E7D4E]'
                            : 'bg-[#FAFBF9] text-[#25352B] border-[#E2E8E0] hover:border-[#81C784]'
                        }`}
                      >
                        <span>{s.name}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive ? 'bg-white/20 text-white' : 'bg-[#EEF2EE] text-[#4E5C53]'
                          }`}
                        >
                          {s.questionCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Practice Modes */}
            <section className="bg-white rounded-2xl border border-[#E2E8E0] p-4 sm:p-5 space-y-3 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5B6B60] block">
                2. Practice Mode
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {overview.availableModes.quickPractice && (
                  <button
                    type="button"
                    onClick={() => setActiveMode('QUICK_PRACTICE')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      activeMode === 'QUICK_PRACTICE'
                        ? 'bg-[#EEF7F0] border-[#2E7D4E] ring-1 ring-[#2E7D4E]'
                        : 'bg-[#FAFBF9] border-[#E2E8E0] hover:border-[#81C784]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#18261E] flex items-center justify-between">
                      <span>Quick Practice</span>
                      <span className="text-[11px] font-semibold text-[#2E7D4E]">5 Questions</span>
                    </div>
                    <p className="text-[11px] text-[#5B6B60] mt-1">
                      Fast concept warm-up from selected subject or class.
                    </p>
                  </button>
                )}

                {overview.availableModes.chapterPractice && (
                  <button
                    type="button"
                    onClick={() => setActiveMode('CHAPTER_PRACTICE')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      activeMode === 'CHAPTER_PRACTICE'
                        ? 'bg-[#EEF7F0] border-[#2E7D4E] ring-1 ring-[#2E7D4E]'
                        : 'bg-[#FAFBF9] border-[#E2E8E0] hover:border-[#81C784]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#18261E] flex items-center justify-between">
                      <span>Chapter Practice</span>
                      <span className="text-[11px] font-semibold text-[#2E7D4E]">Topic Focused</span>
                    </div>
                    <p className="text-[11px] text-[#5B6B60] mt-1">
                      Complete NCERT chapter drill with difficulty &amp; format filters.
                    </p>
                  </button>
                )}

                {overview.availableModes.mixedPractice && (
                  <button
                    type="button"
                    onClick={() => setActiveMode('MIXED_PRACTICE')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      activeMode === 'MIXED_PRACTICE'
                        ? 'bg-[#EEF7F0] border-[#2E7D4E] ring-1 ring-[#2E7D4E]'
                        : 'bg-[#FAFBF9] border-[#E2E8E0] hover:border-[#81C784]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#18261E] flex items-center justify-between">
                      <span>Mixed Practice</span>
                      <span className="text-[11px] font-semibold text-[#3765BC]">Multi-Topic</span>
                    </div>
                    <p className="text-[11px] text-[#5B6B60] mt-1">
                      Interleaved questions across chapters for stronger recall.
                    </p>
                  </button>
                )}

                {overview.availableModes.examPractice && (
                  <button
                    type="button"
                    onClick={() => setActiveMode('EXAM_PRACTICE')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      activeMode === 'EXAM_PRACTICE'
                        ? 'bg-[#EEF7F0] border-[#2E7D4E] ring-1 ring-[#2E7D4E]'
                        : 'bg-[#FAFBF9] border-[#E2E8E0] hover:border-[#81C784]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#18261E] flex items-center justify-between">
                      <span>Exam Practice</span>
                      <span className="text-[11px] font-semibold text-[#3765BC]">
                        {overview.classNumber >= 9 ? 'Board Style' : 'Competency'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5B6B60] mt-1">
                      {overview.classNumber >= 9
                        ? 'Assertion–Reason, Case-Based & Numerical CBSE pattern sets.'
                        : 'NCERT school-exam pattern MCQ, Numerical & Short Answer practice.'}
                    </p>
                  </button>
                )}

                {overview.availableModes.pyqMode && (
                  <button
                    type="button"
                    onClick={() => setActiveMode('PYQ_MODE')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      activeMode === 'PYQ_MODE'
                        ? 'bg-[#FEF3C7] border-[#D97706] ring-1 ring-[#D97706]'
                        : 'bg-[#FAFBF9] border-[#E2E8E0] hover:border-[#F59E0B]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#18261E] flex items-center justify-between">
                      <span>Official Board PYQs</span>
                      <span className="text-[11px] font-semibold text-[#B45309]">
                        {overview.counts.pyqCount} Verified
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5B6B60] mt-1">
                      Genuine past CBSE Class 10 board questions with year &amp; set tags.
                    </p>
                  </button>
                )}

                {overview.availableModes.reviseMistakes && (
                  <button
                    type="button"
                    onClick={() => setActiveMode('REVISE_MISTAKES')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      activeMode === 'REVISE_MISTAKES'
                        ? 'bg-[#FEF2F2] border-[#DC2626] ring-1 ring-[#DC2626]'
                        : 'bg-[#FAFBF9] border-[#E2E8E0] hover:border-[#FCA5A5]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#18261E] flex items-center justify-between">
                      <span>Revise Mistakes</span>
                      <span className="text-[11px] font-semibold text-[#DC2626]">
                        {overview.counts.activeMistakeCount} Pending
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5B6B60] mt-1">
                      Retry questions you answered incorrectly until mastered.
                    </p>
                  </button>
                )}
              </div>
            </section>

            {/* Filters & Start Bar */}
            <section className="bg-white rounded-2xl border border-[#E2E8E0] p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5B6B60] inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#2E7D4E]" />
                  3. Narrow Down Filters (Optional)
                </span>
                {(selectedChapterId || selectedTopicId || selectedDifficulty || selectedFormat) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChapterId('');
                      setSelectedTopicId('');
                      setSelectedDifficulty('');
                      setSelectedFormat('');
                    }}
                    className="text-xs font-semibold text-[#3765BC] hover:underline cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#4E5C53]">Chapter</span>
                  <select
                    value={selectedChapterId}
                    onChange={(e) => {
                      setSelectedChapterId(e.target.value);
                      setSelectedTopicId('');
                    }}
                    disabled={!activeSubject}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-[#18261E] font-medium disabled:opacity-50"
                  >
                    <option value="">{activeSubject ? 'All Chapters' : 'Select a subject first'}</option>
                    {availableChapters.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        Ch {ch.chapterNumber}: {ch.title} ({ch.questionCount})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 block">
                  <span className="font-semibold text-[#4E5C53]">Topic</span>
                  <select
                    value={selectedTopicId}
                    onChange={(e) => setSelectedTopicId(e.target.value)}
                    disabled={!activeChapter || availableTopics.length === 0}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-[#18261E] font-medium disabled:opacity-50"
                  >
                    <option value="">{availableTopics.length > 0 ? 'All Topics' : 'Any Topic'}</option>
                    {availableTopics.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 block">
                  <span className="font-semibold text-[#4E5C53]">Difficulty</span>
                  <select
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-[#18261E] font-medium"
                  >
                    <option value="">All Levels</option>
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </label>

                <label className="space-y-1 block">
                  <span className="font-semibold text-[#4E5C53]">Question Type</span>
                  <select
                    value={selectedFormat}
                    onChange={(e) => setSelectedFormat(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-[#18261E] font-medium"
                  >
                    <option value="">All Subject-Appropriate Types</option>
                    {allowedFormats.map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {FORMAT_LABELS[fmt] || fmt}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F3EE]">
                <div className="text-xs text-[#5B6B60] flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-[#2E7D4E]" />
                  <span>
                    Selected: <strong>{activeSubject ? activeSubject.name : 'All Subjects'}</strong> ·{' '}
                    <strong>{MODE_LABELS[activeMode]}</strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {selectedChapterId && (
                    <button
                      type="button"
                      onClick={handleGenerateExtraQuestions}
                      disabled={isGeneratingAi || isLoadingSet}
                      className="px-4 py-2.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E40AF] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isGeneratingAi ? 'Generating NCERT Set...' : 'Generate Extra Practice (AI)'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void startPracticeSession()}
                    disabled={isLoadingSet}
                    className="px-5 py-2.5 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 disabled:opacity-60 shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {isLoadingSet ? 'Loading Questions...' : 'Start Practice Set'}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: ACTIVE QUESTION SOLVING WORKSPACE */}
        {portalView === 'ACTIVE' && currentQuestion && (
          <div className="max-w-4xl mx-auto space-y-4">
            {/* Progress & Timer Bar */}
            <div className="bg-white rounded-2xl border border-[#E2E8E0] p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPortalView('SETUP')}
                  className="p-2 rounded-xl border border-[#E2E8E0] bg-[#FAFBF9] hover:bg-white text-[#4E5C53] cursor-pointer"
                  aria-label="Back to setup"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="text-xs font-bold text-[#18261E]">
                    Question {currentIndex + 1} of {questions.length}
                  </div>
                  <div className="text-[11px] text-[#5B6B60]">
                    {currentQuestion.subjectName} · Ch {currentQuestion.chapterNumber}: {currentQuestion.chapterTitle}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4E5C53] bg-[#FAFBF9] px-3 py-1.5 rounded-xl border border-[#E2E8E0]">
                  <Clock className="w-3.5 h-3.5 text-[#2E7D4E]" />
                  {formatDuration(elapsedSeconds)}
                </span>
                <button
                  type="button"
                  onClick={() => void handleFinishSession()}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8E0] bg-[#FAFBF9] hover:bg-white text-[#18261E] cursor-pointer"
                >
                  Finish Set
                </button>
              </div>

              <div className="w-full h-1.5 bg-[#EEF2EE] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2E7D4E] transition-all duration-300"
                  style={{ width: `${Math.round(((currentIndex + 1) / questions.length) * 100)}%` }}
                />
              </div>
            </div>

            {/* Question Card */}
            <div className="bg-white rounded-2xl border border-[#E2E8E0] p-5 sm:p-7 space-y-5 shadow-xs">
              {/* Metadata Badges */}
              <div className="flex flex-wrap items-center gap-2">
                {renderSourceBadge(currentQuestion)}
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FAFBF9] border border-[#E2E8E0] text-[#4E5C53]">
                  {FORMAT_LABELS[currentQuestion.questionFormat] || currentQuestion.questionFormat}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FAFBF9] border border-[#E2E8E0] text-[#4E5C53]">
                  {currentQuestion.difficulty}
                </span>
                {currentQuestion.topicName && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FAFBF9] border border-[#E2E8E0] text-[#5B6B60]">
                    Topic: {currentQuestion.topicName}
                  </span>
                )}
              </div>

              {/* Question Prompt */}
              <div className="text-[15px] sm:text-base text-[#18261E] leading-relaxed">
                <MarkdownMathRenderer content={currentQuestion.questionText} />
              </div>

              {/* Answer Input Area (Never shows answer before submission) */}
              {currentQuestion.options && currentQuestion.options.length >= 2 ? (
                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = currentDraft === opt;
                    const isSubmittedCorrectOpt =
                      currentEval && opt.trim().toLowerCase() === currentEval.correctAnswer.trim().toLowerCase();
                    const isSubmittedWrongSelection =
                      currentEval && isSelected && !currentEval.isCorrect;

                    let cardStyle =
                      'bg-[#FAFBF9] border-[#E2E8E0] hover:border-[#81C784] text-[#18261E]';
                    if (currentEval) {
                      if (isSubmittedCorrectOpt) {
                        cardStyle = 'bg-[#EEF7F0] border-[#2E7D4E] text-[#14532D]';
                      } else if (isSubmittedWrongSelection) {
                        cardStyle = 'bg-[#FEF2F2] border-[#DC2626] text-[#7F1D1D]';
                      } else {
                        cardStyle = 'bg-[#FAFBF9] border-[#E2E8E0] text-[#5B6B60] opacity-80';
                      }
                    } else if (isSelected) {
                      cardStyle = 'bg-[#EEF7F0] border-[#2E7D4E] ring-1 ring-[#2E7D4E] text-[#18261E]';
                    }

                    return (
                      <button
                        key={`${currentQuestion.id}-opt-${idx}`}
                        type="button"
                        disabled={Boolean(currentEval)}
                        onClick={() =>
                          setDraftAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: opt,
                          }))
                        }
                        className={`w-full text-left px-4 py-3 rounded-xl border transition-all flex items-start gap-3 text-sm cursor-pointer disabled:cursor-default ${cardStyle}`}
                      >
                        <span className="w-6 h-6 rounded-lg border border-current/25 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <div className="flex-1 min-w-0">
                          <MarkdownMathRenderer content={opt} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[#4E5C53] block">
                    Your Answer
                  </label>
                  {['SHORT_ANSWER', 'LONG_ANSWER', 'APPLICATION_BASED'].includes(
                    currentQuestion.questionFormat.toUpperCase()
                  ) ? (
                    <textarea
                      rows={3}
                      value={currentDraft}
                      disabled={Boolean(currentEval)}
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: e.target.value,
                        }))
                      }
                      placeholder="Write your clear step-by-step NCERT answer..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-sm text-[#18261E] focus:outline-none focus:border-[#2E7D4E] disabled:opacity-75"
                    />
                  ) : (
                    <input
                      type="text"
                      value={currentDraft}
                      disabled={Boolean(currentEval)}
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: e.target.value,
                        }))
                      }
                      placeholder={
                        currentQuestion.questionFormat === 'NUMERICAL'
                          ? 'Enter numeric answer (e.g. 24 or 3/4)'
                          : 'Type your answer...'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] text-sm text-[#18261E] focus:outline-none focus:border-[#2E7D4E] disabled:opacity-75"
                    />
                  )}
                </div>
              )}

              {/* Submit Action */}
              {!currentEval && (
                <div className="pt-2 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#5B6B60]">
                    Answer and explanation stay hidden until you submit.
                  </span>
                  <button
                    type="button"
                    disabled={!currentDraft.trim() || isSubmitting}
                    onClick={() => void handleSubmitCurrentAnswer()}
                    className="px-5 py-2.5 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? 'Checking...' : 'Submit Answer'}
                  </button>
                </div>
              )}

              {/* Post-Submission Feedback & Explanation */}
              {currentEval && (
                <div
                  className={`rounded-xl border p-4 sm:p-5 space-y-3 ${
                    currentEval.isCorrect
                      ? 'bg-[#EEF7F0] border-[#81C784]'
                      : 'bg-[#FFFBEB] border-[#FCD34D]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      {currentEval.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-[#2E7D4E]" />
                          <span className="text-[#14532D]">Correct Answer (+{currentEval.score})</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-5 h-5 text-[#B45309]" />
                          <span className="text-[#92400E]">Needs Revision</span>
                        </>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#18261E]">
                      Correct Answer: <span className="underline">{currentEval.correctAnswer}</span>
                    </span>
                  </div>

                  {currentEval.mistakeNote && (
                    <p className="text-xs text-[#92400E] font-medium">{currentEval.mistakeNote}</p>
                  )}

                  {currentEval.aiFeedback && (
                    <p className="text-xs text-[#1E3A8A] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg px-3 py-2">
                      <strong>Evaluator Feedback:</strong> {currentEval.aiFeedback}
                    </p>
                  )}

                  <div className="pt-1 border-t border-black/10 text-xs text-[#1F2D24]">
                    <span className="font-bold block mb-1">Step-by-Step Explanation:</span>
                    <MarkdownMathRenderer content={currentEval.explanation} />
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/learner/ask-doubt?chapterId=${encodeURIComponent(
                        currentQuestion.chapterId
                      )}&questionId=${encodeURIComponent(currentQuestion.id)}&attempted=${encodeURIComponent(
                        currentEval.submittedAnswer
                      )}&backUrl=/learner/practice`}
                      className="px-3.5 py-2 rounded-xl bg-white border border-[#D4DFD5] hover:border-[#2E7D4E] text-xs font-semibold text-[#18261E] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-[#3765BC]" />
                      Ask Setu about this question
                    </Link>

                    <Link
                      href={currentEval.reviseHref}
                      className="px-3.5 py-2 rounded-xl bg-white border border-[#D4DFD5] hover:border-[#2E7D4E] text-xs font-semibold text-[#2E7D4E] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Revise this topic
                    </Link>
                  </div>
                </div>
              )}

              {/* Next / Previous Navigation */}
              <div className="pt-3 border-t border-[#F0F3EE] flex items-center justify-between">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded-xl border border-[#E2E8E0] bg-[#FAFBF9] hover:bg-white text-xs font-semibold text-[#25352B] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Previous
                </button>

                {currentIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                    className="px-4 py-2 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Next Question
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleFinishSession()}
                    className="px-5 py-2 rounded-xl bg-[#3765BC] hover:bg-[#2c539e] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Finish &amp; View Results
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: RESULTS SUMMARY */}
        {portalView === 'RESULTS' && (
          <div className="max-w-4xl mx-auto space-y-5">
            <section className="bg-white rounded-2xl border border-[#E2E8E0] p-6 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F3EE] pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2E7D4E]">
                    Practice Set Completed
                  </span>
                  <h2 className="text-xl font-extrabold text-[#18261E] mt-0.5">
                    {MODE_LABELS[activeMode]} Results
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#5B6B60] inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#2E7D4E]" />
                  Time Taken: {formatDuration(elapsedSeconds)}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0]">
                  <div className="text-[11px] font-semibold text-[#5B6B60]">Questions</div>
                  <div className="text-xl font-extrabold text-[#18261E] mt-0.5">{sessionStats.total}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#EEF7F0] border border-[#C8E6C9]">
                  <div className="text-[11px] font-semibold text-[#2E7D4E]">Correct</div>
                  <div className="text-xl font-extrabold text-[#14532D] mt-0.5">{sessionStats.correct}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
                  <div className="text-[11px] font-semibold text-[#991B1B]">Incorrect</div>
                  <div className="text-xl font-extrabold text-[#7F1D1D] mt-0.5">{sessionStats.incorrect}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
                  <div className="text-[11px] font-semibold text-[#1E40AF]">Accuracy</div>
                  <div className="text-xl font-extrabold text-[#1E3A8A] mt-0.5">{sessionStats.accuracy}%</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0]">
                  <div className="text-[11px] font-semibold text-[#5B6B60]">Score</div>
                  <div className="text-xl font-extrabold text-[#18261E] mt-0.5">
                    {sessionStats.totalScore}/{sessionStats.answered || sessionStats.total}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void startPracticeSession()}
                  className="px-4 py-2 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Try Another Set
                </button>
                {sessionStats.mistakes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMode('REVISE_MISTAKES');
                      void startPracticeSession({ mode: 'REVISE_MISTAKES' });
                    }}
                    className="px-4 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Target className="w-3.5 h-3.5" />
                    Revise Mistakes
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPortalView('SETUP')}
                  className="px-4 py-2 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] hover:bg-white text-xs font-semibold text-[#18261E] cursor-pointer"
                >
                  Return to Practice
                </button>
              </div>
            </section>

            {/* Detailed Answer Review */}
            <section className="bg-white rounded-2xl border border-[#E2E8E0] p-6 space-y-4 shadow-xs">
              <h3 className="text-sm font-bold text-[#18261E]">
                Answer Review ({sessionStats.answered} Submitted)
              </h3>
              <div className="space-y-3">
                {questions.map((q, idx) => {
                  const ev = evaluations[q.id];
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-[#E2E8E0] bg-[#FAFBF9] space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#18261E]">
                          Q{idx + 1} · {q.subjectName} (Ch {q.chapterNumber})
                        </span>
                        {ev ? (
                          <span
                            className={`px-2 py-0.5 rounded-full font-semibold ${
                              ev.isCorrect
                                ? 'bg-[#EEF7F0] text-[#2E7D4E]'
                                : 'bg-[#FEF2F2] text-[#991B1B]'
                            }`}
                          >
                            {ev.isCorrect ? 'Correct' : 'Needs Revision'}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-[#E5E7EB] text-[#4B5563] font-semibold">
                            Skipped
                          </span>
                        )}
                      </div>
                      <MarkdownMathRenderer content={q.questionText} />
                      {ev && (
                        <div className="pt-2 border-t border-[#E2E8E0] space-y-1.5">
                          <div className="text-[#4E5C53]">
                            <strong>Your Answer:</strong> {ev.submittedAnswer} ·{' '}
                            <strong>Correct Answer:</strong> {ev.correctAnswer}
                          </div>
                          <MarkdownMathRenderer content={ev.explanation} />
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Link
                              href={`/learner/ask-doubt?chapterId=${encodeURIComponent(
                                q.chapterId
                              )}&questionId=${encodeURIComponent(q.id)}&attempted=${encodeURIComponent(
                                ev.submittedAnswer
                              )}&backUrl=/learner/practice`}
                              className="text-[#3765BC] font-semibold hover:underline inline-flex items-center gap-1"
                            >
                              <HelpCircle className="w-3.5 h-3.5" />
                              Ask Setu about this question
                            </Link>
                            <Link
                              href={ev.reviseHref}
                              className="text-[#2E7D4E] font-semibold hover:underline inline-flex items-center gap-1"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              Revise this topic
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* VIEW 4: STUDENT PRACTICE PROGRESS & SESSION HISTORY */}
        {portalView === 'PROGRESS' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="bg-white rounded-2xl border border-[#E2E8E0] p-4 shadow-xs">
                <div className="text-xs font-semibold text-[#5B6B60]">Questions Attempted</div>
                <div className="text-2xl font-extrabold text-[#18261E] mt-1">
                  {overview.progress.totalAttempted}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-[#E2E8E0] p-4 shadow-xs">
                <div className="text-xs font-semibold text-[#2E7D4E]">Correct Answers</div>
                <div className="text-2xl font-extrabold text-[#14532D] mt-1">
                  {overview.progress.totalCorrect}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-[#E2E8E0] p-4 shadow-xs">
                <div className="text-xs font-semibold text-[#3765BC]">Overall Accuracy</div>
                <div className="text-2xl font-extrabold text-[#1E3A8A] mt-1">
                  {overview.progress.overallAccuracy}%
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-[#E2E8E0] p-4 shadow-xs">
                <div className="text-xs font-semibold text-[#92400E]">Pending Mistakes</div>
                <div className="text-2xl font-extrabold text-[#92400E] mt-1">
                  {overview.counts.activeMistakeCount}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Subject Accuracy */}
              <section className="bg-white rounded-2xl border border-[#E2E8E0] p-5 space-y-3 shadow-xs">
                <h2 className="text-sm font-bold text-[#18261E] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#2E7D4E]" />
                  Subject-Wise Accuracy
                </h2>
                {overview.progress.subjectAccuracy.length === 0 ? (
                  <p className="text-xs text-[#5B6B60]">
                    Attempt your first practice question set to view subject-level accuracy.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {overview.progress.subjectAccuracy.map((sa) => (
                      <div key={sa.subjectId} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>{sa.subjectName}</span>
                          <span>
                            {sa.correct}/{sa.attempted} ({sa.accuracy}%)
                          </span>
                        </div>
                        <div className="h-2 bg-[#EEF2EE] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#2E7D4E] rounded-full"
                            style={{ width: `${sa.accuracy}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Completed Practice Sessions */}
              <section className="bg-white rounded-2xl border border-[#E2E8E0] p-5 space-y-3 shadow-xs">
                <h2 className="text-sm font-bold text-[#18261E] flex items-center gap-2">
                  <History className="w-4 h-4 text-[#3765BC]" />
                  Recent Practice Sets
                </h2>
                {overview.progress.completedSessions.length === 0 ? (
                  <p className="text-xs text-[#5B6B60]">No completed practice sets yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {overview.progress.completedSessions.map((ps) => (
                      <div
                        key={ps.id}
                        className="p-3 rounded-xl border border-[#E2E8E0] bg-[#FAFBF9] flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#18261E] truncate">
                            {ps.subjectName} {ps.chapterTitle ? `· ${ps.chapterTitle}` : ''}
                          </div>
                          <div className="text-[11px] text-[#5B6B60]">
                            {MODE_LABELS[ps.mode as PracticeMode] || ps.mode} · {ps.correctAnswers}/
                            {ps.totalQuestions} ({ps.accuracy}%) · {formatDuration(ps.timeTakenSeconds)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleOpenPastSessionReview(ps.id)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-[#D4DFD5] hover:border-[#2E7D4E] text-xs font-semibold text-[#2E7D4E] cursor-pointer shrink-0"
                        >
                          Review
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* VIEW 5: PAST SESSION REVIEW */}
        {portalView === 'REVIEW_PAST' && pastReview && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="bg-white rounded-2xl border border-[#E2E8E0] p-5 flex items-center justify-between gap-3 shadow-xs">
              <div>
                <h2 className="text-base font-bold text-[#18261E]">
                  Completed Practice Review ({pastReview.session.correctAnswers}/{pastReview.session.totalQuestions} ·{' '}
                  {Math.round(pastReview.session.accuracy)}%)
                </h2>
                <p className="text-xs text-[#5B6B60]">
                  Time: {formatDuration(pastReview.session.timeTakenSeconds)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPortalView('PROGRESS')}
                className="px-3.5 py-2 rounded-xl border border-[#E2E8E0] bg-[#FAFBF9] text-xs font-semibold text-[#18261E] cursor-pointer inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Progress
              </button>
            </div>

            <div className="space-y-3">
              {pastReview.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#E2E8E0] p-4 sm:p-5 space-y-2 text-xs shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#18261E]">
                      Q{idx + 1} · {item.subjectName} · {item.chapterTitle}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        item.isCorrect ? 'bg-[#EEF7F0] text-[#2E7D4E]' : 'bg-[#FEF2F2] text-[#991B1B]'
                      }`}
                    >
                      {item.isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>
                  <MarkdownMathRenderer content={item.questionText} />
                  <div className="text-[#4E5C53]">
                    <strong>Your Answer:</strong> {item.submittedAnswer} ·{' '}
                    <strong>Correct Answer:</strong> {item.correctAnswer}
                  </div>
                  <MarkdownMathRenderer content={item.explanation} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
