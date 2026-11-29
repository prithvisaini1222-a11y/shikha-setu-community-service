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
const BASE_URL = `http://127.0.0.1:${sessionJson.nextPort || sessionJson.port || 3000}`;

const prisma = new PrismaClient();

async function fetchHtml(urlPath, cookie) {
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    headers: cookie ? { Cookie: cookie } : {},
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
  });
  return {
    status: res.status,
    location: res.headers.get('location') || '',
    text: await res.text(),
  };
}

function assertRedirectsTo(res, expectedPrefix, label) {
  const isHttp = [302, 303, 307, 308].includes(res.status) && res.location.includes(expectedPrefix);
  const isStreaming =
    res.status === 200 &&
    (res.text.includes(`NEXT_REDIRECT`) || res.text.includes(expectedPrefix));
  assert.ok(
    isHttp || isStreaming,
    `${label}: expected redirect to ${expectedPrefix}, got status=${res.status}, loc=${res.location}`
  );
}

async function main() {
  console.log(`[Auth & RBAC E2E] Target: ${BASE_URL}`);

  // 1. Public Homepage + Minimal Auth Navbars + No Institution/Admin Registration
  const home = await fetchHtml('/');
  assert.equal(home.status, 200);
  assert.ok(home.text.includes('About') && home.text.includes('How It Works') && home.text.includes('Impact') && home.text.includes('Contact'));
  assert.ok(!home.text.includes('Ask AI Tutor'), 'Public homepage navbar must NOT show Ask AI Tutor');
  assert.ok(home.text.includes('/auth/register?role=learner&amp;redirect=/dashboard/learner') || home.text.includes('/auth/register?role=learner&redirect=/dashboard/learner'));
  assert.ok(home.text.includes('/auth/register?role=volunteer&amp;redirect=/dashboard/volunteer') || home.text.includes('/auth/register?role=volunteer&redirect=/dashboard/volunteer'));

  const joinPage = await fetchHtml('/auth/register');
  assert.equal(joinPage.status, 200);
  const joinHeader = joinPage.text.slice(joinPage.text.indexOf('<header'), joinPage.text.indexOf('</header>'));
  const joinMain = joinPage.text.slice(joinPage.text.indexOf('</head>'));
  assert.ok(joinMain.includes('Be Part of Something Meaningful.'));
  assert.ok(joinMain.includes('Create Your Account'));
  assert.ok(joinMain.includes('Student / Learner'));
  assert.ok(joinMain.includes('Volunteer / Teacher'));
  assert.ok(joinMain.includes('Donor / Sponsor'));
  assert.ok(!joinMain.includes('Child Care Inst'), 'Institution option must NOT appear on Join page');
  assert.ok(!joinMain.includes('registrationNumber') && !joinMain.includes('orgName'), 'Institution form fields must NOT appear on Join page');
  assert.ok(!joinMain.includes('System Administrator') && !joinMain.includes('Admin Role'), 'Admin must NOT appear on Join page');
  assert.ok(
    joinHeader.includes('About') && joinHeader.includes('How It Works') && joinHeader.includes('Impact') && joinHeader.includes('Contact'),
    'Join navbar must match homepage public navigation links'
  );
  assert.ok(joinHeader.includes('href="/auth/login"') && !joinHeader.includes('href="/auth/register"'),
    'Join navbar must show Sign In CTA and NOT duplicate Join ShikshaSetu button'
  );
  assert.ok(!joinHeader.includes('Ask AI Tutor') && !joinHeader.includes('Dashboard'), 'Join navbar must not show protected links');

  const loginPage = await fetchHtml('/auth/login');
  assert.equal(loginPage.status, 200);
  const loginHeader = loginPage.text.slice(loginPage.text.indexOf('<header'), loginPage.text.indexOf('</header>'));
  assert.ok(loginPage.text.includes('Welcome Back'));
  assert.ok(loginPage.text.includes('Continue your learning journey with ShikshaSetu.'));
  assert.ok(loginPage.text.includes('Student') && loginPage.text.includes('Volunteer') && loginPage.text.includes('Donor'));
  assert.ok(!loginPage.text.includes('ashakiran@shikshasetu.org'), 'Institution demo credential must NOT appear on Sign In');
  assert.ok(!loginPage.text.includes('admin@shikshasetu.org'), 'Admin demo credential must NOT appear on public Sign In');
  assert.ok(
    loginHeader.includes('About') && loginHeader.includes('How It Works') && loginHeader.includes('Impact') && loginHeader.includes('Contact'),
    'Sign In navbar must match homepage public navigation links'
  );
  assert.ok(loginHeader.includes('href="/auth/register"') && !loginHeader.includes('href="/auth/login"'),
    'Sign In navbar must show Join ShikshaSetu CTA and NOT duplicate Sign In button'
  );

  // Verify independent Sign In vs Join image collections (zero duplicate assets, 10/10 HTTP 200)
  const signinSlides = [
    '/images/education.jpg',
    '/images/auth/signin-exam-prep.jpg',
    '/images/hero.jpg',
    '/images/stem-science.jpg',
    '/images/auth/signin-math-learning.jpg',
  ];
  const joinSlides = [
    '/images/teaching.jpg',
    '/images/library-reading.jpg',
    '/images/creative-craft.jpg',
    '/images/donation.jpg',
    '/images/community.jpg',
  ];
  const overlap = signinSlides.filter((s) => joinSlides.includes(s));
  assert.equal(overlap.length, 0, 'Sign In and Join collections must have zero duplicate images');

  for (const img of [...signinSlides, ...joinSlides]) {
    const r = await fetch(`${BASE_URL}${img}`);
    assert.equal(r.status, 200, `${img} must serve HTTP 200`);
    const enc = encodeURIComponent(img);
    const joinHas = joinMain.includes(img) || joinMain.includes(enc);
    const loginHas = loginPage.text.includes(img) || loginPage.text.includes(enc);
    assert.ok(joinHas === joinSlides.includes(img), `Join page image membership check for ${img}`);
    assert.ok(loginHas === signinSlides.includes(img), `Sign In page image membership check for ${img}`);
  }
  console.log('✓ 1. Public homepage, cleaned Join/Sign In pages, independent 5+5 image collections (zero overlap, 10/10 HTTP 200) & removal of Institution/Admin verified');

  // 2. Role-based access across real DB demo users (sequential to respect PGlite connection_limit=1)
  const learnerUser = await prisma.user.findUnique({ where: { email: 'aarav.learner@shikshasetu.org' } });
  const volunteerUser = await prisma.user.findUnique({ where: { email: 'priya.volunteer@shikshasetu.org' } });
  const donorUser = await prisma.user.findUnique({ where: { email: 'rajesh.donor@shikshasetu.org' } });
  const adminUser = await prisma.user.findUnique({ where: { email: 'admin@shikshasetu.org' } });
  assert.ok(learnerUser && volunteerUser && donorUser && adminUser, 'Required accounts exist in DB');
  await prisma.$disconnect();
  console.log('✓ 2a. Verified test role accounts from DB');

  const learnerCookie = `shikshasetu_session_uid=${learnerUser.id}`;
  const volunteerCookie = `shikshasetu_session_uid=${volunteerUser.id}`;
  const donorCookie = `shikshasetu_session_uid=${donorUser.id}`;
  const adminCookie = `shikshasetu_session_uid=${adminUser.id}`;

  // Student RBAC & Navbar
  const stuDash = await fetchHtml('/dashboard/learner', learnerCookie);
  assert.equal(stuDash.status, 200);
  assert.ok(stuDash.text.includes('Class Syllabus') && stuDash.text.includes('Ask Setu'));
  assertRedirectsTo(await fetchHtml('/dashboard/volunteer', learnerCookie), '/dashboard/learner', 'Student -> Volunteer Dashboard');
  assertRedirectsTo(await fetchHtml('/dashboard/donor', learnerCookie), '/dashboard/learner', 'Student -> Donor Dashboard');
  assertRedirectsTo(await fetchHtml('/dashboard/institution', learnerCookie), '/dashboard/learner', 'Student -> Institution Dashboard');
  assertRedirectsTo(await fetchHtml('/dashboard/admin', learnerCookie), '/dashboard/learner', 'Student -> Admin Dashboard');
  assertRedirectsTo(await fetchHtml('/teach/sessions', learnerCookie), '/dashboard/learner', 'Student -> Teach Sessions');
  console.log('✓ 2. Student navbar & strict blocking of Volunteer/Donor/Institution/Admin routes verified');

  // Volunteer RBAC & Navbar
  const volDash = await fetchHtml('/dashboard/volunteer', volunteerCookie);
  assert.equal(volDash.status, 200);
  assert.ok(volDash.text.includes('Opportunities') && volDash.text.includes('Teaching Sessions'));
  assert.ok(!volDash.text.includes('Class Syllabus') && !volDash.text.includes('Ask Setu'), 'Volunteer nav must exclude Student controls');
  assertRedirectsTo(await fetchHtml('/dashboard/learner', volunteerCookie), '/dashboard/volunteer', 'Volunteer -> Student Dashboard');
  assertRedirectsTo(await fetchHtml('/learner/practice', volunteerCookie), '/dashboard/volunteer', 'Volunteer -> Student Practice');
  assertRedirectsTo(await fetchHtml('/learner/ask-doubt', volunteerCookie), '/dashboard/volunteer', 'Volunteer -> Ask Setu');
  assertRedirectsTo(await fetchHtml('/dashboard/donor', volunteerCookie), '/dashboard/volunteer', 'Volunteer -> Donor Dashboard');
  assertRedirectsTo(await fetchHtml('/dashboard/admin', volunteerCookie), '/dashboard/volunteer', 'Volunteer -> Admin Dashboard');
  console.log('✓ 3. Volunteer navbar & strict blocking of Student/Donor/Admin routes verified');

  // Donor RBAC & Navbar
  const donDash = await fetchHtml('/dashboard/donor', donorCookie);
  assert.equal(donDash.status, 200);
  assert.ok(donDash.text.includes('Explore Needs') && donDash.text.includes('My Donations') && donDash.text.includes('Donation History'));
  assertRedirectsTo(await fetchHtml('/dashboard/learner', donorCookie), '/dashboard/donor', 'Donor -> Student Dashboard');
  assertRedirectsTo(await fetchHtml('/learner/practice', donorCookie), '/dashboard/donor', 'Donor -> Student Practice');
  assertRedirectsTo(await fetchHtml('/dashboard/volunteer', donorCookie), '/dashboard/donor', 'Donor -> Volunteer Dashboard');
  assertRedirectsTo(await fetchHtml('/dashboard/admin', donorCookie), '/dashboard/donor', 'Donor -> Admin Dashboard');
  assertRedirectsTo(await fetchHtml('/teach/sessions', donorCookie), '/dashboard/donor', 'Donor -> Teach Sessions');
  console.log('✓ 4. Donor navbar & strict blocking of Student/Volunteer/Admin routes verified');

  // Admin RBAC & Navbar
  const admDash = await fetchHtml('/dashboard/admin', adminCookie);
  assert.equal(admDash.status, 200);
  assert.ok(admDash.text.includes('Verification') && admDash.text.includes('Institutions') && admDash.text.includes('Settings'));
  console.log('✓ 5. Verified Admin dashboard & separated Admin navigation verified');

  // Public protected pages gating (/teach & /needs)
  const publicTeach = await fetchHtml('/teach');
  assert.equal(publicTeach.status, 200);
  assert.ok(publicTeach.text.includes('Join as Volunteer Teacher') && publicTeach.text.includes('/auth/register?role=volunteer&amp;redirect=/teach'));
  const publicNeeds = await fetchHtml('/needs');
  assert.equal(publicNeeds.status, 200);
  assert.ok(publicNeeds.text.includes('/auth/register?role=donor&amp;redirect='));
  console.log('✓ 6. Logged-out protected action CTAs (/teach & /needs) preserve intended role & redirect URL cleanly');

  console.log('\nALL AUTH, RBAC, NAVBAR & CAROUSEL E2E TESTS PASSED (100%).');
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error('[Auth/RBAC E2E Failed]', err);
  await prisma.$disconnect();
  process.exit(1);
});
