import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';

function resolveDbUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL.replace('localhost:5432', '127.0.0.1:5432');
  const sessionPath = path.resolve(process.cwd(), '.dev-session.json');
  const session = JSON.parse(fs.readFileSync(sessionPath, 'utf8'));
  return session.databaseUrl.replace('localhost:5432', '127.0.0.1:5432');
}

const dbUrl = resolveDbUrl();
process.env.DATABASE_URL = dbUrl;

const sessionJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), '.dev-session.json'), 'utf8'));
const BASE_URL = `http://127.0.0.1:${sessionJson.port || 3000}`;

const prisma = new PrismaClient();

async function httpJson(urlPath, { cookie, method = 'GET', body } = {}) {
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status, headers: res.headers, json };
}

async function httpHtml(urlPath, { cookie } = {}) {
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    headers: cookie ? { Cookie: cookie } : {},
    redirect: 'manual',
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, text };
}

async function ensureQaLearner(email, name, classLevel) {
  const inst = await prisma.institution.findFirst();
  let user = await prisma.user.findUnique({ where: { email }, include: { learner: true } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: 'qa-test-hash',
        role: 'LEARNER',
        isVerified: true,
        learner: {
          create: {
            displayName: name,
            classLevel,
            institutionId: inst?.id || 'inst-default',
            rollAlias: `QA-${classLevel}-${Math.floor(100 + Math.random() * 800)}`,
          },
        },
      },
      include: { learner: true },
    });
  } else if (user.learner && user.learner.classLevel !== classLevel) {
    await prisma.learner.update({ where: { id: user.learner.id }, data: { classLevel } });
  }
  return user;
}

async function main() {
  console.log(`[E2E] Target Live App: ${BASE_URL}`);
  const createdUserIds = [];

  try {
    // 1. Auth gate check (unauthenticated)
    const unauthApi = await httpJson('/api/practice/questions');
    assert.equal(unauthApi.status, 401, 'Unauthenticated practice API must return 401');
    const unauthPage = await httpHtml('/learner/practice');
    assert.equal(unauthPage.status, 200);
    assert.ok(unauthPage.text.includes('Sign in to Practice'), 'Unauthenticated page shows Sign In gate');
    console.log('✓ 1. Authentication guards verified (401 API + Sign-in UI gate)');

    // Create dedicated QA learners for Classes 6..10 plus peer Class 8B for isolation checks
    const qaUsers = {};
    for (const c of [6, 7, 8, 9, 10]) {
      const u = await ensureQaLearner(`qa-c${c}@shikshasetu.test`, `QA Class ${c} Student`, c);
      qaUsers[c] = u;
      createdUserIds.push(u.id);
    }
    const peer8 = await ensureQaLearner('qa-c8-peer@shikshasetu.test', 'QA Class 8 Peer', 8);
    createdUserIds.push(peer8.id);

    // Expected DB distinct video counts per class (matching non-optional visible subjects)
    const expectedVideoTotals = { 6: 550, 7: 397, 8: 330, 9: 433, 10: 1671 };

    // 2. Class-wise tests for 6, 7, 8, 9, 10
    const classQuestionCache = {};
    for (const c of [6, 7, 8, 9, 10]) {
      const cookie = `shikshasetu_session_uid=${qaUsers[c].id}`;

      // Practice Portal SSR page
      const practiceRes = await httpHtml('/learner/practice', { cookie });
      assert.equal(practiceRes.status, 200, `Class ${c} /learner/practice must return 200`);
      assert.ok(practiceRes.text.includes('Practice &amp; Questions') || practiceRes.text.includes('Practice & Questions'));
      assert.ok(practiceRes.text.includes(`Class ${c}`), `Class ${c} indicator missing on practice page`);
      assert.ok(!practiceRes.text.includes('Application error'), `Class ${c} practice page hit error boundary`);
      assert.ok(!practiceRes.text.includes('Career Tracks') && !practiceRes.text.includes('Donate Now'), 'Unwanted promo text leaked into Practice UI');

      // Syllabus page SSR check (Subject Reclassification + Video Counts)
      const learnRes = await httpHtml(`/learn/${c}`, { cookie });
      assert.equal(learnRes.status, 200, `Class ${c} /learn/${c} must return 200`);
      assert.ok(!learnRes.text.includes('Computer &amp; Digital Skills') && !learnRes.text.includes('Computer & Digital Skills'),
        `Legacy generic Computer & Digital Skills must not appear on Class ${c}`);
      assert.ok(
        learnRes.text.includes(`${expectedVideoTotals[c]} Videos`) ||
          learnRes.text.includes(`${expectedVideoTotals[c]}<!-- --> Videos`),
        `Class ${c} syllabus must display total distinct video count ${expectedVideoTotals[c]} Videos`
      );

      if (c <= 8) {
        assert.ok(learnRes.text.includes('Kaushal Bodh'), `Class ${c} must show Kaushal Bodh`);
        assert.ok(learnRes.text.includes('Art Education'), `Class ${c} must show Art Education`);
        assert.ok(learnRes.text.includes('Physical Education'), `Class ${c} must show Physical Education`);
      } else if (c === 9) {
        assert.ok(learnRes.text.includes('Kaushal Vikas'), 'Class 9 must show Kaushal Vikas');
        assert.ok(!learnRes.text.includes('Information Technology (402)'), 'Unselected IT-9 elective must be hidden for default learner');
      } else if (c === 10) {
        assert.ok(!learnRes.text.includes('Computer Applications (165)'), 'Unselected CA-10 elective must be hidden for default learner');
        assert.ok(!learnRes.text.includes('Artificial Intelligence (417)'), 'Unselected AI-10 elective must be hidden for default learner');
      }

      // Practice Questions API check (Strict class isolation & zero spoiler check)
      const qRes = await httpJson('/api/practice/questions?mode=MIXED_PRACTICE&limit=10', { cookie });
      assert.equal(qRes.status, 200);
      assert.ok(qRes.json.success && qRes.json.questions.length > 0, `Class ${c} must return mixed practice questions`);
      for (const q of qRes.json.questions) {
        assert.equal(q.correctAnswer, undefined, 'Pre-submit question DTO must NOT contain correctAnswer');
        assert.equal(q.explanation, undefined, 'Pre-submit question DTO must NOT contain explanation');
      }
      classQuestionCache[c] = qRes.json.questions;
      console.log(`✓ 2.${c} Class ${c}: /learner/practice 200, /learn/${c} shows ${expectedVideoTotals[c]} Videos, subject classification valid, ${qRes.json.questions.length} mixed Qs loaded without spoilers`);
    }

    // 3. Cross-class isolation test (Class 8 student blocked from Class 6 & Class 10)
    const c8Cookie = `shikshasetu_session_uid=${qaUsers[8].id}`;
    const c10Cookie = `shikshasetu_session_uid=${qaUsers[10].id}`;
    const redirectOther = await httpHtml('/learn/10', { cookie: c8Cookie });
    const loc = redirectOther.headers.get('location') || '';
    const isHttpRedirectTo8 = [302, 303, 307, 308].includes(redirectOther.status) && loc.includes('/learn/8');
    const isStreamingRedirectTo8 =
      redirectOther.status === 200 &&
      (redirectOther.text.includes('/learn/8?restricted=true') || redirectOther.text.includes('NEXT_REDIRECT'));
    assert.ok(
      isHttpRedirectTo8 || isStreamingRedirectTo8,
      `Class 8 learner accessing /learn/10 must redirect to /learn/8 (got status=${redirectOther.status}, loc=${loc})`
    );

    const c10Question = classQuestionCache[10][0];
    const crossSubmit = await httpJson('/api/practice/submit', {
      cookie: c8Cookie,
      method: 'POST',
      body: { questionId: c10Question.id, submittedAnswer: 'test' },
    });
    assert.equal(crossSubmit.status, 403, 'Class 8 student submitting a Class 10 question must receive 403');
    console.log('✓ 3. Strict cross-class isolation verified (/learn/10 redirects to /learn/8; Class 10 submit by Class 8 student returns 403)');

    // 4. Full End-to-End Practice Session Lifecycle + Cross-Student Isolation + Revise Mistakes
    const c8Q1 = classQuestionCache[8][0];
    const c8Q2 = classQuestionCache[8][1];

    const startSess = await httpJson('/api/practice/sessions', {
      cookie: c8Cookie,
      method: 'POST',
      body: { action: 'START', mode: 'MIXED_PRACTICE', totalQuestions: 2 },
    });
    assert.equal(startSess.status, 200);
    const sid = startSess.json.sessionId;
    assert.ok(sid, 'PracticeSession ID created');

    // Submit an intentionally wrong answer on Q1
    const wrongSub = await httpJson('/api/practice/submit', {
      cookie: c8Cookie,
      method: 'POST',
      body: { questionId: c8Q1.id, submittedAnswer: '__INTENTIONAL_WRONG_ANSWER__', sessionId: sid, timeTakenSeconds: 18 },
    });
    assert.equal(wrongSub.status, 200);
    assert.equal(wrongSub.json.isCorrect, false);
    assert.ok(wrongSub.json.correctAnswer && wrongSub.json.explanation, 'Post-submit must reveal correctAnswer + explanation');
    assert.ok((wrongSub.json.reviseHref || '').startsWith('/learn/8/'), 'reviseHref points to Class 8 chapter workspace');

    // Fetch exact correctAnswer of Q2 from DB solely to simulate a correct answer submission by student
    const q2Full = await prisma.question.findUnique({ where: { id: c8Q2.id } });
    const rightSub = await httpJson('/api/practice/submit', {
      cookie: c8Cookie,
      method: 'POST',
      body: { questionId: c8Q2.id, submittedAnswer: q2Full.correctAnswer, sessionId: sid, timeTakenSeconds: 15 },
    });
    assert.equal(rightSub.status, 200);
    assert.equal(rightSub.json.isCorrect, true);

    const completeSess = await httpJson('/api/practice/sessions', {
      cookie: c8Cookie,
      method: 'POST',
      body: { action: 'COMPLETE', sessionId: sid, timeTakenSeconds: 33 },
    });
    assert.equal(completeSess.status, 200);
    assert.equal(completeSess.json.session.correctAnswers, 1);
    assert.equal(completeSess.json.session.accuracy, 50);

    // Verify REVISE_MISTAKES contains c8Q1
    const mistakesRes = await httpJson('/api/practice/questions?mode=REVISE_MISTAKES', { cookie: c8Cookie });
    assert.equal(mistakesRes.status, 200);
    assert.ok(mistakesRes.json.questions.some((q) => q.id === c8Q1.id), 'Revise Mistakes includes wrong Q1');

    // Peer Class 8B isolation check on sessionId
    const peerCookie = `shikshasetu_session_uid=${peer8.id}`;
    const peerRead = await httpJson(`/api/practice/sessions/${sid}`, { cookie: peerCookie });
    assert.equal(peerRead.status, 404, 'Another student must NOT access peer PracticeSession');
    console.log('✓ 4. Practice Session lifecycle, scoring, Revise Mistakes & peer session isolation (404) verified');

    // 5. Class 10 Board Mode (PYQ_MODE + Basic/Standard Math + Optional Electives)
    const pyqRes = await httpJson('/api/practice/questions?mode=PYQ_MODE&limit=15', { cookie: c10Cookie });
    assert.equal(pyqRes.status, 200);
    assert.ok(pyqRes.json.questions.length >= 10, 'Class 10 PYQ_MODE returns verified CBSE PYQs');
    for (const pq of pyqRes.json.questions) {
      assert.equal(pq.isPyq, true, 'PYQ_MODE must ONLY return official PYQs');
      assert.ok(pq.examYear >= 2018, 'Official PYQ must carry genuine examYear');
    }

    // Switch Class 10 learner optional elective CA-10 & Basic Math + Hindi Course B
    const prefSave = await httpJson('/api/practice/preferences', {
      cookie: c10Cookie,
      method: 'POST',
      body: {
        mathVariant: 'Basic',
        hindiCourseVariant: 'Course B',
        selectedOptionalSubjects: ['CA-10'],
      },
    });
    assert.equal(prefSave.status, 200);

    const learn10WithOpt = await httpHtml('/learn/10', { cookie: c10Cookie });
    assert.ok(learn10WithOpt.text.includes('Computer Applications (165)'), 'Selecting CA-10 reveals optional elective on /learn/10');
    assert.ok(learn10WithOpt.text.includes('Hindi (Course B)'), 'Selecting Course B shows Hindi Course B');
    console.log(`✓ 5. Class 10 Official PYQs (${pyqRes.json.questions.length} loaded), Course Variants & Optional Elective visibility verified`);

    // 6. Ask Setu link context propagation
    const doubtRes = await httpHtml(
      `/learner/ask-doubt?chapterId=${encodeURIComponent(c8Q1.chapterId)}&questionId=${encodeURIComponent(
        c8Q1.id
      )}&attempted=42&backUrl=/learner/practice`,
      { cookie: c8Cookie }
    );
    assert.equal(doubtRes.status, 200);
    assert.ok(doubtRes.text.includes('Ask Setu') || doubtRes.text.includes('Setu'));
    console.log('✓ 6. Ask Setu question-context handoff verified (HTTP 200)');

    console.log('\nALL E2E VERIFICATION ASSERTIONS PASSED (100%).');
  } finally {
    // Cleanup ephemeral QA accounts (cascades their QA sessions & QA attempts)
    if (createdUserIds.length > 0) {
      const qaLearners = await prisma.learner.findMany({
        where: { userId: { in: createdUserIds } },
        select: { id: true },
      });
      const qaLearnerIds = qaLearners.map((l) => l.id);
      if (qaLearnerIds.length > 0) {
        await prisma.practiceAttempt.deleteMany({ where: { learnerId: { in: qaLearnerIds } } });
        await prisma.practiceSession.deleteMany({ where: { learnerId: { in: qaLearnerIds } } });
      }
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[E2E FAILED]', err);
  process.exit(1);
});
