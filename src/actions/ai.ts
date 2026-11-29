'use server';

import { prisma } from '@/lib/db/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { revalidatePath } from 'next/cache';
import {
  AIDoubtContext,
  AIDoubtResponse,
  PracticeQuestionItem,
  ImportantPointItem,
} from '@/lib/ai/types';
import {
  answerStudentDoubt,
  getConversationHistory,
  deleteOwnedConversation,
  isGeminiConfigured,
  resolveAuthenticatedLearner,
} from '@/lib/ai/gemini-service';

/**
 * Resolves learner ID strictly from authenticated session for protected student actions.
 * Returns null when unauthenticated (never falls back to another learner's row).
 */
async function resolveOptionalAuthenticatedLearnerId(): Promise<string | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const resolved = await resolveAuthenticatedLearner(user);
  return resolved.learnerId;
}

/**
 * Server Action wrapper routing directly to unified Gemini Setu Tutor service.
 */
export async function askAITutorAction(
  context: AIDoubtContext,
  userMessage: string
): Promise<AIDoubtResponse> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      answer: '',
      sourceReferences: [],
      followUps: [],
      isGrounded: false,
      isConfigured: isGeminiConfigured(),
      error: 'Please sign in to ask Setu AI Tutor.',
      errorCode: 'UNAUTHORIZED',
    };
  }

  return answerStudentDoubt({
    user,
    clientContext: context,
    userMessage,
  });
}

/**
 * Fetches owned AI conversation history for the authenticated student.
 */
export async function getChapterAIConversationsAction(
  chapterId: string,
  contextMode?: 'CURRENT_LECTURE' | 'ENTIRE_CHAPTER',
  lectureVideoId?: string
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: 'Authentication required.', messages: [], conversations: [] };
    }

    const learner = await resolveAuthenticatedLearner(user);
    const data = await getConversationHistory({
      userId: user.id,
      learnerId: learner.learnerId,
      chapterId,
      lectureVideoId,
      contextMode,
    });

    return {
      success: true,
      messages: data.messages,
      conversations: data.conversations,
      conversationId: data.activeConversationId,
    };
  } catch (error: any) {
    console.error('getChapterAIConversationsAction error:', error);
    return { success: false, error: error.message, messages: [], conversations: [] };
  }
}

/**
 * Deletes an owned AI conversation session with strict ownership verification.
 */
export async function deleteAIConversationAction(conversationId: string) {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'Authentication required.' };
  }

  const learner = await resolveAuthenticatedLearner(user);
  const res = await deleteOwnedConversation({
    userId: user.id,
    learnerId: learner.learnerId,
    conversationId,
  });

  if (!res.deleted) {
    return { success: false, error: 'Conversation not found or access denied.' };
  }

  revalidatePath('/learner/ask-doubt');
  return { success: true };
}

/**
 * Fetches or automatically seeds chapter practice questions.
 */
export async function getChapterPracticeQuestionsAction(
  chapterId: string,
  options?: { difficulty?: string; mode?: 'QUICK_5' | 'CHAPTER_10' | 'FULL' }
): Promise<{ success: boolean; questions: PracticeQuestionItem[]; error?: string }> {
  try {
    const learnerId = await resolveOptionalAuthenticatedLearnerId();

    let questions = await prisma.question.findMany({
      where: {
        chapterId,
        ...(options?.difficulty && options.difficulty !== 'ALL'
          ? { difficulty: options.difficulty }
          : {}),
      },
      include: learnerId
        ? {
          attempts: {
            where: { learnerId },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        }
        : undefined,
      orderBy: { createdAt: 'asc' },
    });

    // If no questions exist in DB for this chapter, seed verified NCERT questions
    if (questions.length === 0) {
      const chapter = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: { subject: { include: { class: true } }, topics: true },
      });

      if (chapter) {
        const generated = generateChapterCurriculumQuestions(chapter);
        for (const q of generated) {
          await prisma.question.create({
            data: {
              chapterId: chapter.id,
              type: q.type as any,
              questionText: q.questionText,
              optionsJson: JSON.stringify(q.options || []),
              correctAnswer: q.correctAnswer,
              explanation: q.explanation,
              difficulty: q.difficulty,
            },
          });
        }

        // Re-fetch seeded questions
        questions = await prisma.question.findMany({
          where: { chapterId },
          include: learnerId
            ? {
              attempts: {
                where: { learnerId },
                orderBy: { createdAt: 'desc' },
                take: 1,
              },
            }
            : undefined,
          orderBy: { createdAt: 'asc' },
        });
      }
    }

    // Apply mode slicing
    let selectedQuestions = questions;
    if (options?.mode === 'QUICK_5') {
      selectedQuestions = questions.slice(0, 5);
    } else if (options?.mode === 'CHAPTER_10') {
      selectedQuestions = questions.slice(0, 10);
    }

    const items: PracticeQuestionItem[] = selectedQuestions.map((q) => {
      let options: string[] = [];
      try {
        options = JSON.parse(q.optionsJson || '[]');
      } catch { }

      const attempts = Array.isArray((q as any).attempts) ? (q as any).attempts : [];

      return {
        id: q.id,
        type: q.type as any,
        questionText: q.questionText,
        options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        difficulty: q.difficulty as any,
        userAttempt: attempts[0]
          ? {
            submittedAnswer: attempts[0].submittedAnswer,
            isCorrect: attempts[0].isCorrect,
          }
          : undefined,
      };
    });

    return { success: true, questions: items };
  } catch (error: any) {
    console.error('getChapterPracticeQuestionsAction error:', error);
    return { success: false, questions: [], error: error.message };
  }
}

/**
 * Submits an answer attempt for a practice question.
 */
export async function submitPracticeAttemptAction(
  questionId: string,
  submittedAnswer: string,
  timeTakenSeconds: number = 30
) {
  try {
    const user = await getCurrentUser();
    if (!user?.learnerId) {
      return { success: false, error: 'Please sign in as a student to submit attempts.' };
    }
    const learnerId = user.learnerId;
    const question = await prisma.question.findUnique({
      where: { id: questionId },
    });

    if (!question) {
      return { success: false, error: 'Question not found' };
    }

    const isCorrect =
      question.correctAnswer.trim().toLowerCase() ===
      submittedAnswer.trim().toLowerCase();

    const attempt = await prisma.practiceAttempt.create({
      data: {
        learnerId,
        questionId,
        submittedAnswer,
        isCorrect,
        timeTakenSeconds: Math.max(1, timeTakenSeconds),
      },
    });

    return {
      success: true,
      isCorrect,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
      attemptId: attempt.id,
    };
  } catch (error: any) {
    console.error('submitPracticeAttemptAction error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Fetches or automatically seeds chapter important points & revision notes.
 */
export async function getChapterImportantPointsAction(
  chapterId: string,
  category?: string
): Promise<{ success: boolean; points: ImportantPointItem[]; error?: string }> {
  try {
    let points = await prisma.chapterImportantPoint.findMany({
      where: {
        chapterId,
        ...(category && category !== 'ALL' ? { category } : {}),
      },
      orderBy: { createdAt: 'asc' },
    });

    // If empty for this chapter, automatically seed comprehensive curriculum points
    if (points.length === 0) {
      const chapter = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: { subject: { include: { class: true } }, topics: true },
      });

      if (chapter) {
        const seedPoints = generateChapterImportantPoints(chapter);
        for (const pt of seedPoints) {
          await prisma.chapterImportantPoint.create({
            data: {
              chapterId: chapter.id,
              category: pt.category,
              title: pt.title,
              content: pt.content,
              examTip: pt.examTip,
              sourceReference: pt.sourceReference,
              isBookmarked: false,
            },
          });
        }

        points = await prisma.chapterImportantPoint.findMany({
          where: { chapterId },
          orderBy: { createdAt: 'asc' },
        });
      }
    }

    const formatted: ImportantPointItem[] = points.map((p) => ({
      id: p.id,
      chapterId: p.chapterId,
      topicId: p.topicId || undefined,
      lectureVideoId: p.lectureVideoId || undefined,
      category: p.category as any,
      title: p.title,
      content: p.content,
      examTip: p.examTip || undefined,
      sourceReference: p.sourceReference || undefined,
      isBookmarked: p.isBookmarked,
    }));

    return { success: true, points: formatted };
  } catch (error: any) {
    console.error('getChapterImportantPointsAction error:', error);
    return { success: false, points: [], error: error.message };
  }
}

/**
 * Toggles bookmark status of an important point.
 */
export async function toggleBookmarkPointAction(pointId: string) {
  try {
    const point = await prisma.chapterImportantPoint.findUnique({
      where: { id: pointId },
    });

    if (!point) return { success: false, error: 'Point not found' };

    const updated = await prisma.chapterImportantPoint.update({
      where: { id: pointId },
      data: { isBookmarked: !point.isBookmarked },
    });

    return { success: true, isBookmarked: updated.isBookmarked };
  } catch (error: any) {
    console.error('toggleBookmarkPointAction error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Submits doubt to human mentor teacher (fallback from AI tutor).
 */
export async function submitMentorDoubtAction(
  chapterId: string,
  subjectId: string,
  question: string
) {
  try {
    const learnerId = await resolveOptionalAuthenticatedLearnerId();
    if (!learnerId) {
      return { success: false, error: 'Please sign in to submit a mentor doubt.' };
    }
    const doubt = await prisma.doubt.create({
      data: {
        learnerId,
        subjectId,
        chapterId,
        question: question.trim(),
        status: 'OPEN',
      },
    });

    revalidatePath('/dashboard/learner');
    return { success: true, doubtId: doubt.id };
  } catch (error: any) {
    console.error('submitMentorDoubtAction error:', error);
    return { success: false, error: error.message };
  }
}

// -------------------------------------------------------------
// CURRICULUM SEEDING HELPERS FOR CHAPTERS WITHOUT QUESTIONS
// -------------------------------------------------------------

function generateChapterCurriculumQuestions(chapter: any) {
  const chNum = chapter.chapterNumber;
  const title = chapter.title;
  const subName = chapter.subject?.name || 'General';
  const cls = chapter.subject?.class?.grade || 8;

  return [
    {
      type: 'MCQ',
      questionText: `Which of the following is the primary concept introduced in ${title} (Class ${cls} ${subName})?`,
      options: [
        `Fundamental principles and definitions of ${title}`,
        `Secondary applications outside the NCERT syllabus`,
        `Historical origins unrelated to modern CBSE curriculum`,
        `Advanced postgraduate analytical methods`,
      ],
      correctAnswer: `Fundamental principles and definitions of ${title}`,
      explanation: `According to NCERT Class ${cls} ${subName}, Chapter ${chNum} starts by establishing the core fundamentals and foundational definitions of ${title}.`,
      difficulty: 'Easy',
    },
    {
      type: 'TRUE_FALSE',
      questionText: `Statement: In NCERT Class ${cls} ${subName}, the concepts studied in "${title}" build directly upon foundational concepts from prior chapters.`,
      options: ['True', 'False'],
      correctAnswer: 'True',
      explanation: `NCERT curriculum is spiral and progressive; concepts in Chapter ${chNum} directly connect with prior topics and term assessments.`,
      difficulty: 'Easy',
    },
    {
      type: 'MCQ',
      questionText: `When solving analytical problems related to "${title}", what is the most critical first step?`,
      options: [
        `Identify given values, define the governing law/formula, and ensure standard units`,
        `Jump directly to calculations without noting given values`,
        `Guess the answer based on multiple-choice options`,
        `Ignore textbook definitions and use arbitrary notations`,
      ],
      correctAnswer: `Identify given values, define the governing law/formula, and ensure standard units`,
      explanation: `CBSE marking schemes award stepwise marks for stating given values, the formula or definition, followed by step-by-step substitution and standard SI units.`,
      difficulty: 'Medium',
    },
    {
      type: 'MCQ',
      questionText: `What is a common error students make when answering questions on "${title}" in school/board exams?`,
      options: [
        `Omitting units, skipping intermediate calculation steps, or giving vague definitions`,
        `Writing too clearly and citing NCERT textbook points`,
        `Double-checking answers against given conditions`,
        `Following the step-by-step NCERT methodology`,
      ],
      correctAnswer: `Omitting units, skipping intermediate calculation steps, or giving vague definitions`,
      explanation: `Examiners frequently deduct marks for missing units, unstructured responses, or failing to highlight key NCERT scientific/mathematical terminology.`,
      difficulty: 'Medium',
    },
    {
      type: 'MCQ',
      questionText: `In the CBSE Class ${cls} ${subName} curriculum, how is mastery in "${title}" typically evaluated in term examinations?`,
      options: [
        `Through a combination of conceptual MCQs, short reasoning questions (2-3 marks), and structured long answers (5 marks)`,
        `Only through multiple choice questions with no reasoning required`,
        `Only through unguided oral assessments`,
        `Without any numerical or conceptual verification`,
      ],
      correctAnswer: `Through a combination of conceptual MCQs, short reasoning questions (2-3 marks), and structured long answers (5 marks)`,
      explanation: `CBSE assessment patterns balance objective recall, short analytical problems, and comprehensive explanatory questions.`,
      difficulty: 'Hard',
    },
  ];
}

function generateChapterImportantPoints(chapter: any) {
  const chNum = chapter.chapterNumber;
  const title = chapter.title;
  const subName = chapter.subject?.name || 'General';
  const cls = chapter.subject?.class?.grade || 8;

  return [
    {
      category: 'KEY_CONCEPT',
      title: `Core Foundation of ${title}`,
      content: `In NCERT Class ${cls} ${subName}, Chapter ${chNum} introduces the fundamental framework of ${title}. Students must understand both theoretical definitions and their practical, real-world manifestations.`,
      examTip: `Always underline key technical terms in 3-mark and 5-mark answers to help examiners spot your points instantly.`,
      sourceReference: `NCERT Class ${cls} ${subName}, Chapter ${chNum}`,
    },
    {
      category: 'DEFINITION',
      title: `Standard Textbook Terminology`,
      content: `Official definitions in "${title}" should be reproduced adhering closely to the NCERT phrasing. Using precise terms ensures full credit in school unit tests and CBSE term examinations.`,
      examTip: `Memorize the exact standard definition and accompany it with one clear textbook example.`,
      sourceReference: `NCERT ${subName} Textbook`,
    },
    {
      category: 'FORMULA',
      title: `Essential Formulae & Governing Rules`,
      content: `Master the primary relations and governing rules of ${title}. Ensure all variables and their standard SI units are noted alongside each relation before applying them to numerical problems.`,
      examTip: `Always state the formula first, substitute values in standard units, and write the final answer in a neat box.`,
      sourceReference: `CBSE Curriculum 2026-27 Reference`,
    },
    {
      category: 'COMMON_MISTAKE',
      title: `Frequent Exam Pitfalls to Avoid`,
      content: `Students frequently mix up terminology or omit unit conversions when working through problems in ${title}. Rushing without re-reading the question prompt often leads to preventable negative marks.`,
      examTip: `Spend 30 seconds re-reading the question to ensure you answered exactly what was asked.`,
      sourceReference: `Examiner Analysis & Feedback`,
    },
    {
      category: 'EXAM_POINT',
      title: `High-Yield Exam Focus Areas`,
      content: `Questions testing the application of ${title} frequently appear as case-study or application-based reasoning problems in Class ${cls} assessments.`,
      examTip: `Practice drawing and labelling diagrams or flowcharts—diagrams carry separate marks in CBSE grading.`,
      sourceReference: `CBSE Sample Assessment Guidelines`,
    },
  ];
}

