'use client';

export interface ActiveLearningSessionContext {
  chapterId?: string;
  subjectId?: string;
  videoId?: string;
  lessonId?: string;
  mode?: 'CURRENT_LECTURE' | 'ENTIRE_CHAPTER';
  backUrl?: string;
  updatedAt?: number;
}

const STORAGE_KEY = 'shikshasetu_active_learning_context';

export function saveActiveLearningContext(ctx: ActiveLearningSessionContext): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...ctx, updatedAt: Date.now() })
    );
  } catch {}
}

export function getActiveLearningContext(): ActiveLearningSessionContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveLearningSessionContext;
    // Expire stale stored lesson context after 2 hours
    if (parsed.updatedAt && Date.now() - parsed.updatedAt > 2 * 60 * 60 * 1000) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildAskSetuHref(ctx?: ActiveLearningSessionContext | null): string {
  if (!ctx) return '/learner/ask-doubt';
  const params = new URLSearchParams();
  if (ctx.chapterId) params.set('chapterId', ctx.chapterId);
  if (ctx.subjectId) params.set('subjectId', ctx.subjectId);
  if (ctx.videoId) params.set('videoId', ctx.videoId);
  if (ctx.lessonId) params.set('lessonId', ctx.lessonId);
  if (ctx.mode) params.set('mode', ctx.mode);
  if (ctx.backUrl && ctx.backUrl.startsWith('/') && !ctx.backUrl.startsWith('//')) {
    params.set('backUrl', ctx.backUrl);
  }
  const qs = params.toString();
  return qs ? `/learner/ask-doubt?${qs}` : '/learner/ask-doubt';
}
