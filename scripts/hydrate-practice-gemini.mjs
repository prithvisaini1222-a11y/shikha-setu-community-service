import { PrismaClient } from '@prisma/client';
import { GoogleGenAI } from '@google/genai';
import { startPgServer } from './pg-server.mjs';

const TARGET_MIN_PER_CHAPTER = 4;
const BATCH_SIZE = 3;
const CONCURRENCY = 4;

function getAllowedFormatsForSubject(subjectName, classNumber) {
  const s = subjectName.toLowerCase();
  if (s.includes('math')) {
    return classNumber >= 9
      ? ['MCQ', 'NUMERICAL', 'ASSERTION_REASON', 'CASE_BASED', 'COMPETENCY_BASED']
      : ['MCQ', 'NUMERICAL', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER'];
  }
  if (s.includes('science') && !s.includes('social')) {
    return classNumber >= 9
      ? ['MCQ', 'ASSERTION_REASON', 'CASE_BASED', 'NUMERICAL', 'SHORT_ANSWER']
      : ['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'COMPETENCY_BASED'];
  }
  if (s.includes('social')) {
    return classNumber >= 9
      ? ['MCQ', 'ASSERTION_REASON', 'CASE_BASED', 'SHORT_ANSWER', 'COMPETENCY_BASED']
      : ['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER'];
  }
  return ['MCQ', 'FILL_BLANK', 'TRUE_FALSE', 'SHORT_ANSWER', 'COMPETENCY_BASED'];
}

function validateGeneratedQuestion(q, allowedFormats) {
  if (!q || typeof q.questionText !== 'string' || q.questionText.trim().length < 15) return null;
  if (typeof q.explanation !== 'string' || q.explanation.trim().length < 15) return null;
  if (typeof q.correctAnswer !== 'string' || q.correctAnswer.trim().length === 0) return null;

  const fmt = String(q.format || 'MCQ').toUpperCase();
  const validFormat = allowedFormats.includes(fmt) ? fmt : 'MCQ';

  const difficulty = ['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? q.difficulty : 'Medium';

  let options = Array.isArray(q.options) ? q.options.map((x) => String(x).trim()).filter(Boolean) : [];
  let correctAnswer = q.correctAnswer.trim();

  if (validFormat === 'TRUE_FALSE') {
    options = ['True', 'False'];
    const lower = correctAnswer.toLowerCase();
    if (lower.startsWith('t')) correctAnswer = 'True';
    else if (lower.startsWith('f')) correctAnswer = 'False';
    else return null;
  } else if (['MCQ', 'ASSERTION_REASON', 'CASE_BASED', 'COMPETENCY_BASED'].includes(validFormat)) {
    if (options.length < 4) return null;
    options = options.slice(0, 4);
    const exact = options.find((o) => o.toLowerCase() === correctAnswer.toLowerCase());
    if (!exact) {
      // Allow A/B/C/D index resolution if unambiguous
      const idxMap = { a: 0, b: 1, c: 2, d: 3 };
      const idx = idxMap[correctAnswer.toLowerCase().replace(/[^a-d]/g, '')];
      if (idx === undefined || !options[idx]) return null;
      correctAnswer = options[idx];
    } else {
      correctAnswer = exact;
    }
  } else {
    options = [];
  }

  return {
    format: validFormat,
    difficulty,
    questionText: q.questionText.trim(),
    options,
    correctAnswer,
    acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.map(String) : [correctAnswer],
    explanation: q.explanation.trim(),
    topicName: typeof q.topicName === 'string' ? q.topicName.trim() : '',
    mathVariant: typeof q.mathVariant === 'string' ? q.mathVariant.trim() : null,
    courseVariant: typeof q.courseVariant === 'string' ? q.courseVariant.trim() : null,
  };
}

async function generateForChapterBatch(ai, model, batch) {
  const promptPayload = batch.map((ch) => ({
    chapterId: ch.id,
    classNumber: ch.classNumber,
    subject: ch.subjectName,
    textbook: ch.bookName,
    chapterNumber: ch.chapterNumber,
    chapterTitle: ch.title,
    theme: ch.theme || '',
    description: (ch.description || '').slice(0, 260),
    topics: ch.topics.slice(0, 8).map((t) => t.name),
    sampleLectures: ch.videos.slice(0, 6).map((v) => v.title),
    allowedFormats: getAllowedFormatsForSubject(ch.subjectName, ch.classNumber),
    neededCount: ch.needed,
  }));

  const instruction = [
    'You are an expert Indian NCERT / CBSE 2026-27 curriculum author.',
    'Generate high-accuracy, chapter-specific practice questions ONLY from the exact chapter, textbook, topics, and lectures provided below.',
    'STRICT RULES:',
    '1. NEVER invent generic boilerplate questions. Every question must test an actual theorem, calculation, scientific fact, historical/geographical concept, or literary/grammar rule of that chapter.',
    '2. For Mathematics & Science numericals, verify calculations carefully before finalizing correctAnswer.',
    '3. For MCQ / ASSERTION_REASON / CASE_BASED / COMPETENCY_BASED, provide exactly 4 distinct options and ensure correctAnswer matches one option verbatim.',
    '4. Use Devanagari script for Hindi and Sanskrit questions/answers.',
    '5. Do NOT include deleted NCERT topics.',
    '6. Return ONLY valid JSON: { "chapters": [ { "chapterId": "...", "questions": [ { "format": "...", "difficulty": "Easy|Medium|Hard", "topicName": "...", "questionText": "...", "options": ["..."], "correctAnswer": "...", "acceptedAnswers": ["..."], "explanation": "..." } ] } ] }',
    '',
    `INPUT CHAPTERS:\n${JSON.stringify(promptPayload)}`,
  ].join('\n');

  const res = await ai.models.generateContent({
    model,
    contents: instruction,
    config: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      abortSignal: AbortSignal.timeout(45000),
    },
  });

  const text = (res.text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  return JSON.parse(text);
}

async function main() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite').trim();
  if (!apiKey) {
    console.error('GEMINI_API_KEY missing in environment.');
    process.exit(1);
  }

  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  const pg = await startPgServer(5432);
  const prisma = new PrismaClient();

  try {
    const chapters = await prisma.chapter.findMany({
      where: { syllabusStatus: 'CURRENT_2026_27' },
      include: {
        subject: { include: { class: true } },
        topics: { where: { syllabusStatus: 'CURRENT_2026_27' }, orderBy: { order: 'asc' } },
        videos: { where: { isApproved: true, syllabusStatus: 'CURRENT_2026_27', isPyq: false }, take: 8 },
        notes: { take: 1 },
        questions: { select: { id: true, questionText: true } },
      },
      orderBy: [{ subject: { class: { classNumber: 'asc' } } }, { subject: { order: 'asc' } }, { chapterNumber: 'asc' }],
    });

    const eligible = [];
    for (const ch of chapters) {
      const hasSource =
        ch.topics.length > 0 ||
        ch.videos.length > 0 ||
        ch.notes.length > 0 ||
        (ch.description && ch.description.trim().length >= 35);
      if (!hasSource) continue;
      const existingCount = ch.questions.length;
      if (existingCount >= TARGET_MIN_PER_CHAPTER) continue;

      eligible.push({
        id: ch.id,
        classId: ch.subject.classId,
        classNumber: ch.subject.class.classNumber,
        subjectId: ch.subjectId,
        subjectName: ch.subject.name,
        bookName: ch.textbookName || ch.subject.bookName || 'NCERT',
        textbookEdition: ch.textbookEdition || 'NCERT 2026-27',
        chapterNumber: ch.chapterNumber,
        title: ch.title,
        theme: ch.theme,
        description: ch.description,
        topics: ch.topics,
        videos: ch.videos,
        existingTexts: new Set(ch.questions.map((q) => q.questionText.trim().toLowerCase())),
        needed: TARGET_MIN_PER_CHAPTER - existingCount,
      });
    }

    console.log(`[Hydrate] Eligible active chapters needing starter questions: ${eligible.length} (out of ${chapters.length})`);

    const batches = [];
    for (let i = 0; i < eligible.length; i += BATCH_SIZE) {
      batches.push(eligible.slice(i, i + BATCH_SIZE));
    }

    let insertedTotal = 0;
    let failedBatches = 0;
    let idx = 0;

    async function worker(workerId) {
      while (idx < batches.length) {
        const myBatchIdx = idx++;
        const batch = batches[myBatchIdx];
        try {
          const parsed = await generateForChapterBatch(ai, model, batch);
          const chMap = new Map(batch.map((b) => [b.id, b]));

          for (const chOut of parsed?.chapters || []) {
            const target = chMap.get(chOut.chapterId);
            if (!target) continue;
            const allowedFormats = getAllowedFormatsForSubject(target.subjectName, target.classNumber);

            for (const rawQ of chOut.questions || []) {
              const valid = validateGeneratedQuestion(rawQ, allowedFormats);
              if (!valid) continue;
              const normText = valid.questionText.toLowerCase();
              if (target.existingTexts.has(normText)) continue;
              target.existingTexts.add(normText);

              const matchedTopic = target.topics.find(
                (t) =>
                  valid.topicName &&
                  (t.name.toLowerCase() === valid.topicName.toLowerCase() ||
                    t.name.toLowerCase().includes(valid.topicName.toLowerCase()))
              ) || target.topics[0];

              const legacyType =
                valid.format === 'TRUE_FALSE'
                  ? 'TRUE_FALSE'
                  : valid.format === 'NUMERICAL'
                  ? 'NUMERICAL'
                  : 'MCQ';

              await prisma.question.create({
                data: {
                  classId: target.classId,
                  subjectId: target.subjectId,
                  chapterId: target.id,
                  topicId: matchedTopic?.id || null,
                  academicSession: '2026-27',
                  textbookEdition: target.textbookEdition,
                  type: legacyType,
                  questionFormat: valid.format,
                  questionText: valid.questionText,
                  optionsJson: JSON.stringify(valid.options),
                  correctAnswer: valid.correctAnswer,
                  acceptedAnswersJson: JSON.stringify(valid.acceptedAnswers),
                  explanation: valid.explanation,
                  difficulty: valid.difficulty,
                  source: 'Gemini + NCERT 2026-27 Syllabus Context',
                  sourceReference: `${target.subjectName} Ch ${target.chapterNumber}: ${target.title}`,
                  verificationStatus: 'AI_GENERATED_VERIFIED',
                  isPyq: false,
                  mathVariant: valid.mathVariant,
                  courseVariant: valid.courseVariant,
                },
              });
              insertedTotal++;
            }
          }
          if ((myBatchIdx + 1) % 10 === 0 || myBatchIdx === batches.length - 1) {
            console.log(`[Hydrate] Progress batch ${myBatchIdx + 1}/${batches.length} | insertedTotal=${insertedTotal}`);
          }
        } catch (err) {
          failedBatches++;
          console.warn(`[Hydrate W${workerId}] Batch ${myBatchIdx + 1} skipped:`, (err?.message || '').slice(0, 120));
        }
      }
    }

    await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i + 1)));

    const totalQuestionsNow = await prisma.question.count();
    console.log(`[Hydrate] Completed. Newly inserted=${insertedTotal}, failedBatches=${failedBatches}, totalDBQuestions=${totalQuestionsNow}`);
  } finally {
    await prisma.$disconnect();
    await new Promise((r) => pg.server.close(r));
    await pg.db.close();
  }
}

main().catch((err) => {
  console.error('[Hydrate Fatal]', err);
  process.exit(1);
});
