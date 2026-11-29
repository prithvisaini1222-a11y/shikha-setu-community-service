export interface ClassifiableVideo {
  id?: string;
  youtubeVideoId?: string | null;
  youtubeId?: string | null;
  title?: string;
  mappingStatus?: string | null;
  syllabusStatus?: string | null;
  lectureType?: string | null;
  isPyq?: boolean | null;
  isApproved?: boolean | null;
}

export function getCanonicalYtId(v: ClassifiableVideo | null | undefined): string {
  if (!v) return '';
  return String(v.youtubeVideoId || v.youtubeId || '').trim();
}

export function dedupeVideosByYouTubeId<T extends ClassifiableVideo>(videos: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const v of videos || []) {
    const ytId = getCanonicalYtId(v);
    if (!ytId || seen.has(ytId)) continue;
    seen.add(ytId);
    out.push(v);
  }
  return out;
}

export function isPreviousEditionItem(item: ClassifiableVideo | null | undefined): boolean {
  if (!item) return false;
  return (
    item.mappingStatus === 'PREVIOUS EDITION' ||
    item.syllabusStatus === 'PREVIOUS_EDITION'
  );
}

export function isVerifiedCurrentLecture(v: ClassifiableVideo | null | undefined): boolean {
  if (!v) return false;
  if (isPreviousEditionItem(v)) return false;
  if (v.isPyq) return false;
  const status = v.mappingStatus || 'VERIFIED';
  if (status !== 'VERIFIED') return false;
  return v.isApproved !== false;
}

export function isSupplementaryCurrentVideo(v: ClassifiableVideo | null | undefined): boolean {
  if (!v) return false;
  if (isPreviousEditionItem(v)) return false;
  if (v.isPyq) return false;
  return v.mappingStatus === 'SUPPLEMENTARY' && v.isApproved !== false;
}

export function isSolutionLecture(v: ClassifiableVideo | null | undefined): boolean {
  if (!v) return false;
  const lt = (v.lectureType || '').toLowerCase();
  const title = (v.title || '').toLowerCase();
  return (
    lt.includes('ncert solution') ||
    lt.includes('solution') ||
    /ncert\s+solutions?|figure\s+it\s+out|intext\s+solutions?|chapter\s+exercises?/i.test(title)
  );
}

export function partitionChapterVideos<T extends ClassifiableVideo>(videos: T[]) {
  const unique = dedupeVideosByYouTubeId(videos || []);
  const verifiedAll = unique.filter(isVerifiedCurrentLecture);
  const verifiedSolutions = verifiedAll.filter(isSolutionLecture);
  const verifiedLectures = verifiedAll.filter((v) => !isSolutionLecture(v));
  const supplementary = unique.filter(isSupplementaryCurrentVideo);
  const pyqs = unique.filter((v) => Boolean(v.isPyq) && !isPreviousEditionItem(v));

  return {
    verifiedAll,
    verifiedLectures,
    verifiedSolutions,
    supplementary,
    pyqs,
    verifiedCount: verifiedAll.length,
  };
}

export function filterCurrentChapters<T extends { syllabusStatus?: string | null }>(chapters: T[] = []): T[] {
  return chapters.filter((ch) => ch?.syllabusStatus !== 'PREVIOUS_EDITION');
}

export function getCanonicalSubjectSlug(subject: { code?: string | null; name?: string | null }): string {
  const code = (subject.code || '').toUpperCase();
  if (code.startsWith('HIN-') && code.endsWith('B')) return 'hindi-course-b';
  if (code.startsWith('MATH')) return 'mathematics';
  if (code.startsWith('SCI')) return 'science';
  if (code.startsWith('SST')) return 'social-science';
  if (code.startsWith('ENG')) return 'english';
  if (code.startsWith('HIN')) return 'hindi';
  if (code.startsWith('SKT')) return 'sanskrit';
  if (code.startsWith('KB-')) return 'kaushal-bodh';
  if (code.startsWith('KV-')) return 'kaushal-vikas';
  if (code.startsWith('ART-')) return 'arts';
  if (code.startsWith('PE-')) return 'physical-education';
  if (code.startsWith('IT-')) return 'information-technology';
  if (code.startsWith('CA-')) return 'computer-applications';
  if (code.startsWith('AI-')) return 'artificial-intelligence';
  if (code.startsWith('COMP')) return 'computer';
  return (subject.name || 'subject')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
