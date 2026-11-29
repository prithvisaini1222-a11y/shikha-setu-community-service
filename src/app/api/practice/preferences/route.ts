import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { resolvePracticeLearner } from '@/lib/practice/practice-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const ctx = await resolvePracticeLearner(user);
  if (!ctx.learnerId) {
    return Response.json({ error: 'Only learner profiles store course variant preferences.' }, { status: 400 });
  }

  let body: {
    mathVariant?: string;
    hindiCourseVariant?: string;
    englishCourseVariant?: string;
    sanskritCourseVariant?: string;
    selectedOptionalSubjects?: string[];
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (body.mathVariant === 'Standard' || body.mathVariant === 'Basic') {
    data.mathVariant = body.mathVariant;
  }
  if (body.hindiCourseVariant === 'Course A' || body.hindiCourseVariant === 'Course B') {
    data.hindiCourseVariant = body.hindiCourseVariant;
  }
  if (body.englishCourseVariant === 'Language & Literature' || body.englishCourseVariant === 'Communicative') {
    data.englishCourseVariant = body.englishCourseVariant;
  }
  if (typeof body.sanskritCourseVariant === 'string' && body.sanskritCourseVariant.trim()) {
    data.sanskritCourseVariant = body.sanskritCourseVariant.trim().slice(0, 40);
  }
  if (Array.isArray(body.selectedOptionalSubjects)) {
    data.selectedOptionalSubjectsJson = JSON.stringify(body.selectedOptionalSubjects.map(String).slice(0, 5));
  }

  const updated = await prisma.learner.update({
    where: { id: ctx.learnerId },
    data,
    select: {
      mathVariant: true,
      hindiCourseVariant: true,
      englishCourseVariant: true,
      sanskritCourseVariant: true,
      selectedOptionalSubjectsJson: true,
    },
  });

  return Response.json({ success: true, preferences: updated });
}
