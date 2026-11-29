'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AITutorChat } from './AITutorChat';
import { AIDoubtContext } from '@/lib/ai/types';
import { GraduationCap, X, ExternalLink } from 'lucide-react';

interface AskAITutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  context?: Partial<AIDoubtContext>;
}

export function AskAITutorModal({
  isOpen,
  onClose,
  context,
}: AskAITutorModalProps) {
  const [selectedClass, setSelectedClass] = useState<number>(context?.studentClass || 8);
  const [selectedSubject, setSelectedSubject] = useState<string>(context?.subject || 'Science');

  if (!isOpen) return null;

  const resolvedContext: AIDoubtContext = {
    studentClass: context?.studentClass || selectedClass,
    board: context?.board || 'CBSE',
    academicSession: context?.academicSession || '2026-27',
    subject: context?.subject || selectedSubject,
    textbookEdition: context?.textbookEdition || 'NCERT Rationalised 2026-27',
    chapterId: context?.chapterId || 'global-doubt',
    chapterNumber: context?.chapterNumber || 1,
    chapterTitle: context?.chapterTitle || `${selectedSubject} Foundations`,
    chapterDescription: context?.chapterDescription,
    topicTitle: context?.topicTitle,
    lectureVideoId: context?.lectureVideoId,
    lectureTitle: context?.lectureTitle,
    contextMode: context?.contextMode || 'ENTIRE_CHAPTER',
    language: context?.language || 'English',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl h-[90vh] max-h-[780px] rounded-[24px] shadow-2xl border border-[#E2E8E0] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Modal Top Bar */}
        <div className="bg-white border-b border-[#E2E8E0] px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EEF7F0] text-[#2E7D4E] flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold text-[#18261E] block">Ask Setu</span>
              <p className="text-[11px] text-[#647067]">
                Your learning companion. Ask anything about your lesson.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/learner/ask-doubt"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#2E7D4E] hover:bg-[#EEF7F0] transition-colors"
            >
              <span>Full Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#4E5C53] hover:text-[#18261E] hover:bg-[#F4F7F4] transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Global Class & Subject selector if context was not pre-bound */}
        {!context?.chapterId && (
          <div className="bg-[#F8FAF8] border-b border-[#E2E8E0] px-5 py-2.5 flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-[#18261E]">Select Context:</span>
            <div className="flex items-center gap-1.5">
              {[6, 7, 8, 9, 10].map((c) => (
                <button
                  key={c}
                  onClick={() => setSelectedClass(c)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    selectedClass === c
                      ? 'bg-[#2E7D4E] text-white'
                      : 'bg-white border border-[#E2E8E0] text-[#4E5C53] hover:text-[#18261E]'
                  }`}
                >
                  Class {c}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {['Science', 'Mathematics', 'Social Science', 'English'].map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedSubject(s)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    selectedSubject === s
                      ? 'bg-[#18261E] text-white'
                      : 'bg-white border border-[#E2E8E0] text-[#4E5C53] hover:text-[#18261E]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Embedded AI Tutor Chat */}
        <div className="flex-1 min-h-0">
          <AITutorChat initialContext={resolvedContext} className="h-full rounded-none border-0" />
        </div>
      </div>
    </div>
  );
}

