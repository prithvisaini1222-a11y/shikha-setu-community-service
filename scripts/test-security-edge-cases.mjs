import { PrismaClient } from '@prisma/client';

const BASE_URL = 'http://localhost:3000';

async function consumeSSE(res) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let doneEvt = null;
  let errorEvt = null;
  const deltas = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const parts = buf.split('\n\n');
    buf = parts.pop() || '';
    for (const part of parts) {
      const line = part.split('\n').find((l) => l.startsWith('data: '));
      if (!line) continue;
      const evt = JSON.parse(line.slice(6));
      if (evt.type === 'delta') deltas.push(evt.text || '');
      if (evt.type === 'done') doneEvt = evt;
      if (evt.type === 'error') errorEvt = evt;
    }
  }
  return { text: doneEvt?.answer || deltas.join(''), doneEvt, errorEvt, chunks: deltas.length };
}

async function main() {
  const prisma = new PrismaClient();
  const c6Math = await prisma.chapter.findFirst({
    where: {
      syllabusStatus: 'CURRENT_2026_27',
      subject: { class: { classNumber: 6 }, name: { contains: 'Math', mode: 'insensitive' } },
      videos: { some: { isApproved: true, syllabusStatus: 'CURRENT_2026_27', isPyq: false } },
    },
    include: {
      videos: { where: { isApproved: true, syllabusStatus: 'CURRENT_2026_27', isPyq: false }, orderBy: { order: 'asc' }, take: 1 },
    },
    orderBy: { chapterNumber: 'asc' },
  });
  const aarav = await prisma.user.findUnique({ where: { email: 'aarav.learner@shikshasetu.org' } });
  const pooja = await prisma.user.findUnique({ where: { email: 'pooja.pending@shikshasetu.org' } });
  await prisma.$disconnect();

  const cookieAarav = `shikshasetu_session_uid=${aarav.id}`;
  const cookiePooja = `shikshasetu_session_uid=${pooja.id}`;

  // 1. Over-length student message (>2000 chars)
  const longRes = await fetch(`${BASE_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookiePooja },
    body: JSON.stringify({ context: { chapterId: c6Math.id }, message: 'a'.repeat(2100) }),
  });
  const longJson = await longRes.json();
  console.log('Over-length message check:', longRes.status === 400 && longJson.errorCode === 'MESSAGE_TOO_LONG' ? 'PASS' : 'FAIL', longRes.status, longJson.errorCode);

  // 2. Class 6 Mathematics live check (if cold video exceeds or succeeds)
  const t0 = Date.now();
  const c6Res = await fetch(`${BASE_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieAarav },
    body: JSON.stringify({
      context: {
        chapterId: c6Math.id,
        lectureVideoId: c6Math.videos[0]?.id,
        contextMode: 'CURRENT_LECTURE',
        language: 'English',
      },
      message: 'What is a pattern or sequence in Class 6 Mathematics? Give a simple example.',
    }),
  });
  const c6Sse = await consumeSSE(c6Res);
  console.log(
    'Class 6 Mathematics check:',
    c6Sse.doneEvt && c6Sse.text.length > 30 ? 'PASS' : 'FAIL',
    `${Date.now() - t0}ms`,
    `chunks=${c6Sse.chunks}`,
    `chars=${c6Sse.text.length}`,
    c6Sse.errorEvt || ''
  );

  // 3. Burst Rate-Limit HTTP 429 test on isolated user Pooja (12 req/min limit -> send 13 lightweight invalid/global or short requests?
  // Wait: rate limit triggers cleanly only on accepted messages before Gemini stream, so let's send 13 parallel/fast calls to global-doubt using abort right after headers or short prompt!)
  let rateLimitedStatus = 0;
  let rateLimitedCode = '';
  const controllers = [];
  for (let i = 1; i <= 14; i++) {
    const ctrl = new AbortController();
    controllers.push(ctrl);
    const r = await fetch(`${BASE_URL}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookiePooja },
      signal: ctrl.signal,
      body: JSON.stringify({ context: { chapterId: 'global-doubt', contextMode: 'ENTIRE_CHAPTER', language: 'English' }, message: `Test ${i}: 2+2?` }),
    });
    if (r.status === 429) {
      const body = await r.json();
      rateLimitedStatus = r.status;
      rateLimitedCode = body.errorCode;
      break;
    }
    // Cancel body immediately so we test burst counter fast without hammering Gemini
    try { await r.body?.cancel(); } catch {}
  }
  console.log('Rate limit HTTP 429 check:', rateLimitedStatus === 429 && rateLimitedCode === 'RATE_LIMITED' ? 'PASS' : 'FAIL', rateLimitedStatus, rateLimitedCode);

  // Clean up test conversations created by Pooja
  const pEnd = new PrismaClient();
  await pEnd.aIConversation.deleteMany({ where: { userId: pooja.id } });
  await pEnd.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
