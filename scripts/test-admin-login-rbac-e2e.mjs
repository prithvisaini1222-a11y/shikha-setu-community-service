import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';

function loadSessionConfig() {
  const sessionPath = path.resolve(process.cwd(), '.dev-session.json');
  const session = JSON.parse(fs.readFileSync(sessionPath, 'utf8'));
  const port = session.nextPort || session.port || 3000;
  const dbUrl = (process.env.DATABASE_URL || session.databaseUrl).replace(
    'localhost:5432',
    '127.0.0.1:5432'
  );
  return { baseUrl: `http://127.0.0.1:${port}`, dbUrl };
}

const { baseUrl: BASE_URL, dbUrl: DATABASE_URL } = loadSessionConfig();
process.env.DATABASE_URL = DATABASE_URL;
const prisma = new PrismaClient();

function extractSessionCookie(res) {
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/shikshasetu_session_uid=([^;]+)/);
  return match ? `shikshasetu_session_uid=${match[1]}` : '';
}

async function fetchPage(urlPath, cookie = '') {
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

function assertRedirectOrDenied(res, label) {
  const isHttpRedirect = [302, 303, 307, 308].includes(res.status);
  const isStreamRedirect =
    res.status === 200 &&
    (res.text.includes('NEXT_REDIRECT') || res.text.includes('accessDenied=1'));
  assert.ok(
    isHttpRedirect || isStreamRedirect,
    `${label}: expected redirect/denial, got status=${res.status}, loc=${res.location}`
  );
}

async function main() {
  console.log(`[Admin Login & RBAC E2E] Target: ${BASE_URL}`);

  const createdTestEmails = [];

  try {
    // Prepare lookup data before HTTP phase (respect connection_limit=1)
    const superAdmin = await prisma.user.findUnique({
      where: { email: 'admin@shikshasetu.org' },
    });
    assert.ok(superAdmin, 'Seeded Super Admin (admin@shikshasetu.org) must exist');
    assert.equal(superAdmin.adminRole, 'SUPER_ADMIN', 'Root admin must be SUPER_ADMIN');

    const student = await prisma.user.findFirst({ where: { role: 'LEARNER' } });
    const volunteer = await prisma.user.findFirst({ where: { role: 'VOLUNTEER' } });
    const donor = await prisma.user.findFirst({ where: { role: 'DONOR' } });
    assert.ok(student && volunteer && donor, 'Student, Volunteer, and Donor seed users must exist');

    await prisma.$disconnect();

    // 0. Public Auth Page Checks (Admin Login option present, NO Admin on Join page)
    console.log('0. Verifying /auth/login & /auth/register UI markup...');
    const loginHtml = await fetchPage('/auth/login');
    assert.equal(loginHtml.status, 200, 'GET /auth/login must return 200');
    assert.ok(
      loginHtml.text.includes('Admin Login') && loginHtml.text.includes('open-admin-login'),
      '/auth/login must include the Admin Login toggle'
    );

    const registerHtml = await fetchPage('/auth/register');
    assert.equal(registerHtml.status, 200, 'GET /auth/register must return 200');
    assert.ok(
      !registerHtml.text.includes('Super Admin') &&
        !registerHtml.text.includes('value="ADMIN"') &&
        !registerHtml.text.includes('value="INSTITUTION"'),
      '/auth/register must NEVER expose Admin, Super Admin, or Institution registration'
    );

    // 1. Valid Super Admin Login via /api/auth/admin-login
    console.log('1. Testing valid Super Admin login...');
    const validAdminRes = await fetch(`${BASE_URL}/api/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: superAdmin.email,
        password: superAdmin.passwordHash,
      }),
    });
    const validAdminBody = await validAdminRes.json();
    assert.equal(validAdminRes.status, 200, `Valid admin login failed: ${JSON.stringify(validAdminBody)}`);
    assert.equal(validAdminBody.adminRole, 'SUPER_ADMIN');
    const superAdminCookie = extractSessionCookie(validAdminRes);
    assert.ok(superAdminCookie, 'Valid admin login must set session cookie');
    assert.ok(
      superAdminCookie.includes('.'),
      'Session cookie must be HMAC-signed (<uid>.<sig>)'
    );

    // Tampered signed cookie must be rejected cleanly
    const tamperedCookie = `${superAdminCookie.slice(0, -4)}0000`;
    const tamperedDash = await fetchPage('/dashboard/admin', tamperedCookie);
    assertRedirectOrDenied(tamperedDash, 'Tampered HMAC session cookie');

    // Forgot password endpoint works safely for users and returns enumeration-safe message
    const forgotRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: superAdmin.email }),
    });
    assert.equal(forgotRes.status, 200, 'Forgot password must return enumeration-safe 200');

    const adminDash = await fetchPage('/dashboard/admin', superAdminCookie);
    assert.equal(adminDash.status, 200);
    assert.ok(
      adminDash.text.includes('Super Admin') && adminDash.text.includes('Admin Team'),
      'Super Admin dashboard must render Admin Team & RBAC panel'
    );

    // 2. Invalid Admin Credentials
    console.log('2. Testing invalid Admin credentials...');
    const badCredRes = await fetch(`${BASE_URL}/api/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: superAdmin.email,
        password: 'wrong-password-12345',
      }),
    });
    assert.equal(badCredRes.status, 401, 'Invalid admin credentials must return 401');
    assert.equal(extractSessionCookie(badCredRes), '', 'Invalid login must not set session cookie');

    // Also verify hardcoded demo password fallback does NOT work for ADMIN
    const demoFallbackRes = await fetch(`${BASE_URL}/api/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: superAdmin.email,
        password: 'demo1234',
      }),
    });
    assert.equal(demoFallbackRes.status, 401, 'Hardcoded demo password must NOT work for Admin');

    // 4, 5, 6. Student, Volunteer, and Donor attempting Admin Login MUST be denied
    console.log('4/5/6. Testing Student, Volunteer, and Donor denied on Admin Login...');
    for (const [label, usr] of [
      ['Student', student],
      ['Volunteer', volunteer],
      ['Donor', donor],
    ]) {
      const denyRes = await fetch(`${BASE_URL}/api/auth/admin-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: usr.email,
          password: usr.passwordHash,
        }),
      });
      assert.equal(
        denyRes.status,
        403,
        `${label} (${usr.email}) attempting Admin Login must receive 403 Forbidden, got ${denyRes.status}`
      );
      assert.equal(
        extractSessionCookie(denyRes),
        '',
        `${label} attempting Admin Login must not receive an admin session cookie`
      );
    }

    // 7. Super Admin creates a new scoped Admin + attempts to assign SUPER_ADMIN must fail
    console.log('7. Testing Super Admin creating new scoped Admin (and blocking SUPER_ADMIN creation)...');
    const uniqueEmail = `qa.verifier.${Date.now()}@shikshasetu.org`;
    createdTestEmails.push(uniqueEmail);

    const elevateFailRes = await fetch(`${BASE_URL}/api/admin/accounts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: superAdminCookie,
      },
      body: JSON.stringify({
        name: 'Blocked Super Escalation',
        email: `blocked.${Date.now()}@shikshasetu.org`,
        adminRole: 'SUPER_ADMIN',
        permissions: ['verification'],
      }),
    });
    assert.equal(elevateFailRes.status, 400, 'Creating another SUPER_ADMIN must be rejected');

    const createRes = await fetch(`${BASE_URL}/api/admin/accounts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: superAdminCookie,
      },
      body: JSON.stringify({
        name: 'QA Verification Officer',
        email: uniqueEmail,
        adminRole: 'VERIFICATION_ADMIN',
        permissions: ['overview', 'verification', 'admin_team'], // admin_team must be stripped on server
      }),
    });
    const createBody = await createRes.json();
    assert.equal(createRes.status, 201, `Admin creation failed: ${JSON.stringify(createBody)}`);
    assert.ok(createBody.inviteToken, 'Admin creation must issue one-time invite token');
    assert.ok(
      !createBody.admin.permissions.includes('admin_team'),
      'Server must strip admin_team permission from non-Super Admin accounts'
    );
    const createdAdminId = createBody.admin.id;

    // Attempting login before setup token completion must fail
    const preSetupLogin = await fetch(`${BASE_URL}/api/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: uniqueEmail,
        password: 'Str0ngAdmin!Pass99',
      }),
    });
    assert.equal(preSetupLogin.status, 403, 'Login before password setup must be blocked');

    // Complete password setup via one-time invitation token
    const setupRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: createBody.inviteToken,
        password: 'Str0ngAdmin!Pass99',
        confirmPassword: 'Str0ngAdmin!Pass99',
      }),
    });
    const setupBody = await setupRes.json();
    assert.equal(setupRes.status, 200, `Password setup failed: ${JSON.stringify(setupBody)}`);
    assert.equal(setupBody.isAdmin, true);

    // 8. New Admin logging in with assigned permissions
    console.log('8. Testing new Admin login & server-side permission enforcement...');
    const newAdminLogin = await fetch(`${BASE_URL}/api/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: uniqueEmail,
        password: 'Str0ngAdmin!Pass99',
      }),
    });
    const newAdminLoginBody = await newAdminLogin.json();
    assert.equal(newAdminLogin.status, 200, `New admin login failed: ${JSON.stringify(newAdminLoginBody)}`);
    assert.deepEqual(newAdminLoginBody.permissions, ['overview', 'verification']);
    const newAdminCookie = extractSessionCookie(newAdminLogin);
    assert.ok(newAdminCookie, 'New admin login must set session cookie');

    const newAdminDash = await fetchPage('/dashboard/admin', newAdminCookie);
    assert.equal(newAdminDash.status, 200);
    assert.ok(
      newAdminDash.text.includes('VERIFICATION_ADMIN'),
      'New admin dashboard must show their assigned admin role'
    );
    assert.ok(
      !newAdminDash.text.includes('Administrator Accounts &amp; Access Control'),
      'Ordinary admin must NOT render Super Admin accounts panel'
    );

    // Ordinary admin MUST be blocked from /api/admin/accounts and /api/admin/audit-logs (does not have 'settings')
    const ordListFail = await fetch(`${BASE_URL}/api/admin/accounts`, {
      headers: { Cookie: newAdminCookie },
    });
    assert.equal(ordListFail.status, 403, 'Ordinary admin must get 403 on /api/admin/accounts');

    const ordCreateFail = await fetch(`${BASE_URL}/api/admin/accounts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: newAdminCookie },
      body: JSON.stringify({
        name: 'Rogue Admin',
        email: `rogue.${Date.now()}@shikshasetu.org`,
        adminRole: 'ADMIN',
        permissions: ['overview'],
      }),
    });
    assert.equal(ordCreateFail.status, 403, 'Ordinary admin must get 403 creating admin accounts');

    const ordLogsFail = await fetch(`${BASE_URL}/api/admin/audit-logs`, {
      headers: { Cookie: newAdminCookie },
    });
    assert.equal(ordLogsFail.status, 403, 'Admin without settings permission must get 403 on audit-logs');

    // 3. Inactive Admin account cannot log in AND loses dashboard session immediately
    console.log('3. Testing Super Admin deactivating Admin account and blocking inactive login...');
    const deactivateRes = await fetch(`${BASE_URL}/api/admin/accounts`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: superAdminCookie,
      },
      body: JSON.stringify({
        action: 'toggle_active',
        targetUserId: createdAdminId,
        isActive: false,
      }),
    });
    assert.equal(deactivateRes.status, 200, 'Super Admin must be able to deactivate admin');

    const inactiveDashCheck = await fetchPage('/dashboard/admin', newAdminCookie);
    assertRedirectOrDenied(inactiveDashCheck, 'Deactivated admin existing session');

    const inactiveLoginRes = await fetch(`${BASE_URL}/api/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: uniqueEmail,
        password: 'Str0ngAdmin!Pass99',
      }),
    });
    assert.equal(inactiveLoginRes.status, 403, 'Deactivated admin login must return 403');
    assert.equal(extractSessionCookie(inactiveLoginRes), '', 'Deactivated admin must not get cookie');

    // Super Admin can view Audit Logs & confirm lifecycle events recorded
    console.log('9. Verifying audit log trail via /api/admin/audit-logs...');
    const logsRes = await fetch(`${BASE_URL}/api/admin/audit-logs`, {
      headers: { Cookie: superAdminCookie },
    });
    assert.equal(logsRes.status, 200);
    const logsBody = await logsRes.json();
    const actions = new Set((logsBody.logs || []).map((l) => l.action));
    for (const expectedAction of [
      'ADMIN_LOGIN_SUCCESS',
      'ADMIN_LOGIN_FAILED_PASSWORD',
      'ADMIN_LOGIN_DENIED_NON_ADMIN',
      'ADMIN_ACCOUNT_CREATED',
      'ADMIN_PASSWORD_SETUP_COMPLETED',
      'ADMIN_ACCOUNT_DEACTIVATED',
      'ADMIN_LOGIN_DENIED_INACTIVE',
    ]) {
      assert.ok(actions.has(expectedAction), `Missing expected audit action: ${expectedAction}`);
    }

    console.log('✅ All Admin Login & Super Admin RBAC E2E assertions passed!');
  } finally {
    if (createdTestEmails.length > 0) {
      await prisma.$connect();
      await prisma.user.deleteMany({ where: { email: { in: createdTestEmails } } });
      await prisma.$disconnect();
    }
  }
}

main().catch((err) => {
  console.error('❌ E2E test failed:', err);
  process.exit(1);
});
