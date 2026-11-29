import { prisma } from '@/lib/db/prisma';
import { AuthSessionUser } from '@/lib/auth/session';
import { GoogleGenAI } from '@google/genai';
import { getGeminiConfig } from '@/lib/ai/gemini-service';
import { filterVisibleSubjects, normalizeSubjectGroup } from '@/lib/learning/video-counts';
import { getCanonicalSubjectSlug } from '@/lib/learning/video-filters';

export type PracticeMode =
  | 'QUICK_PRACTICE'
  | 'CHAPTER_PRACTICE'
  | 'MIXED_PRACTICE'
  | 'EXAM_PRACTICE'
  | 'PYQ_MODE'
  | 'REVISE_MISTAKES';

export interface PracticeQuestionClientDTO {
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
  // Note: correctAnswer & explanation are intentionally omitted before submission in practice mode
}

export function getAllowedQuestionFormatsForSubject(subjectName: string, classNumber: number): string[] {
  const s = (subjectName || '').toLowerCase();
  if (s.includes('math')) {
    return classNumber >= 9
      ? ['MCQ', 'NUMERICAL', 'ASSERTION_REASON', 'CASE_BASED', 'COMPETENCY_BASED', 'TRUE_FALSE', 'SHORT_ANSWER']
      : ['MCQ', 'NUMERICAL', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'MATCH_FOLLOWING'];
  }
  if (s.includes('science') && !s.includes('social')) {
    return classNumber >= 9
      ? ['MCQ', 'ASSERTION_REASON', 'CASE_BASED', 'NUMERICAL', 'SHORT_ANSWER', 'COMPETENCY_BASED', 'TRUE_FALSE']
      : ['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'MATCH_FOLLOWING', 'COMPETENCY_BASED'];
  }
  if (s.includes('social')) {
    return classNumber >= 9
      ? ['MCQ', 'ASSERTION_REASON', 'CASE_BASED', 'SHORT_ANSWER', 'LONG_ANSWER', 'COMPETENCY_BASED']
      : ['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'MATCH_FOLLOWING'];
  }
  if (s.includes('kaushal') || s.includes('art') || s.includes('physical') || s.includes('information') || s.includes('computer') || s.includes('artificial')) {
    return ['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'APPLICATION_BASED', 'COMPETENCY_BASED'];
  }
  // Languages: English, Hindi, Sanskrit
  return ['MCQ', 'FILL_BLANK', 'TRUE_FALSE', 'SHORT_ANSWER', 'LONG_ANSWER', 'COMPETENCY_BASED'];
}

export async function resolvePracticeLearner(user: AuthSessionUser) {
  let learner = await prisma.learner.findFirst({
    where: user.learnerId ? { id: user.learnerId } : { userId: user.id },
  });

  if (!learner && user.role === 'LEARNER') {
    const firstInst = await prisma.institution.findFirst();
    learner = await prisma.learner.create({
      data: {
        userId: user.id,
        displayName: user.name || 'Learner',
        classLevel: user.classLevel || 8,
        institutionId: firstInst?.id || 'inst-default',
        rollAlias: `LRN-${Math.floor(100 + Math.random() * 900)}`,
      },
    });
  }

  // Strictly enforce server classLevel (defaults to 8 only for non-learner preview)
  const classNumber = learner?.classLevel || user.classLevel || 8;
  const classRecord = await prisma.class.findUnique({ where: { classNumber } });

  let selectedOptionalCodes: string[] = [];
  if (learner?.selectedOptionalSubjectsJson) {
    try {
      const parsed = JSON.parse(learner.selectedOptionalSubjectsJson);
      if (Array.isArray(parsed)) selectedOptionalCodes = parsed.map(String);
    } catch { }
  }
  if (learner?.hindiCourseVariant) {
    selectedOptionalCodes.push(learner.hindiCourseVariant);
  }

  return {
    learner,
    learnerId: learner?.id || null,
    classNumber,
    classId: classRecord?.id || '',
    isAdmin: user.role === 'ADMIN',
    selectedOptionalCodes,
    mathVariant: learner?.mathVariant || 'Standard',
    hindiCourseVariant: learner?.hindiCourseVariant || 'Course A',
    englishCourseVariant: learner?.englishCourseVariant || 'Language & Literature',
    sanskritCourseVariant: learner?.sanskritCourseVariant || 'Shemushi',
  };
}

export async function getPracticePortalOverview(user: AuthSessionUser) {
  const ctx = await resolvePracticeLearner(user);

  const classData = await prisma.class.findUnique({
    where: { classNumber: ctx.classNumber },
    include: {
      subjects: {
        orderBy: { order: 'asc' },
        include: {
          chapters: {
            where: { syllabusStatus: 'CURRENT_2026_27' },
            orderBy: { chapterNumber: 'asc' },
            include: {
              topics: {
                where: { syllabusStatus: 'CURRENT_2026_27' },
                orderBy: { order: 'asc' },
                select: { id: true, name: true },
              },
              _count: { select: { questions: true } },
            },
          },
        },
      },
    },
  });

  const visibleSubjects = filterVisibleSubjects(classData?.subjects || [], {
    selectedOptionalCodes: ctx.selectedOptionalCodes,
    includeAllOptionals: ctx.isAdmin,
  });

  const visibleSubjectIds = new Set(visibleSubjects.map((s) => s.id));

  // Count distinct PYQs & total validated questions per visible subject
  const allClassQuestions = await prisma.question.findMany({
    where: {
      classId: ctx.classId,
      subjectId: { in: Array.from(visibleSubjectIds) },
    },
    select: {
      id: true,
      subjectId: true,
      chapterId: true,
      topicId: true,
      questionFormat: true,
      isPyq: true,
      mathVariant: true,
      courseVariant: true,
    },
  });

  const pyqCount = allClassQuestions.filter((q) => q.isPyq).length;

  // Compute learner-specific mistake count, accuracy, subject/chapter/topic stats & past sessions
  let attempts: Array<{
    id: string;
    questionId: string;
    isCorrect: boolean;
    score: number;
    timeTakenSeconds: number;
    createdAt: Date;
    question: {
      subjectId: string | null;
      chapterId: string;
      topicId: string | null;
      chapter: { title: string; subject: { name: string } };
    };
  }> = [];

  let pastSessions: Array<{
    id: string;
    mode: string;
    subjectId: string | null;
    chapterId: string | null;
    totalQuestions: number;
    correctAnswers: number;
    score: number;
    maxScore: number;
    accuracy: number;
    timeTakenSeconds: number;
    completedAt: Date | null;
    createdAt: Date;
  }> = [];

  if (ctx.learnerId) {
    [attempts, pastSessions] = await Promise.all([
      prisma.practiceAttempt.findMany({
        where: {
          learnerId: ctx.learnerId,
          question: { classId: ctx.classId },
        },
        include: {
          question: {
            select: {
              subjectId: true,
              chapterId: true,
              topicId: true,
              chapter: { select: { title: true, subject: { select: { name: true } } } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 400,
      }),
      prisma.practiceSession.findMany({
        where: {
          learnerId: ctx.learnerId,
          classId: ctx.classId,
          completedAt: { not: null },
        },
        orderBy: { completedAt: 'desc' },
        take: 20,
      }),
    ]);
  }

  // Latest attempt status per question to determine actual unrevised mistakes
  const latestByQuestion = new Map<string, boolean>();
  for (const a of attempts) {
    if (!latestByQuestion.has(a.questionId)) {
      latestByQuestion.set(a.questionId, a.isCorrect);
    }
  }
  const activeMistakeCount = Array.from(latestByQuestion.values()).filter((ok) => !ok).length;

  const subjectAccMap = new Map<string, { name: string; total: number; correct: number }>();
  const chapterAccMap = new Map<string, { title: string; subjectName: string; total: number; correct: number }>();
  const topicAccMap = new Map<string, { total: number; correct: number }>();

  let totalAttempted = 0;
  let totalCorrect = 0;

  for (const a of attempts) {
    totalAttempted++;
    if (a.isCorrect) totalCorrect++;

    const sId = a.question.subjectId || a.question.chapter.subject.name;
    const sEntry = subjectAccMap.get(sId) || { name: a.question.chapter.subject.name, total: 0, correct: 0 };
    sEntry.total++;
    if (a.isCorrect) sEntry.correct++;
    subjectAccMap.set(sId, sEntry);

    const chEntry = chapterAccMap.get(a.question.chapterId) || {
      title: a.question.chapter.title,
      subjectName: a.question.chapter.subject.name,
      total: 0,
      correct: 0,
    };
    chEntry.total++;
    if (a.isCorrect) chEntry.correct++;
    chapterAccMap.set(a.question.chapterId, chEntry);

    if (a.question.topicId) {
      const tEntry = topicAccMap.get(a.question.topicId) || { total: 0, correct: 0 };
      tEntry.total++;
      if (a.isCorrect) tEntry.correct++;
      topicAccMap.set(a.question.topicId, tEntry);
    }
  }

  const subjectsDTO = visibleSubjects.map((s) => {
    const qCount = allClassQuestions.filter((q) => q.subjectId === s.id).length;
    return {
      id: s.id,
      name: s.name,
      code: s.code,
      bookName: s.bookName,
      subjectGroup: normalizeSubjectGroup(s),
      isOptional: Boolean(s.isOptional),
      questionCount: qCount,
      allowedFormats: getAllowedQuestionFormatsForSubject(s.name, ctx.classNumber),
      chapters: s.chapters.map((ch) => ({
        id: ch.id,
        chapterNumber: ch.chapterNumber,
        title: ch.title,
        questionCount: ch._count.questions,
        topics: ch.topics,
      })),
    };
  });

  const subjectById = new Map(subjectsDTO.map((s) => [s.id, s.name]));
  const chapterById = new Map(
    subjectsDTO.flatMap((s) => s.chapters.map((c) => [c.id, `Ch ${c.chapterNumber}: ${c.title}`]))
  );

  return {
    classNumber: ctx.classNumber,
    academicSession: '2026-27',
    learnerPreferences: {
      mathVariant: ctx.mathVariant,
      hindiCourseVariant: ctx.hindiCourseVariant,
      englishCourseVariant: ctx.englishCourseVariant,
      sanskritCourseVariant: ctx.sanskritCourseVariant,
    },
    subjects: subjectsDTO,
    availableModes: {
      quickPractice: allClassQuestions.length > 0,
      chapterPractice: allClassQuestions.length > 0,
      mixedPractice: subjectsDTO.filter((s) => s.questionCount > 0).length >= 2,
      examPractice: allClassQuestions.some(
        (q) =>
          ['ASSERTION_REASON', 'CASE_BASED', 'COMPETENCY_BASED', 'NUMERICAL', 'SHORT_ANSWER', 'MCQ'].includes(
            q.questionFormat
          )
      ),
      pyqMode: pyqCount > 0,
      reviseMistakes: activeMistakeCount > 0,
    },
    counts: {
      totalQuestions: allClassQuestions.length,
      pyqCount,
      activeMistakeCount,
    },
    progress: {
      totalAttempted,
      totalCorrect,
      totalIncorrect: totalAttempted - totalCorrect,
      overallAccuracy: totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0,
      subjectAccuracy: Array.from(subjectAccMap.entries()).map(([id, v]) => ({
        subjectId: id,
        subjectName: v.name,
        attempted: v.total,
        correct: v.correct,
        accuracy: Math.round((v.correct / v.total) * 100),
      })),
      chapterAccuracy: Array.from(chapterAccMap.entries())
        .slice(0, 12)
        .map(([id, v]) => ({
          chapterId: id,
          chapterTitle: v.title,
          subjectName: v.subjectName,
          attempted: v.total,
          correct: v.correct,
          accuracy: Math.round((v.correct / v.total) * 100),
        })),
      completedSessions: pastSessions.map((ps) => ({
        id: ps.id,
        mode: ps.mode,
        subjectName: ps.subjectId ? subjectById.get(ps.subjectId) || 'Mixed Subjects' : 'Mixed Subjects',
        chapterTitle: ps.chapterId ? chapterById.get(ps.chapterId) || null : null,
        totalQuestions: ps.totalQuestions,
        correctAnswers: ps.correctAnswers,
        score: ps.score,
        maxScore: ps.maxScore,
        accuracy: Math.round(ps.accuracy),
        timeTakenSeconds: ps.timeTakenSeconds,
        completedAt: ps.completedAt ? ps.completedAt.toISOString() : ps.createdAt.toISOString(),
      })),
    },
  };
}

export async function queryPracticeQuestions(
  user: AuthSessionUser,
  params: {
    subjectId?: string;
    chapterId?: string;
    topicId?: string;
    difficulty?: string;
    questionFormat?: string;
    mode?: PracticeMode;
    limit?: number;
  }
): Promise<PracticeQuestionClientDTO[]> {
  const ctx = await resolvePracticeLearner(user);
  if (!ctx.classId) return [];

  const mode = params.mode || 'QUICK_PRACTICE';
  const limit = Math.min(25, Math.max(1, params.limit || (mode === 'QUICK_PRACTICE' ? 5 : mode === 'CHAPTER_PRACTICE' ? 12 : 10)));

  let mistakeQuestionIds: string[] | undefined;
  if (mode === 'REVISE_MISTAKES') {
    if (!ctx.learnerId) return [];
    const latestAttempts = await prisma.practiceAttempt.findMany({
      where: {
        learnerId: ctx.learnerId,
        question: { classId: ctx.classId },
      },
      orderBy: { createdAt: 'desc' },
      select: { questionId: true, isCorrect: true },
      take: 400,
    });
    const latestMap = new Map<string, boolean>();
    for (const a of latestAttempts) {
      if (!latestMap.has(a.questionId)) latestMap.set(a.questionId, a.isCorrect);
    }
    mistakeQuestionIds = Array.from(latestMap.entries())
      .filter(([, ok]) => !ok)
      .map(([id]) => id);
    if (mistakeQuestionIds.length === 0) return [];
  }

  const where: any = {
    classId: ctx.classId, // Strict server class isolation
    ...(params.subjectId && params.subjectId !== 'ALL' ? { subjectId: params.subjectId } : {}),
    ...(params.chapterId && params.chapterId !== 'ALL' ? { chapterId: params.chapterId } : {}),
    ...(params.topicId && params.topicId !== 'ALL' ? { topicId: params.topicId } : {}),
    ...(params.difficulty && params.difficulty !== 'ALL' ? { difficulty: params.difficulty } : {}),
    ...(params.questionFormat && params.questionFormat !== 'ALL' ? { questionFormat: params.questionFormat } : {}),
    ...(mode === 'PYQ_MODE' ? { isPyq: true, verificationStatus: 'OFFICIAL_PYQ' } : {}),
    ...(mistakeQuestionIds ? { id: { in: mistakeQuestionIds } } : {}),
  };

  if (mode === 'EXAM_PRACTICE' && !params.questionFormat) {
    where.questionFormat = {
      in: ['MCQ', 'ASSERTION_REASON', 'CASE_BASED', 'COMPETENCY_BASED', 'NUMERICAL', 'SHORT_ANSWER'],
    };
  }

  const rawQuestions = await prisma.question.findMany({
    where,
    include: {
      chapter: {
        include: {
          subject: true,
          topics: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: [{ isPyq: mode === 'PYQ_MODE' ? 'desc' : 'asc' }, { createdAt: 'asc' }],
    take: mode === 'MIXED_PRACTICE' ? 80 : 60,
  });

  // Apply Class 10 course variant compatibility filter (Basic/Standard Math, Course A/B Hindi)
  const variantFiltered = rawQuestions.filter((q) => {
    const codeUpper = q.chapter.subject.code.toUpperCase();
    if (ctx.classNumber === 10 && codeUpper.startsWith('MATH') && q.mathVariant) {
      if (q.mathVariant !== 'Combined' && q.mathVariant.toLowerCase() !== ctx.mathVariant.toLowerCase()) {
        return false;
      }
    }
    if (ctx.classNumber === 10 && codeUpper.startsWith('HIN') && q.courseVariant) {
      if (q.courseVariant.toLowerCase() !== ctx.hindiCourseVariant.toLowerCase()) {
        return false;
      }
    }
    return true;
  });

  let selected = variantFiltered;
  if (mode === 'MIXED_PRACTICE') {
    // Round-robin across subjects for genuine mixed practice
    const bySubj = new Map<string, typeof variantFiltered>();
    for (const q of variantFiltered) {
      const sid = q.subjectId || q.chapter.subjectId;
      if (!bySubj.has(sid)) bySubj.set(sid, []);
      bySubj.get(sid)!.push(q);
    }
    const mixed: typeof variantFiltered = [];
    const queues = Array.from(bySubj.values());
    let round = 0;
    while (mixed.length < limit && queues.some((arr) => arr.length > round)) {
      for (const arr of queues) {
        if (arr[round] && mixed.length < limit) mixed.push(arr[round]);
      }
      round++;
    }
    selected = mixed;
  } else {
    selected = variantFiltered.slice(0, limit);
  }

  return selected.map((q) => {
    let options: string[] = [];
    try {
      const parsed = JSON.parse(q.optionsJson || '[]');
      if (Array.isArray(parsed)) options = parsed.map(String);
    } catch { }

    const matchedTopic = q.topicId
      ? q.chapter.topics.find((t) => t.id === q.topicId)
      : q.chapter.topics[0];

    return {
      id: q.id,
      chapterId: q.chapterId,
      subjectId: q.subjectId || q.chapter.subjectId,
      subjectName: q.chapter.subject.name,
      subjectCode: q.chapter.subject.code,
      chapterNumber: q.chapter.chapterNumber,
      chapterTitle: q.chapter.title,
      topicId: matchedTopic?.id || q.topicId || null,
      topicName: matchedTopic?.name || null,
      questionFormat: q.questionFormat || q.type,
      difficulty: q.difficulty,
      questionText: q.questionText,
      options,
      source: q.source || 'NCERT 2026-27',
      sourceReference: q.sourceReference,
      verificationStatus: q.verificationStatus || 'CURATED_NCERT',
      isPyq: q.isPyq,
      examYear: q.examYear,
      setNumber: q.setNumber,
      mathVariant: q.mathVariant,
      courseVariant: q.courseVariant,
    };
  });
}

function normalizeAnswerText(val: string): string {
  return String(val || '')
    .trim()
    .replace(/^\$+|\$+$/g, '')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function parseNumericValue(val: string): number | null {
  const cleaned = normalizeAnswerText(val).replace(/[^0-9.\-/]/g, '');
  if (!cleaned) return null;
  if (cleaned.includes('/')) {
    const [num, den] = cleaned.split('/').map(Number);
    if (!Number.isNaN(num) && !Number.isNaN(den) && den !== 0) return num / den;
  }
  const n = Number(cleaned);
  return Number.isNaN(n) ? null : n;
}

export async function evaluatePracticeSubmission(
  user: AuthSessionUser,
  params: {
    questionId: string;
    submittedAnswer: string;
    sessionId?: string;
    timeTakenSeconds?: number;
  }
) {
  const ctx = await resolvePracticeLearner(user);
  const question = await prisma.question.findUnique({
    where: { id: params.questionId },
    include: {
      chapter: {
        include: { subject: true },
      },
    },
  });

  if (!question) {
    return { success: false as const, error: 'Question not found.', status: 404 };
  }

  // Server authorization check: student can ONLY submit questions belonging to their class
  if (question.classId && ctx.classId && question.classId !== ctx.classId && !ctx.isAdmin) {
    return { success: false as const, error: 'You can only answer questions for your enrolled class.', status: 403 };
  }

  const submitted = (params.submittedAnswer || '').trim();
  if (!submitted) {
    return { success: false as const, error: 'Please provide an answer before submitting.', status: 400 };
  }

  let acceptedList: string[] = [question.correctAnswer];
  if (question.acceptedAnswersJson) {
    try {
      const parsed = JSON.parse(question.acceptedAnswersJson);
      if (Array.isArray(parsed)) acceptedList = Array.from(new Set([question.correctAnswer, ...parsed.map(String)]));
    } catch { }
  }

  const fmt = (question.questionFormat || question.type).toUpperCase();
  const normSub = normalizeAnswerText(submitted);

  let isCorrect = false;
  let score = 0;
  let aiFeedback: string | null = null;

  if (['SHORT_ANSWER', 'LONG_ANSWER', 'APPLICATION_BASED'].includes(fmt)) {
    const keywordMatches = acceptedList.filter((kw) => {
      const normKw = normalizeAnswerText(kw);
      return normKw.length >= 3 && normSub.includes(normKw);
    });

    if (keywordMatches.length > 0 && normSub.length >= 6) {
      isCorrect = true;
      score = 1;
    } else if (normSub === normalizeAnswerText(question.correctAnswer)) {
      isCorrect = true;
      score = 1;
    } else {
      // Try AI rubric evaluation cleanly when configured
      const cfg = getGeminiConfig();
      if (cfg && normSub.length >= 6) {
        try {
          const ai = new GoogleGenAI({ apiKey: cfg.apiKey, apiVersion: 'v1beta' });
          const evalRes = await ai.models.generateContent({
            model: cfg.model,
            contents: [
              'Evaluate this Class 6-10 student text answer fairly against the NCERT solution.',
              `Question: ${question.questionText}`,
              `Official Solution: ${question.correctAnswer}`,
              question.markingRubric ? `Rubric: ${question.markingRubric}` : '',
              `Student Answer: ${submitted}`,
              'Return ONLY JSON: {"isCorrect": boolean, "score": 0 or 0.5 or 1, "feedback": "Concise 1-2 sentence explanation of what was right or missed."}',
            ]
              .filter(Boolean)
              .join('\n'),
            config: {
              temperature: 0.1,
              responseMimeType: 'application/json',
              abortSignal: AbortSignal.timeout(12000),
            },
          });
          const parsedEval = JSON.parse((evalRes.text || '{}').trim());
          if (typeof parsedEval.isCorrect === 'boolean') {
            isCorrect = parsedEval.isCorrect;
            score = typeof parsedEval.score === 'number' ? Math.max(0, Math.min(1, parsedEval.score)) : isCorrect ? 1 : 0;
            aiFeedback = typeof parsedEval.feedback === 'string' ? parsedEval.feedback : null;
          }
        } catch {
          // Graceful deterministic fallback
        }
      }
    }
  } else if (fmt === 'NUMERICAL') {
    const subNum = parseNumericValue(submitted);
    const ansNum = parseNumericValue(question.correctAnswer);
    if (subNum !== null && ansNum !== null && Math.abs(subNum - ansNum) < 1e-4) {
      isCorrect = true;
      score = 1;
    } else {
      isCorrect = acceptedList.some((a) => normalizeAnswerText(a) === normSub);
      score = isCorrect ? 1 : 0;
    }
  } else {
    isCorrect = acceptedList.some((a) => normalizeAnswerText(a) === normSub);
    score = isCorrect ? 1 : 0;
  }

  let attemptId: string | undefined;
  if (ctx.learnerId) {
    const attempt = await prisma.practiceAttempt.create({
      data: {
        learnerId: ctx.learnerId,
        questionId: question.id,
        sessionId: params.sessionId || null,
        submittedAnswer: submitted.slice(0, 1500),
        isCorrect,
        score,
        aiFeedback,
        timeTakenSeconds: Math.max(1, Math.min(3600, params.timeTakenSeconds || 30)),
      },
    });
    attemptId = attempt.id;
  }

  const subjectSlug = getCanonicalSubjectSlug({
    code: question.chapter.subject.code,
    name: question.chapter.subject.name,
  });

  return {
    success: true as const,
    attemptId,
    isCorrect,
    score,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
    aiFeedback,
    mistakeNote: isCorrect
      ? null
      : `You answered "${submitted}". Review why "${question.correctAnswer}" satisfies the ${question.chapter.title} concept below.`,
    reviseHref: `/learn/${ctx.classNumber}/${subjectSlug}/${question.chapterId}`,
  };
}
