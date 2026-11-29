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

process.env.DATABASE_URL = resolveDbUrl();
const sessionJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), '.dev-session.json'), 'utf8'));
const BASE_URL = `http://127.0.0.1:${sessionJson.port || 3000}`;

const prisma = new PrismaClient();

async function fetchPage(urlPath, cookie) {
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    headers: cookie ? { Cookie: cookie } : {},
  });
  return { status: res.status, text: await res.text(), contentType: res.headers.get('content-type') || '' };
}

async function ensureQaLearner(email, name, classLevel) {
  const inst = await prisma.institution.findFirst();
  let user = await prisma.user.findUnique({ where: { email }, include: { learner: true } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: 'qa-hash',
        role: 'LEARNER',
        isVerified: true,
        learner: {
          create: {
            displayName: name,
            classLevel,
            institutionId: inst?.id || 'inst-default',
            rollAlias: `QA-C-${classLevel}`,
          },
        },
      },
      include: { learner: true },
    });
  }
  return user;
}

async function main() {
  console.log(`[Career E2E] Testing against ${BASE_URL}`);
  const createdIds = [];

  try {
    // 1. Verify all 8 career images serve HTTP 200 & image/jpeg
    const imgNames = [
      'engineering.jpg',
      'medicine.jpg',
      'technology.jpg',
      'commerce.jpg',
      'law.jpg',
      'design.jpg',
      'research.jpg',
      'entrepreneurship.jpg',
    ];
    for (const img of imgNames) {
      const r = await fetch(`${BASE_URL}/images/career/${img}`);
      assert.equal(r.status, 200, `/images/career/${img} must return HTTP 200`);
      assert.ok((r.headers.get('content-type') || '').includes('image/jpeg'), `${img} must be image/jpeg`);
    }
    console.log(`✓ 1. All ${imgNames.length} local career images serve cleanly (HTTP 200)`);

    // 2. Class 8 Learner -> Must see Class 8 Career Discovery banner, NOT Class 9 & 10 banner
    const u8 = await ensureQaLearner('qa-career-c8@shikshasetu.test', 'QA Aarav C8', 8);
    createdIds.push(u8.id);
    const c8Res = await fetchPage('/career', `shikshasetu_session_uid=${u8.id}`);
    assert.equal(c8Res.status, 200);
    assert.ok(c8Res.text.includes('Class 8') && c8Res.text.includes('Career Discovery'), 'Class 8 learner sees Class 8 Discovery mode');
    assert.ok(!c8Res.text.includes('Class 9 &amp; 10 Secondary Education') && !c8Res.text.includes('Class 9 & 10 Secondary Education'),
      'Outdated Class 9 & 10 Secondary Education banner must not appear');
    assert.ok(c8Res.text.includes('Subjects &amp; Ideas to Explore') || c8Res.text.includes('Subjects & Ideas to Explore'),
      'Class 8 cards show exploration section instead of exam pressure');
    console.log('✓ 2. Class 8 learner Career page shows Class 8 Career Discovery & Exploration cleanly');

    // 3. Class 10 Learner -> Must see Class 10 Pathway Guidance
    const u10 = await ensureQaLearner('qa-career-c10@shikshasetu.test', 'QA Meera C10', 10);
    createdIds.push(u10.id);
    const c10Res = await fetchPage('/career', `shikshasetu_session_uid=${u10.id}`);
    assert.equal(c10Res.status, 200);
    assert.ok(c10Res.text.includes('Class 10') && c10Res.text.includes('Pathway Guidance'), 'Class 10 learner sees Pathway Guidance');
    assert.ok(c10Res.text.includes('Possible Pathway'), 'Class 10 cards show non-rigid Possible Pathway');
    console.log('✓ 3. Class 10 learner Career page shows Subject & Pathway Guidance');

    // 4. All 8 dedicated /career/[id] roadmap detail pages load HTTP 200 with official URLs & accurate disclaimers
    const careerIds = ['eng', 'med', 'tech', 'com', 'law', 'des', 'res', 'ent'];
    for (const cid of careerIds) {
      const detail = await fetchPage(`/career/${cid}`, `shikshasetu_session_uid=${u10.id}`);
      assert.equal(detail.status, 200, `/career/${cid} must return HTTP 200`);
      assert.ok(detail.text.includes('Official Information Links'), `/career/${cid} must render Official Information Links`);
    }
    const medDetail = await fetchPage('/career/med', `shikshasetu_session_uid=${u10.id}`);
    assert.ok(medDetail.text.includes('nta.gov.in/exams/neet/') && medDetail.text.includes('MBBS and BDS'), 'Medicine detail clarifies NEET-UG accurately');
    const techDetail = await fetchPage('/career/tech', `shikshasetu_session_uid=${u10.id}`);
    assert.ok(techDetail.text.includes('JEE is NOT compulsory'), 'Technology detail clarifies JEE is not compulsory');
    console.log(`✓ 4. All ${careerIds.length} /career/[id] detail roadmap pages verified (HTTP 200 + official NTA/CBSE links)`);

    console.log('\nALL CAREER E2E TESTS PASSED (100%).');
  } finally {
    if (createdIds.length > 0) {
      const lrns = await prisma.learner.findMany({ where: { userId: { in: createdIds } }, select: { id: true } });
      const lIds = lrns.map((l) => l.id);
      if (lIds.length > 0) {
        await prisma.learner.deleteMany({ where: { id: { in: lIds } } });
      }
      await prisma.user.deleteMany({ where: { id: { in: createdIds } } });
    }
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[Career E2E Failed]', err);
  process.exit(1);
});
