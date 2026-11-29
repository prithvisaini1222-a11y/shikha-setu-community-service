import { NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { PracticeMode, queryPracticeQuestions } from '@/lib/practice/practice-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const rawMode = (sp.get('mode') || 'QUICK_PRACTICE') as PracticeMode;

  const questions = await queryPracticeQuestions(user, {
    subjectId: sp.get('subjectId') || undefined,
    chapterId: sp.get('chapterId') || undefined,
    topicId: sp.get('topicId') || undefined,
    difficulty: sp.get('difficulty') || undefined,
    questionFormat: sp.get('questionFormat') || undefined,
    mode: rawMode,
    limit: sp.get('limit') ? parseInt(sp.get('limit')!, 10) : undefined,
  });

  return Response.json({
    success: true,
    questions,
  });
}
