import { ClassifiableVideo, getCanonicalYtId, isVerifiedCurrentLecture } from './video-filters';

export type SubjectGroupType = 'ACADEMIC' | 'SKILL_VOCATIONAL' | 'OPTIONAL_ELECTIVE';

export interface CountableChapter {
  id: string;
  syllabusStatus?: string | null;
  videos?: ClassifiableVideo[] | null;
  topics?: Array<{ id?: string; name?: string; videos?: ClassifiableVideo[] | null }> | null;
}

export interface CountableSubject {
  id: string;
  name: string;
  code: string;
  subjectGroup?: string | null;
  isMandatory?: boolean | null;
  isOptional?: boolean | null;
  chapters?: CountableChapter[] | null;
}

export function normalizeSubjectGroup(subject: {
  subjectGroup?: string | null;
  code?: string | null;
  name?: string | null;
  isOptional?: boolean | null;
}): SubjectGroupType {
  const grp = (subject.subjectGroup || '').toUpperCase();
  if (grp === 'SKILL_VOCATIONAL') return 'SKILL_VOCATIONAL';
  if (grp === 'OPTIONAL_ELECTIVE') return 'OPTIONAL_ELECTIVE';
  if (subject.isOptional) return 'OPTIONAL_ELECTIVE';

  const code = (subject.code || '').toUpperCase();
  const name = (subject.name || '').toLowerCase();
  if (
    code.startsWith('KB-') ||
    code.startsWith('KV-') ||
    code.startsWith('ART-') ||
    code.startsWith('PE-') ||
    name.includes('kaushal') ||
    name.includes('physical education') ||
    name.includes('art education')
  ) {
    return 'SKILL_VOCATIONAL';
  }
  if (
    code.startsWith('IT-') ||
    code.startsWith('CA-') ||
    code.startsWith('AI-') ||
    code.endsWith('B') ||
    name.includes('information technology') ||
    name.includes('computer applications') ||
    name.includes('artificial intelligence')
  ) {
    return 'OPTIONAL_ELECTIVE';
  }
  return 'ACADEMIC';
}

/**
 * Filters subjects visible for a learner:
 * - Main academic subjects and mandatory skill/vocational subjects are visible.
 * - Optional electives (e.g. Class 9/10 IT 402, CA 165, AI 417) appear ONLY when
 *   selected in the learner's profile or configured by Admin/institution.
 */
export function filterVisibleSubjects<T extends CountableSubject>(
  subjects: T[],
  options?: {
    selectedOptionalCodes?: string[];
    includeAllOptionals?: boolean;
  }
): T[] {
  const selectedSet = new Set((options?.selectedOptionalCodes || []).map((c) => c.toUpperCase()));
  const includeAll = Boolean(options?.includeAllOptionals);

  return (subjects || []).filter((s) => {
    const activeChapters = (s.chapters || []).filter(
      (ch) => ch.syllabusStatus !== 'PREVIOUS_EDITION'
    );
    if (activeChapters.length === 0) return false;

    const grp = normalizeSubjectGroup(s);
    if (grp !== 'OPTIONAL_ELECTIVE') return true;
    if (includeAll) return true;

    // For Class 10 Hindi Course B, keep available unless learner explicitly picked Course A only
    const codeUpper = (s.code || '').toUpperCase();
    if (codeUpper.startsWith('HIN-') && codeUpper.endsWith('B')) {
      return selectedSet.size === 0 || selectedSet.has(codeUpper) || selectedSet.has('COURSE B');
    }

    return selectedSet.has(codeUpper) || selectedSet.has(s.name.toUpperCase());
  });
}

/**
 * Collects unique verified current YouTube video IDs belonging to a chapter.
 */
export function getChapterUniqueVerifiedVideoIds(chapter: CountableChapter): Set<string> {
  const set = new Set<string>();
  if (!chapter || chapter.syllabusStatus === 'PREVIOUS_EDITION') return set;

  const allVideos: ClassifiableVideo[] = [
    ...(chapter.videos || []),
    ...(chapter.topics || []).flatMap((t) => t.videos || []),
  ];

  for (const v of allVideos) {
    const ytId = getCanonicalYtId(v);
    if (ytId && isVerifiedCurrentLecture(v)) {
      set.add(ytId);
    }
  }
  return set;
}

/**
 * Collects unique verified current YouTube video IDs belonging to a subject.
 */
export function getSubjectUniqueVerifiedVideoIds(subject: CountableSubject): Set<string> {
  const set = new Set<string>();
  for (const ch of subject.chapters || []) {
    const chIds = getChapterUniqueVerifiedVideoIds(ch);
    chIds.forEach((id) => set.add(id));
  }
  return set;
}

/**
 * Collects unique verified current YouTube video IDs across a list of visible subjects
 * in a single class (deduplicates globally across chapters and subjects).
 */
export function getClassUniqueVerifiedVideoIds(subjects: CountableSubject[]): Set<string> {
  const set = new Set<string>();
  for (const sub of subjects || []) {
    const subIds = getSubjectUniqueVerifiedVideoIds(sub);
    subIds.forEach((id) => set.add(id));
  }
  return set;
}
