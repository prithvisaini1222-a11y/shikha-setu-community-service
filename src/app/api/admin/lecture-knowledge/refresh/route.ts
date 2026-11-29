import { NextRequest } from 'next/server';
import { UserRole } from '@prisma/client';
import { getCurrentUser } from '@/lib/auth/session';
import { prepareOrRefreshLectureKnowledge } from '@/lib/ai/gemini-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (user.role !== UserRole.ADMIN && user.role !== UserRole.INSTITUTION) {
    return Response.json({ error: 'Admin or institution privileges required.' }, { status: 403 });
  }

  let body: { videoId?: string; forceRefresh?: boolean };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  if (!body.videoId) {
    return Response.json({ error: 'videoId is required.' }, { status: 400 });
  }

  const result = await prepareOrRefreshLectureKnowledge({
    videoId: body.videoId,
    userId: user.id,
    forceRefresh: body.forceRefresh !== false,
  });

  return Response.json(result, { status: result.success ? 200 : 422 });
}
