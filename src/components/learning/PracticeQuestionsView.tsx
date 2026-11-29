'use client';

import React, { useState, useEffect } from 'react';
import { PracticeQuestionContext, PracticeQuestionItem } from '@/lib/ai/types';
import {
  getChapterPracticeQuestionsAction,
  submitPracticeAttemptAction,
} from '@/actions/ai';
import {
  CheckCircle2,
  XCircle,
  MessageCircle,
  RotateCcw,
  Award,
  HelpCircle,
  Filter,
  Check,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface PracticeQuestionsViewProps {
  chapterId: string;
  chapterTitle: string;
  classNumber: number;
  subjectName: string;
  onAskAI?: (questionPrompt: string, practiceContext?: PracticeQuestionContext) => void;
}

export function PracticeQuestionsView({
  chapterId,
  chapterTitle,
  classNumber,
  subjectName,
  onAskAI,
}: PracticeQuestionsViewProps) {
  const [questions, setQuestions] = useState<PracticeQuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [difficulty, setDifficulty] = useState<string>('ALL');
  const [mode, setMode] = useState<'QUICK_5' | 'CHAPTER_10' | 'FULL'>('QUICK_5');
  const [userAnswers, setUserAnswers] = useState<
    Record<string, { submitted: string; isCorrect: boolean; explanation?: string }>
  >({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  // Load questions
  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoading(true);
      const res = await getChapterPracticeQuestionsAction(chapterId, {
        difficulty: difficulty === 'ALL' ? undefined : difficulty,
        mode,
      });

      if (isMounted && res.success) {
        setQuestions(res.questions);

        // Prepopulate previous attempts if any
        const initialAnswers: Record<string, any> = {};
        res.questions.forEach((q) => {
          if (q.userAttempt) {
            initialAnswers[q.id] = {
              submitted: q.userAttempt.submittedAnswer,
              isCorrect: q.userAttempt.isCorrect,
              explanation: q.explanation,
            };
          }
        });
        setUserAnswers(initialAnswers);
      }
      if (isMounted) setLoading(false);
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [chapterId, difficulty, mode]);

  // Handle option selection
  const handleSelectOption = async (questionId: string, choice: string) => {
    if (userAnswers[questionId] || submittingId) return;

    setSubmittingId(questionId);
    try {
      const res = await submitPracticeAttemptAction(questionId, choice);
      if (res.success) {
        setUserAnswers((prev) => ({
          ...prev,
          [questionId]: {
            submitted: choice,
            isCorrect: !!res.isCorrect,
            explanation: res.explanation,
          },
        }));

        if (res.isCorrect) {
          confetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmittingId(null);
    }
  };

  // Metrics
  const totalAttempted = Object.keys(userAnswers).length;
  const totalCorrect = Object.values(userAnswers).filter((a) => a.isCorrect).length;
  const accuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header & Scoreboard Banner */}
      <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#E2E8E0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#EBF5EE] text-[#2E7D4E]">
              NCERT Class {classNumber} Practice
            </span>
            <span className="text-xs text-[#4E5C53]">CBSE 2026-27</span>
            <a
              href={`/learner/practice?chapterId=${encodeURIComponent(chapterId)}`}
              className="text-xs font-semibold text-[#3765BC] hover:underline ml-1"
            >
              Open in Full Practice Portal →
            </a>
          </div>
          <h2 className="text-xl font-bold text-[#18261E] mt-1">Smart Practice Test</h2>
          <p className="text-xs text-[#4E5C53] mt-0.5">
            Test your understanding of {chapterTitle} with verified curriculum questions.
          </p>
        </div>

        {/* Live Score Counter */}
        <div className="flex items-center gap-3 bg-[#FAF8F5] p-3 rounded-[16px] border border-[#E2E8E0]">
          <div className="text-center px-2">
            <span className="text-[11px] text-[#4E5C53] block">Answered</span>
            <span className="text-lg font-bold text-[#18261E]">
              {totalAttempted} / {questions.length}
            </span>
          </div>
          <div className="h-8 w-px bg-[#E2E8E0]" />
          <div className="text-center px-2">
            <span className="text-[11px] text-[#4E5C53] block">Accuracy</span>
            <span className="text-lg font-bold text-[#2E7D4E]">{accuracy}%</span>
          </div>
          <div className="h-8 w-px bg-[#E2E8E0]" />
          <div className="text-center px-2">
            <span className="text-[11px] text-[#4E5C53] block">Correct</span>
            <span className="text-lg font-bold text-[#2E7D4E]">{totalCorrect}</span>
          </div>
        </div>
      </div>

      {/* Mode & Difficulty Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-[16px] border border-[#E2E8E0]">
        {/* Test Mode */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold text-[#18261E] mr-1">Test Mode:</span>
          {(['QUICK_5', 'CHAPTER_10', 'FULL'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                mode === m
                  ? 'bg-[#2E7D4E] text-white shadow-2xs'
                  : 'bg-[#F4F7F4] text-[#4E5C53] hover:text-[#18261E]'
              }`}
            >
              {m === 'QUICK_5' ? 'Quick 5' : m === 'CHAPTER_10' ? 'Chapter 10' : 'Full Practice'}
            </button>
          ))}
        </div>

        {/* Difficulty Filter */}
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-[#4E5C53]" />
          <span className="text-xs font-semibold text-[#18261E] mr-1">Difficulty:</span>
          {['ALL', 'Easy', 'Medium', 'Hard'].map((d) => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                difficulty === d
                  ? 'bg-[#18261E] text-white'
                  : 'bg-[#F4F7F4] text-[#4E5C53] hover:text-[#18261E]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Questions List */}
      {loading ? (
        <div className="bg-white p-12 rounded-[20px] border border-[#E2E8E0] text-center space-y-3">
          <Loader2 className="w-6 h-6 text-[#2E7D4E] animate-spin mx-auto" />
          <p className="text-xs text-[#4E5C53]">Loading verified NCERT practice questions...</p>
        </div>
      ) : questions.length === 0 ? (
        <div className="bg-white p-12 rounded-[20px] border border-[#E2E8E0] text-center space-y-3">
          <HelpCircle className="w-8 h-8 text-[#4E5C53] mx-auto opacity-50" />
          <p className="text-sm font-semibold text-[#18261E]">No questions match the current filter.</p>
          <button
            onClick={() => {
              setDifficulty('ALL');
              setMode('FULL');
            }}
            className="text-xs text-[#2E7D4E] font-medium hover:underline"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const attempt = userAnswers[q.id];
            const isAnswered = !!attempt;

            return (
              <div
                key={q.id}
                className="bg-white rounded-[20px] border border-[#E2E8E0] p-5 sm:p-6 shadow-2xs space-y-4"
              >
                {/* Question Header & Badges */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#F4F7F4] text-[#18261E] font-bold text-xs flex items-center justify-center border border-[#E2E8E0]">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#F4F7F4] text-[#4E5C53]">
                      {q.type.replace('_', ' ')}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded ${
                        q.difficulty === 'Easy'
                          ? 'bg-[#EBF5EE] text-[#2E7D4E]'
                          : q.difficulty === 'Medium'
                          ? 'bg-[#FEF3C7] text-[#92400E]'
                          : 'bg-[#FEE2E2] text-[#991B1B]'
                      }`}
                    >
                      {q.difficulty}
                    </span>
                  </div>

                  {/* Ask Setu About This Question Button */}
                  {onAskAI && (
                    <button
                      type="button"
                      onClick={() => {
                        const attempted = attempt?.submitted;
                        const prompt = attempted
                          ? `Help me understand this practice question: "${q.questionText}". I selected "${attempted}". Can you explain the steps and why "${q.correctAnswer}" is the right answer?`
                          : `Help me understand how to solve this practice question step by step without spoiling the intuition: "${q.questionText}"`;
                        onAskAI(prompt, {
                          questionId: q.id,
                          questionText: q.questionText,
                          attemptedAnswer: attempted,
                          correctAnswer: attempted ? q.correctAnswer : undefined,
                          isCorrect: attempt?.isCorrect,
                          difficulty: q.difficulty,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E7D4E] hover:text-[#18261E] px-2.5 py-1 rounded-lg bg-[#EBF5EE] hover:bg-[#d6ecde] transition-colors cursor-pointer"
                      title="Ask Setu about this question"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Ask Setu about this question</span>
                    </button>
                  )}
                </div>

                {/* Question Prompt */}
                <h3 className="text-sm sm:text-base font-semibold text-[#18261E] leading-snug">
                  {q.questionText}
                </h3>

                {/* Options List */}
                {q.options && q.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {q.options.map((opt, oIdx) => {
                      const letter = String.fromCharCode(65 + oIdx);
                      const isSelected = attempt?.submitted === opt;
                      const isCorrectChoice = q.correctAnswer === opt;

                      let btnStyle =
                        'bg-[#F8FAF8] border-[#E2E8E0] text-[#18261E] hover:bg-white hover:border-[#2E7D4E]';
                      if (isAnswered) {
                        if (isCorrectChoice) {
                          btnStyle = 'bg-[#EBF5EE] border-[#2E7D4E] text-[#1B4D2F] font-semibold';
                        } else if (isSelected && !attempt.isCorrect) {
                          btnStyle = 'bg-[#FEE2E2] border-[#EF4444] text-[#991B1B] font-semibold';
                        } else {
                          btnStyle = 'bg-[#F4F7F4] border-[#E2E8E0] text-[#8C9B90] opacity-60';
                        }
                      }

                      return (
                        <button
                          key={oIdx}
                          onClick={() => handleSelectOption(q.id, opt)}
                          disabled={isAnswered || submittingId === q.id}
                          className={`flex items-center gap-3 p-3.5 rounded-[14px] border text-xs text-left transition-all ${btnStyle}`}
                        >
                          <span className="w-6 h-6 rounded-md bg-white border border-[#E2E8E0] flex items-center justify-center font-bold text-[#18261E] shrink-0">
                            {letter}
                          </span>
                          <span className="flex-1 leading-relaxed">{opt}</span>
                          {isAnswered && isCorrectChoice && (
                            <CheckCircle2 className="w-4 h-4 text-[#2E7D4E] shrink-0" />
                          )}
                          {isAnswered && isSelected && !attempt.isCorrect && (
                            <XCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Explanation Card when Answered */}
                {isAnswered && (
                  <div className="pt-3 border-t border-[#E2E8E0] space-y-2">
                    <div className="flex items-center gap-2">
                      {attempt.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2E7D4E]">
                          <CheckCircle2 className="w-4 h-4" /> Correct Answer!
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#EF4444]">
                          <XCircle className="w-4 h-4" /> Incorrect. Correct Answer: {q.correctAnswer}
                        </span>
                      )}
                    </div>
                    {q.explanation && (
                      <div className="bg-[#FAF8F5] p-3 rounded-[12px] border border-[#E2E8E0] text-xs text-[#4E5C53] leading-relaxed">
                        <span className="font-bold text-[#18261E] block mb-0.5">
                          NCERT Textbook Explanation:
                        </span>
                        {q.explanation}
                      </div>
                    )}
                    {onAskAI && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskAI(
                            `Help me understand this practice question: "${q.questionText}". I selected "${attempt.submitted}". Can you explain the steps and why "${q.correctAnswer}" is the right answer?`,
                            {
                              questionId: q.id,
                              questionText: q.questionText,
                              attemptedAnswer: attempt.submitted,
                              correctAnswer: q.correctAnswer,
                              isCorrect: attempt.isCorrect,
                              difficulty: q.difficulty,
                            }
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E7D4E] hover:underline cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Ask Setu why this answer works</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

