'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AITutorChat, SubjectChapterOption } from './AITutorChat';
import { AIDoubtContext, ChatMessageDTO, ConversationSummary } from '@/lib/ai/types';

interface AskSetuPageClientProps {
  initialContext: AIDoubtContext;
  availableSubjects: SubjectChapterOption[];
  initialMessages: ChatMessageDTO[];
  initialConversations: ConversationSummary[];
  initialConversationId?: string;
  isConfigured: boolean;
  prefilledPrompt?: string;
  backHref: string;
  backLabel: string;
}

export function AskSetuPageClient({
  initialContext,
  availableSubjects,
  initialMessages,
  initialConversations,
  initialConversationId,
  isConfigured,
  prefilledPrompt,
  backHref,
  backLabel,
}: AskSetuPageClientProps) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8F7F2] py-4 sm:py-6">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4E5C53] hover:text-[#2E7D4E] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </Link>

          <Link
            href="/dashboard/learner?section=doubts"
            className="text-[11px] font-medium text-[#647067] hover:text-[#2E7D4E] transition-colors"
          >
            Need a volunteer educator instead?
          </Link>
        </div>

        <AITutorChat
          initialContext={initialContext}
          availableSubjects={availableSubjects}
          initialMessages={initialMessages}
          initialConversations={initialConversations}
          initialConversationId={initialConversationId}
          isConfiguredInitial={isConfigured}
          prefilledPrompt={prefilledPrompt}
          allowContextPicker={true}
          className="h-[calc(100vh-8.5rem)] min-h-[560px]"
        />
      </div>
    </div>
  );
}
