export type ContextMode = 'CURRENT_LECTURE' | 'ENTIRE_CHAPTER';
export type TutorLanguage = 'English' | 'Hindi' | 'Hinglish';
export type VideoProcessingStatus = 'PENDING' | 'READY' | 'VIDEO_INACCESSIBLE' | 'FAILED' | 'NONE';

export interface PracticeQuestionContext {
  questionId?: string;
  questionText: string;
  attemptedAnswer?: string;
  correctAnswer?: string;
  isCorrect?: boolean;
  difficulty?: string;
}

export interface ImageAttachmentInput {
  fileName: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  dataBase64: string;
  sizeBytes: number;
}

export interface AIDoubtContext {
  studentId?: string;
  studentRollAlias?: string;
  studentClass: number; // Strictly derived server-side for authenticated learner
  board?: string;
  academicSession?: string;
  subjectId?: string;
  subject: string;
  bookName?: string;
  textbookEdition?: string;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  chapterDescription?: string;
  topicTitle?: string;
  lessonId?: string;
  lectureVideoId?: string;
  youtubeVideoId?: string;
  videoUrl?: string;
  lectureTitle?: string;
  lectureNumber?: number;
  videoTimestampSeconds?: number;
  contextMode: ContextMode;
  language: TutorLanguage;
  conversationId?: string;
  practiceQuestion?: PracticeQuestionContext;
}

export interface SourceReference {
  type: 'NCERT_TEXTBOOK' | 'LECTURE_VIDEO' | 'TEACHER_NOTES' | 'GENERAL_KNOWLEDGE';
  title: string;
  detail?: string;
  url?: string;
}

export interface LectureKnowledgeDTO {
  id: string;
  videoId: string;
  youtubeVideoId?: string | null;
  sourceUrl: string;
  processingStatus: VideoProcessingStatus;
  videoSummary?: string | null;
  transcriptOrVerifiedNotes?: string | null;
  keyConcepts: string[];
  importantExamples: string[];
  formulas: string[];
  verifiedTimestamps: { time: string; label: string }[];
  modelUsed?: string | null;
  errorMessage?: string | null;
  lastAnalyzedAt?: string | null;
}

export interface AIDoubtResponse {
  answer: string;
  sourceReferences: SourceReference[];
  followUps: string[];
  isGrounded: boolean;
  isConfigured: boolean;
  usedVideoInput?: boolean;
  videoAccessStatus?: VideoProcessingStatus;
  conversationId?: string;
  messageId?: string;
  modelUsed?: string;
  error?: string;
  errorCode?:
    | 'AI_NOT_CONFIGURED'
    | 'INVALID_API_KEY'
    | 'RATE_LIMITED'
    | 'EMPTY_MESSAGE'
    | 'MESSAGE_TOO_LONG'
    | 'UNAUTHORIZED'
    | 'VIDEO_INACCESSIBLE'
    | 'TIMEOUT'
    | 'INVALID_ATTACHMENT'
    | 'SAFETY_BLOCKED'
    | 'API_ERROR';
}

export interface ConversationSummary {
  id: string;
  title: string;
  classNumber: number | null;
  subjectId: string | null;
  subjectName: string | null;
  chapterId: string;
  chapterNumber: number | null;
  chapterTitle: string | null;
  lectureVideoId: string | null;
  lectureTitle: string | null;
  contextMode: ContextMode;
  language: TutorLanguage;
  lastMessagePreview: string | null;
  updatedAt: string;
  messageCount?: number;
}

export interface ChatMessageDTO {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  contextMode?: ContextMode;
  language?: TutorLanguage;
  hasAttachment?: boolean;
  attachmentName?: string | null;
  sourceReferences: SourceReference[];
  followUps?: string[];
  createdAt: string;
}

export interface PracticeQuestionItem {
  id: string;
  type: 'MCQ' | 'TRUE_FALSE' | 'FILL_BLANK' | 'SHORT_ANSWER';
  questionText: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topicTitle?: string;
  userAttempt?: {
    submittedAnswer: string;
    isCorrect: boolean;
  };
}

export interface ImportantPointItem {
  id: string;
  chapterId: string;
  topicId?: string;
  lectureVideoId?: string;
  category: 'KEY_CONCEPT' | 'DEFINITION' | 'FORMULA' | 'COMMON_MISTAKE' | 'EXAM_POINT';
  title: string;
  content: string;
  examTip?: string;
  sourceReference?: string;
  isBookmarked: boolean;
}
