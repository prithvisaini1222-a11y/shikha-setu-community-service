import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { UserRole } from '@prisma/client';
import { GraduationCap } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { getRoleDashboardPath } from '@/lib/auth/rbac';
import { getPracticePortalOverview, PracticeMode } from '@/lib/practice/practice-service';
import { PracticePortalClient } from '@/components/learning/PracticePortalClient';

export const dynamic = 'force-dynamic';

const VALID_MODES = new Set<PracticeMode>([
  'QUICK_PRACTICE',
  'CHAPTER_PRACTICE',
  'MIXED_PRACTICE',
  'EXAM_PRACTICE',
  'PYQ_MODE',
  'REVISE_MISTAKES',
]);

export default async function LearnerPracticePage({
  searchParams,
}: {
  searchParams: Promise<{
    subjectId?: string;
    chapterId?: string;
    topicId?: string;
    mode?: string;
    difficulty?: string;
    format?: string;
  }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#F8F7F2] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2E8E0] p-7 text-center space-y-4 shadow-xs">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF7F0] text-[#2E7D4E] border border-[#C8E6C9] flex items-center justify-center mx-auto">
            <GraduationCap className="w-5.5 h-5.5" strokeWidth={1.8} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-[#18261E]">Sign in to Practice</h1>
            <p className="text-xs text-[#647067] leading-relaxed">
              Sign in with your ShikshaSetu learner account so practice questions match your exact class, NCERT syllabus, and progress history.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/auth/login?redirect=/learner/practice"
              className="px-4 py-2 rounded-xl bg-[#2E7D4E] hover:bg-[#24663F] text-white text-xs font-semibold transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register?role=learner&redirect=/learner/practice"
              className="px-4 py-2 rounded-xl bg-[#FAFBF9] border border-[#E2E8E0] text-[#25352B] text-xs font-semibold hover:bg-white transition-colors"
            >
              Create Student Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (user.role !== UserRole.LEARNER && user.role !== UserRole.ADMIN) {
    redirect(`${getRoleDashboardPath(user.role)}?accessDenied=1&from=Student%20Practice%20Portal`);
  }

  const sp = (await searchParams) || {};
  const overview = await getPracticePortalOverview(user);

  const requestedMode = (sp.mode || '').toUpperCase() as PracticeMode;
  const initialMode: PracticeMode | undefined = VALID_MODES.has(requestedMode)
    ? requestedMode
    : sp.chapterId
    ? 'CHAPTER_PRACTICE'
    : undefined;

  return (
    <PracticePortalClient
      initialOverview={overview}
      initialSubjectId={sp.subjectId || ''}
      initialChapterId={sp.chapterId || ''}
      initialTopicId={sp.topicId || ''}
      initialMode={initialMode || 'QUICK_PRACTICE'}
      initialDifficulty={sp.difficulty || ''}
      initialFormat={sp.format || ''}
    />
  );
}
