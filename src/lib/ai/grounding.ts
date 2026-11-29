import {
  AIDoubtContext,
  LectureKnowledgeDTO,
  SourceReference,
  TutorLanguage,
  VideoProcessingStatus,
} from './types';

export interface ChapterContextData {
  chapterId: string;
  classNumber: number;
  subjectId: string;
  subjectName: string;
  bookName?: string;
  academicSession: string;
  textbookEdition: string;
  chapterNumber: number;
  chapterTitle: string;
  chapterDescription?: string;
  topics: { id: string; name: string; description?: string | null }[];
  notes: { title: string; contentMarkdown: string; keyFormulas?: string | null; summary?: string | null }[];
  importantPoints: { category: string; title: string; content: string; examTip?: string | null }[];
  verifiedLectures: { id: string; title: string; youtubeVideoId: string; lectureType: string }[];
}

export interface LectureContextData {
  videoId: string;
  youtubeVideoId: string;
  sourceUrl: string;
  title: string;
  lectureNumber: number;
  lectureType: string;
  duration: string;
  description?: string | null;
  topicName?: string | null;
  chapterId: string;
  lessonId?: string;
  knowledge: LectureKnowledgeDTO | null;
}

/**
 * Subject-specific pedagogical rules for Indian CBSE / NCERT Classes 6-10 students.
 */
function getSubjectInstruction(subject: string): string {
  const s = subject.toLowerCase();
  if (s.includes('math')) {
    return [
      'SUBJECT GUIDANCE (Mathematics):',
      '- Show step-by-step algebraic or numerical calculations clearly on separate lines.',
      '- Use clean LaTeX math ($...$ inline, $$...$$ for key equations/steps).',
      '- Explicitly verify the final answer at the end and explain WHY each step follows logically.',
    ].join('\n');
  }
  if (s.includes('science') && !s.includes('social')) {
    return [
      'SUBJECT GUIDANCE (Science):',
      '- Explain the underlying physical, chemical, or biological principle clearly.',
      '- Include balanced chemical equations, SI units, or labeled reasoning steps where applicable.',
      '- Connect abstract definitions to everyday observable phenomena relevant to CBSE students.',
    ].join('\n');
  }
  if (s.includes('social') || s.includes('history') || s.includes('geography') || s.includes('civics') || s.includes('economics')) {
    return [
      'SUBJECT GUIDANCE (Social Science):',
      '- Preserve exact historical periods, geographical features, constitutional articles, or economic concepts.',
      '- Highlight cause-and-effect links and NCERT framing cleanly.',
    ].join('\n');
  }
  if (s.includes('english') || s.includes('hindi') || s.includes('sanskrit')) {
    return [
      'SUBJECT GUIDANCE (Languages & Literature):',
      '- Support word meanings, grammar rules (vyakaran/grammar), sandhi/samas, literary devices, and comprehension clearly.',
      '- Preserve original Sanskrit shlokas / Hindi terms in Devanagari when explaining them.',
    ].join('\n');
  }
  return 'Explain clearly using structured steps and verified CBSE / NCERT school concepts.';
}

function getLanguageInstruction(language: TutorLanguage): string {
  switch (language) {
    case 'Hindi':
      return [
        'LANGUAGE REQUIREMENT: Respond in natural, simple, clear **Hindi using Devanagari script** suited for Classes 6-10.',
        'Keep mathematical equations, numbers, units, and essential scientific symbols in standard notation (e.g., $\\frac{3}{4}$, $H_2O$, $\\text{cm}^2$) so formulas are not corrupted.',
      ].join(' ');
    case 'Hinglish':
      return [
        'LANGUAGE REQUIREMENT: Respond in friendly, clear **Hinglish** (conversational Hindi words in Roman script mixed cleanly with standard English NCERT/scientific terms).',
        'Keep standard formulas, definitions, and mathematical equations clean and readable.',
      ].join(' ');
    default:
      return 'LANGUAGE REQUIREMENT: Respond in simple, warm, clear English appropriate for Classes 6-10.';
  }
}

/**
 * Builds pedagogical system instruction and contextual prompt without sending any private student PII.
 */
export function buildSetuTutorPrompt(params: {
  context: AIDoubtContext;
  chapterData: ChapterContextData | null;
  lectureData: LectureContextData | null;
  videoAccessStatus: VideoProcessingStatus;
  userMessage: string;
  historyMessages: { role: 'user' | 'assistant'; content: string }[];
  directVideoAttached: boolean;
}): {
  systemInstruction: string;
  contextualTurnText: string;
  sourceReferences: SourceReference[];
} {
  const {
    context,
    chapterData,
    lectureData,
    videoAccessStatus,
    userMessage,
    historyMessages,
    directVideoAttached,
  } = params;

  const classNum = chapterData?.classNumber || context.studentClass;
  const subjectName = chapterData?.subjectName || context.subject;
  const bookName = chapterData?.bookName || context.bookName || 'NCERT';
  const session = chapterData?.academicSession || context.academicSession || '2026-27';
  const edition = chapterData?.textbookEdition || context.textbookEdition || 'NCERT 2026-27';
  const chapterNum = chapterData?.chapterNumber ?? context.chapterNumber;
  const chapterTitle = chapterData?.chapterTitle || context.chapterTitle;

  const sourceRefs: SourceReference[] = [
    {
      type: 'NCERT_TEXTBOOK',
      title: `NCERT Class ${classNum} ${subjectName}${bookName && bookName !== 'NCERT' ? ` (${bookName})` : ''}`,
      detail: `Chapter ${chapterNum}: ${chapterTitle} (${edition}, Session ${session})`,
      url: 'https://ncert.nic.in/textbook.php',
    },
  ];

  const contextSections: string[] = [
    `CURRICULUM CONTEXT (CBSE Session ${session}, ${edition}):`,
    `- Class: Class ${classNum}`,
    `- Subject: ${subjectName}${bookName ? ` (Book: ${bookName})` : ''}`,
    `- Chapter: Chapter ${chapterNum} — ${chapterTitle}`,
    chapterData?.chapterDescription ? `- Chapter Summary: ${chapterData.chapterDescription}` : '',
    context.topicTitle || lectureData?.topicName ? `- Topic: ${lectureData?.topicName || context.topicTitle}` : '',
  ].filter(Boolean);

  // Chapter topics, notes & important points
  if (chapterData) {
    if (chapterData.topics.length > 0) {
      contextSections.push(
        `\nCHAPTER TOPICS:\n${chapterData.topics
          .slice(0, 12)
          .map((t, i) => `${i + 1}. ${t.name}${t.description ? `: ${t.description}` : ''}`)
          .join('\n')}`
      );
    }

    if (chapterData.notes.length > 0) {
      contextSections.push(
        `\nVERIFIED TEACHER/CHAPTER NOTES:\n${chapterData.notes
          .slice(0, 3)
          .map(
            (n) =>
              `- ${n.title}: ${n.summary || n.contentMarkdown.slice(0, 700)}${n.keyFormulas ? ` | Formulas: ${n.keyFormulas.slice(0, 300)}` : ''
              }`
          )
          .join('\n')}`
      );
      sourceRefs.push({
        type: 'TEACHER_NOTES',
        title: `Chapter ${chapterNum} Revision Notes`,
        detail: chapterData.notes[0].title,
      });
    }

    if (chapterData.importantPoints.length > 0 && context.contextMode === 'ENTIRE_CHAPTER') {
      contextSections.push(
        `\nIMPORTANT CHAPTER CONCEPTS:\n${chapterData.importantPoints
          .slice(0, 8)
          .map((p) => `- [${p.category}] ${p.title}: ${p.content}`)
          .join('\n')}`
      );
    }
  }

  // Lecture knowledge & video status
  if (lectureData && context.contextMode === 'CURRENT_LECTURE') {
    contextSections.push(`\nSELECTED LECTURE:\n- Title: Lecture ${lectureData.lectureNumber}: ${lectureData.title} (${lectureData.duration})`);
    if (lectureData.description) {
      contextSections.push(`- Lecture Metadata Description: ${lectureData.description.slice(0, 600)}`);
    }

    const k = lectureData.knowledge;
    if (k && k.processingStatus === 'READY' && k.videoSummary) {
      contextSections.push(
        [
          `\nVERIFIED LECTURE KNOWLEDGE (from inspected video ${lectureData.youtubeVideoId}):`,
          `- Summary: ${k.videoSummary}`,
          k.keyConcepts.length > 0 ? `- Key Concepts Covered: ${k.keyConcepts.join('; ')}` : '',
          k.importantExamples.length > 0 ? `- Examples Taught: ${k.importantExamples.join('; ')}` : '',
          k.formulas.length > 0 ? `- Formulas/Rules Explained: ${k.formulas.join('; ')}` : '',
          k.verifiedTimestamps.length > 0
            ? `- Verified Video Timestamps: ${k.verifiedTimestamps.map((ts) => `[${ts.time}] ${ts.label}`).join(' | ')}`
            : '',
          k.transcriptOrVerifiedNotes ? `- Verified Notes/Transcript Excerpt: ${k.transcriptOrVerifiedNotes.slice(0, 1200)}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      );
      sourceRefs.push({
        type: 'LECTURE_VIDEO',
        title: lectureData.title,
        detail: k.verifiedTimestamps.length > 0 ? `Verified video knowledge (${k.verifiedTimestamps[0].time})` : 'Verified video knowledge',
        url: lectureData.sourceUrl,
      });
    } else if (directVideoAttached) {
      contextSections.push(
        `\nVIDEO INPUT STATUS: The official YouTube lecture video (${lectureData.sourceUrl}) is attached directly to this request. Base lecture-specific statements strictly on what is actually explained in the video and NCERT context.`
      );
      sourceRefs.push({
        type: 'LECTURE_VIDEO',
        title: lectureData.title,
        detail: 'Attached YouTube Lecture',
        url: lectureData.sourceUrl,
      });
    } else {
      contextSections.push(
        `\nHONESTY & VIDEO ACCESS NOTICE: Video status is ${videoAccessStatus}. The exact spoken audio/frames of this YouTube video could NOT be inspected right now. Do NOT pretend you watched the video, do NOT invent quotes or timestamps from the lecture, and briefly let the student know when helpful that your explanation is grounded in verified NCERT chapter notes and curriculum concepts.`
      );
    }
  }

  // Practice question context if triggered from Practice tab
  if (context.practiceQuestion) {
    const pq = context.practiceQuestion;
    contextSections.push(
      [
        '\nPRACTICE QUESTION HELP CONTEXT:',
        `- Question: "${pq.questionText}"`,
        pq.attemptedAnswer ? `- Student's Attempted Answer: "${pq.attemptedAnswer}"` : '- Student has NOT submitted an attempt yet.',
        pq.attemptedAnswer && pq.correctAnswer
          ? `- Official Correct Answer: "${pq.correctAnswer}" (Attempt marked ${pq.isCorrect ? 'CORRECT' : 'INCORRECT'})`
          : '',
        'TEACHING RULE FOR PRACTICE: Help the student understand WHY the concept works step-by-step. If they got it wrong, gently pinpoint their exact misconception before explaining the right reasoning. Do NOT just repeat the answer option blindly.',
      ]
        .filter(Boolean)
        .join('\n')
    );
  }

  const systemInstruction = [
    `You are Setu, a warm, patient, trustworthy Indian school teacher helping a Class ${classNum} student on ShikshaSetu.`,
    '',
    'CORE PEDAGOGY & INTEGRITY RULES:',
    '1. Answer the student’s direct question FIRST in simple, crystal-clear language suitable for a young student.',
    '2. Adapt answer length naturally to the question — do not force every short question into a huge template. Explain step-by-step, include formulas/examples when helpful, and add a short recap when useful.',
    '3. Keep answers grounded in NCERT CBSE Class 6-10 syllabus (2026-27) and the verified lecture/notes context provided.',
    '4. NEVER invent video quotes, teacher statements, timestamps, textbook page numbers, or NCERT section citations you cannot verify from the context.',
    '5. If the student states an incorrect mathematical answer or scientific claim, NEVER simply agree — gently correct the mistake and walk through why.',
    '6. If a concept goes slightly beyond what the current lecture covers, clearly distinguish between what the lecture focuses on and helpful extra context.',
    '7. Keep the tone encouraging, calm, child-safe (POCSO compliant), and free of fluff, emojis, or robotic chatbot disclaimers.',
    '',
    getSubjectInstruction(subjectName),
    '',
    getLanguageInstruction(context.language || 'English'),
    '',
    contextSections.join('\n'),
  ].join('\n');

  const recentTurns = historyMessages
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Setu'}: ${m.content.slice(0, 1200)}`)
    .join('\n\n');

  const contextualTurnText = [
    recentTurns ? `CONVERSATION HISTORY SO FAR:\n${recentTurns}\n` : '',
    context.videoTimestampSeconds
      ? `STUDENT VIDEO POSITION: ~${Math.floor(context.videoTimestampSeconds / 60)}m ${context.videoTimestampSeconds % 60}s into "${lectureData?.title || context.lectureTitle || 'Lecture'}".\n`
      : '',
    `CURRENT STUDENT QUESTION:\n${userMessage}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    systemInstruction,
    contextualTurnText,
    sourceReferences: sourceRefs,
  };
}

/**
 * Generates clean, honest configuration error copy when GEMINI_API_KEY is missing.
 * NEVER returns a fake AI explanation.
 */
export function getMissingGeminiKeyMessage(): string {
  return 'Setu AI Tutor is not active yet because the administrator has not configured a Gemini API key on the server. Please configure GEMINI_API_KEY in the server environment or ask your teacher via the Educator queue.';
}
