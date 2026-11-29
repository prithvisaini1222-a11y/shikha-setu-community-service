/**
 * Non-destructive, resumable, idempotent migration script from the verified
 * local PGlite backup archive (`prisma/pgdata_backup_2026-11-29.zip`) to Neon PostgreSQL.
 *
 * Usage (ONLY when ready for production migration):
 *   $env:DATABASE_URL="<NEON_POOLED_URL>"
 *   $env:DIRECT_URL="<NEON_DIRECT_URL>"
 *   $env:SUPER_ADMIN_PASSWORD="<STRONG_PROD_PASSWORD>"
 *   node scripts/migrate-backup-to-neon.mjs --dry-run
 *   node scripts/migrate-backup-to-neon.mjs
 *   node scripts/migrate-backup-to-neon.mjs --verify-only
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { Prisma, PrismaClient } from '@prisma/client';

const BACKUP_ZIP_PATH = path.resolve(process.cwd(), 'prisma/pgdata_backup_2026-11-29.zip');
const BATCH_SIZE = 250;
const EXPECTED_LEARNING_VIDEO_COUNT = 5652;
const EXPECTED_QUESTION_COUNT = 318;

const ALL_ADMIN_MODULES = [
  'overview',
  'users',
  'learners',
  'volunteers',
  'donors',
  'institutions',
  'verification',
  'curriculum',
  'needs',
  'donations',
  'sessions',
  'reports',
  'impact',
  'notifications',
  'settings',
  'admin_team',
];

const VALID_STARTER_EMAILS = new Set([
  'admin@shikshasetu.org',
  'prithvisaini142218@gmail.com',
  'prithvisaini1222@gmail.com',
  'ashakiran@shikshasetu.org',
  'prerna@shikshasetu.org',
  'snehalaya@shikshasetu.org',
  'navjyoti@shikshasetu.org',
  'priya.volunteer@shikshasetu.org',
  'rahul.volunteer@shikshasetu.org',
  'ananya.volunteer@shikshasetu.org',
  'vikram.volunteer@shikshasetu.org',
  'pooja.pending@shikshasetu.org',
  'rajesh.donor@shikshasetu.org',
  'sunita.donor@shikshasetu.org',
  'aarav.learner@shikshasetu.org',
  'diya.learner@shikshasetu.org',
]);

function isExcludedQaUser(user) {
  const email = String(user.email || '').toLowerCase();
  const name = String(user.name || '').trim();
  if (!VALID_STARTER_EMAILS.has(email)) return true;
  if (/^cm-e2e-/i.test(email) || email.endsWith('@test.local')) return true;
  if (/^(dfgg4|drgerg|raju)$/i.test(name)) return true;
  return false;
}

function hashScryptPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function createLockedHash() {
  return `!INVITE_PENDING!${crypto.randomBytes(24).toString('hex')}`;
}

function buildModelFieldMap() {
  const map = new Map();
  for (const model of Prisma.dmmf.datamodel.models) {
    const scalarFields = new Map();
    for (const f of model.fields) {
      if (f.kind === 'scalar' || f.kind === 'enum') {
        scalarFields.set(f.name, f.type);
      }
    }
    map.set(model.name, scalarFields);
  }
  return map;
}

function coerceRowToModelSchema(row, scalarFields) {
  const out = {};
  for (const [fieldName, fieldType] of scalarFields.entries()) {
    if (!(fieldName in row)) continue;
    const val = row[fieldName];
    if (val === undefined) continue;
    if (val === null) {
      out[fieldName] = null;
      continue;
    }
    if (fieldType === 'DateTime') {
      out[fieldName] = val instanceof Date ? val : new Date(val);
    } else {
      out[fieldName] = val;
    }
  }
  return out;
}

function extractLogicalExportFromZip(zipPath) {
  if (!fs.existsSync(zipPath)) {
    throw new Error(`Verified backup archive not found at ${zipPath}`);
  }
  const tempDir = path.join(os.tmpdir(), `shikshasetu_neon_import_${Date.now()}`);
  try {
    fs.mkdirSync(tempDir, { recursive: true });
    execSync(
      `powershell -NoProfile -Command "Expand-Archive -Path '${zipPath}' -DestinationPath '${tempDir}' -Force"`,
      { stdio: 'pipe' }
    );
    const jsonPath = path.join(tempDir, 'logical_export.json');
    if (!fs.existsSync(jsonPath)) {
      throw new Error('logical_export.json missing inside backup archive.');
    }
    return JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

async function insertInBatches(delegate, rows, label) {
  let inserted = 0;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE);
    if (chunk.length === 0) continue;
    const res = await delegate.createMany({
      data: chunk,
      skipDuplicates: true,
    });
    inserted += res.count || 0;
  }
  console.log(`  - ${label}: source=${rows.length}, newly_inserted=${inserted}`);
  return inserted;
}

function assertTargetDatabaseSafety(allowLocal) {
  const dbUrl = process.env.DATABASE_URL || '';
  if (!dbUrl) {
    throw new Error('DATABASE_URL is not set. Set Neon pooled DATABASE_URL before running.');
  }
  const isLocal = dbUrl.includes('127.0.0.1') || dbUrl.includes('localhost');
  if (isLocal && !allowLocal) {
    throw new Error(
      'Refusing to run against localhost/127.0.0.1 without --allow-local. Set Neon DATABASE_URL & DIRECT_URL.'
    );
  }
}

function assertAllParentRefsExist(modelName, rows, refField, validParentIds, required = true) {
  const missing = [];
  for (const row of rows) {
    const refVal = row[refField];
    if (refVal === null || refVal === undefined) {
      if (required) {
        missing.push({ id: row.id, [refField]: refVal });
      }
      continue;
    }
    if (!validParentIds.has(refVal)) {
      missing.push({ id: row.id, [refField]: refVal });
    }
  }
  if (missing.length > 0) {
    const sample = missing
      .slice(0, 5)
      .map((m) => `${m.id} (${refField}=${m[refField]})`)
      .join(', ');
    throw new Error(
      `Source integrity error in ${modelName}: ${missing.length} record(s) reference missing ${refField}: ${sample}`
    );
  }
}

function prepareFilteredDataset(exportData, fieldMap, superAdminPassword, includeOperational) {
  const tables = exportData.tables || {};
  const mapRows = (modelName, rows) => {
    const schema = fieldMap.get(modelName);
    if (!schema) throw new Error(`Model ${modelName} missing from Prisma DMMF.`);
    return (rows || []).map((r) => coerceRowToModelSchema(r, schema));
  };

  // Fail-fast curriculum completeness assertions (zero silent discarding)
  const rawVideos = tables.LearningVideo || [];
  const rawQuestions = tables.Question || [];
  if (rawVideos.length !== EXPECTED_LEARNING_VIDEO_COUNT) {
    throw new Error(
      `Expected exactly ${EXPECTED_LEARNING_VIDEO_COUNT} LearningVideo records in backup, found ${rawVideos.length}.`
    );
  }
  if (rawQuestions.length !== EXPECTED_QUESTION_COUNT) {
    throw new Error(
      `Expected exactly ${EXPECTED_QUESTION_COUNT} Question records in backup, found ${rawQuestions.length}.`
    );
  }

  // 1. Static Curriculum & Platform Learning Content
  const classes = mapRows('Class', tables.Class);
  const classIds = new Set(classes.map((r) => r.id));

  const subjects = mapRows('Subject', tables.Subject);
  assertAllParentRefsExist('Subject', subjects, 'classId', classIds, true);
  const subjectIds = new Set(subjects.map((r) => r.id));

  const chapters = mapRows('Chapter', tables.Chapter);
  assertAllParentRefsExist('Chapter', chapters, 'subjectId', subjectIds, true);
  const chapterIds = new Set(chapters.map((r) => r.id));

  const topics = mapRows('Topic', tables.Topic);
  assertAllParentRefsExist('Topic', topics, 'chapterId', chapterIds, true);
  const topicIds = new Set(topics.map((r) => r.id));

  const lessons = mapRows('Lesson', tables.Lesson);
  assertAllParentRefsExist('Lesson', lessons, 'chapterId', chapterIds, true);
  assertAllParentRefsExist('Lesson', lessons, 'topicId', topicIds, false);

  const learningVideos = mapRows('LearningVideo', rawVideos);
  assertAllParentRefsExist('LearningVideo', learningVideos, 'chapterId', chapterIds, false);
  assertAllParentRefsExist('LearningVideo', learningVideos, 'topicId', topicIds, false);
  assertAllParentRefsExist('LearningVideo', learningVideos, 'subjectId', subjectIds, false);
  const videoIds = new Set(learningVideos.map((v) => v.id));

  const questions = mapRows('Question', rawQuestions);
  assertAllParentRefsExist('Question', questions, 'chapterId', chapterIds, true);

  if (learningVideos.length !== EXPECTED_LEARNING_VIDEO_COUNT) {
    throw new Error(
      `Retained LearningVideo count mismatch: expected ${EXPECTED_LEARNING_VIDEO_COUNT}, got ${learningVideos.length}.`
    );
  }
  if (questions.length !== EXPECTED_QUESTION_COUNT) {
    throw new Error(
      `Retained Question count mismatch: expected ${EXPECTED_QUESTION_COUNT}, got ${questions.length}.`
    );
  }

  const quizzes = mapRows('Quiz', tables.Quiz);
  assertAllParentRefsExist('Quiz', quizzes, 'chapterId', chapterIds, true);

  const notes = mapRows('Note', tables.Note);
  assertAllParentRefsExist('Note', notes, 'chapterId', chapterIds, true);

  const trustedChannels = mapRows('TrustedChannel', tables.TrustedChannel);
  const careerResources = mapRows('CareerResource', tables.CareerResource);
  const lifeSkills = mapRows('LifeSkill', tables.LifeSkill);

  const lectureKnowledge = mapRows('LectureKnowledge', tables.LectureKnowledge);
  assertAllParentRefsExist('LectureKnowledge', lectureKnowledge, 'chapterId', chapterIds, false);

  const chapterImportantPoints = mapRows(
    'ChapterImportantPoint',
    tables.ChapterImportantPoint
  );
  assertAllParentRefsExist('ChapterImportantPoint', chapterImportantPoints, 'chapterId', chapterIds, true);
  assertAllParentRefsExist('ChapterImportantPoint', chapterImportantPoints, 'topicId', topicIds, false);
  assertAllParentRefsExist(
    'ChapterImportantPoint',
    chapterImportantPoints,
    'lectureVideoId',
    videoIds,
    false
  );

  // 2. Valid Users & Operational Records (exclude QA/test accounts & plain-text demo passwords)
  const rawValidUsers = includeOperational
    ? mapRows('User', tables.User).filter((u) => !isExcludedQaUser(u))
    : [];

  const users = rawValidUsers.map((u) => {
    const email = u.email.toLowerCase();
    const isRootAdmin = email === 'admin@shikshasetu.org';
    const hasModernHash =
      typeof u.passwordHash === 'string' && u.passwordHash.startsWith('scrypt$');

    let safePasswordHash = hasModernHash ? u.passwordHash : createLockedHash();
    if (isRootAdmin) {
      if (superAdminPassword) {
        safePasswordHash = hashScryptPassword(superAdminPassword);
      }
      return {
        ...u,
        email,
        role: 'ADMIN',
        adminRole: 'SUPER_ADMIN',
        adminPermissionsJson: JSON.stringify(ALL_ADMIN_MODULES),
        isActive: true,
        isVerified: true,
        passwordHash: safePasswordHash,
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
      };
    }

    return {
      ...u,
      email,
      adminRole: null,
      adminPermissionsJson: '[]',
      passwordHash: safePasswordHash,
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
    };
  });

  const userIds = new Set(users.map((u) => u.id));
  const institutions = mapRows('Institution', tables.Institution).filter((i) =>
    userIds.has(i.userId)
  );
  const institutionIds = new Set(institutions.map((i) => i.id));

  const volunteers = mapRows('Volunteer', tables.Volunteer).filter((v) => userIds.has(v.userId));
  const volunteerIds = new Set(volunteers.map((v) => v.id));

  const learners = mapRows('Learner', tables.Learner).filter(
    (l) => userIds.has(l.userId) && institutionIds.has(l.institutionId)
  );

  const needs = mapRows('InstitutionNeed', tables.InstitutionNeed).filter((n) =>
    institutionIds.has(n.institutionId)
  );
  const needIds = new Set(needs.map((n) => n.id));

  const volunteerRequests = mapRows('VolunteerRequest', tables.VolunteerRequest).filter(
    (r) => volunteerIds.has(r.volunteerId) && needIds.has(r.needId)
  );
  const requestIds = new Set(volunteerRequests.map((r) => r.id));

  const sessions = mapRows('Session', tables.Session)
    .filter((s) => institutionIds.has(s.institutionId) && volunteerIds.has(s.volunteerId))
    .map((s) => ({
      ...s,
      requestId: s.requestId && requestIds.has(s.requestId) ? s.requestId : null,
      needId: s.needId && needIds.has(s.needId) ? s.needId : null,
    }));
  const sessionIds = new Set(sessions.map((s) => s.id));

  const donations = mapRows('Donation', tables.Donation).filter(
    (d) => userIds.has(d.donorId) && needIds.has(d.needId)
  );

  const certificates = mapRows('Certificate', tables.Certificate)
    .filter((c) => volunteerIds.has(c.volunteerId) && institutionIds.has(c.institutionId))
    .map((c) => ({
      ...c,
      sessionId: c.sessionId && sessionIds.has(c.sessionId) ? c.sessionId : null,
    }));

  return {
    classes,
    subjects,
    chapters,
    topics,
    lessons,
    learningVideos,
    questions,
    quizzes,
    notes,
    trustedChannels,
    careerResources,
    lifeSkills,
    lectureKnowledge,
    chapterImportantPoints,
    users,
    institutions,
    volunteers,
    learners,
    needs,
    volunteerRequests,
    sessions,
    donations,
    certificates,
  };
}

function normalizeCompareValue(val) {
  if (val === undefined || val === null) return null;
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'number' && Number.isNaN(val)) return 'NaN';
  return val;
}

function isIntentionalRegeneratedAuthDifference(modelName, field, existingRow, incomingRow) {
  if (modelName !== 'User') return false;
  const isRootAdmin = String(incomingRow.email || '').toLowerCase() === 'admin@shikshasetu.org';
  if (isRootAdmin) {
    // Super Admin upsert intentionally refreshes passwordHash & Super Admin governance flags
    return ['passwordHash', 'role', 'adminRole', 'adminPermissionsJson', 'isActive', 'isVerified'].includes(
      field
    );
  }
  if (field === 'passwordHash') {
    const existingLocked =
      typeof existingRow.passwordHash === 'string' &&
      existingRow.passwordHash.startsWith('!INVITE_PENDING!');
    const incomingLocked =
      typeof incomingRow.passwordHash === 'string' &&
      incomingRow.passwordHash.startsWith('!INVITE_PENDING!');
    return existingLocked && incomingLocked;
  }
  return false;
}

/**
 * Checks all unique constraints AND detects same-ID, different-data conflicts
 * across all imported models BEFORE writing any rows.
 * Same primary ID + identical field values (or intentionally regenerated auth hashes)
 * remain valid for safe idempotent re-runs.
 */
async function preflightUniqueConflictCheck(prisma, prepared, includeOperational) {
  console.log('\n[Pre-Flight] Checking unique constraints and same-ID data parity in target database...');
  const conflicts = [];
  const dataConflicts = [];

  function checkSingleKey(modelName, fieldName, existingRows, incomingRows, keyExtractor) {
    const existingByKey = new Map();
    for (const row of existingRows) {
      const key = keyExtractor(row);
      if (key !== null && key !== undefined && key !== '') {
        existingByKey.set(key, row.id);
      }
    }
    for (const inc of incomingRows) {
      const key = keyExtractor(inc);
      if (key === null || key === undefined || key === '') continue;
      const existingId = existingByKey.get(key);
      if (existingId && existingId !== inc.id) {
        conflicts.push({
          model: modelName,
          field: fieldName,
          value: String(key),
          existingId,
          incomingId: inc.id,
        });
      }
    }
  }

  function checkSameIdParity(modelName, existingRows, incomingRows) {
    const incomingById = new Map(incomingRows.map((r) => [r.id, r]));
    for (const existingRow of existingRows) {
      const incomingRow = incomingById.get(existingRow.id);
      if (!incomingRow) continue;

      const differingFields = [];
      for (const field of Object.keys(incomingRow)) {
        if (isIntentionalRegeneratedAuthDifference(modelName, field, existingRow, incomingRow)) {
          continue;
        }
        const a = normalizeCompareValue(existingRow[field]);
        const b = normalizeCompareValue(incomingRow[field]);
        if (a !== b) {
          differingFields.push(field);
        }
      }
      if (differingFields.length > 0) {
        dataConflicts.push({
          model: modelName,
          id: existingRow.id,
          differingFields,
        });
      }
    }
  }

  const [
    existingClasses,
    existingSubjects,
    existingChapters,
    existingTopics,
    existingLessons,
    existingVideos,
    existingQuestions,
    existingQuizzes,
    existingNotes,
    existingChannels,
    existingCareerResources,
    existingLifeSkills,
    existingLectureKnowledge,
    existingChapterImportantPoints,
  ] = await Promise.all([
    prisma.class.findMany(),
    prisma.subject.findMany(),
    prisma.chapter.findMany(),
    prisma.topic.findMany(),
    prisma.lesson.findMany(),
    prisma.learningVideo.findMany(),
    prisma.question.findMany(),
    prisma.quiz.findMany(),
    prisma.note.findMany(),
    prisma.trustedChannel.findMany(),
    prisma.careerResource.findMany(),
    prisma.lifeSkill.findMany(),
    prisma.lectureKnowledge.findMany(),
    prisma.chapterImportantPoint.findMany(),
  ]);

  checkSingleKey('Class', 'classNumber', existingClasses, prepared.classes, (r) => r.classNumber);
  checkSingleKey(
    'Subject',
    '[classId, code]',
    existingSubjects,
    prepared.subjects,
    (r) => `${r.classId}::${r.code}`
  );
  checkSingleKey(
    'LearningVideo',
    'youtubeVideoId',
    existingVideos,
    prepared.learningVideos,
    (r) => r.youtubeVideoId
  );
  checkSingleKey(
    'TrustedChannel',
    'channelId',
    existingChannels,
    prepared.trustedChannels,
    (r) => r.channelId
  );
  checkSingleKey(
    'LectureKnowledge',
    'lectureId',
    existingLectureKnowledge,
    prepared.lectureKnowledge,
    (r) => r.lectureId
  );
  checkSingleKey(
    'LectureKnowledge',
    'videoId',
    existingLectureKnowledge,
    prepared.lectureKnowledge,
    (r) => r.videoId
  );

  checkSameIdParity('Class', existingClasses, prepared.classes);
  checkSameIdParity('Subject', existingSubjects, prepared.subjects);
  checkSameIdParity('Chapter', existingChapters, prepared.chapters);
  checkSameIdParity('Topic', existingTopics, prepared.topics);
  checkSameIdParity('Lesson', existingLessons, prepared.lessons);
  checkSameIdParity('LearningVideo', existingVideos, prepared.learningVideos);
  checkSameIdParity('Question', existingQuestions, prepared.questions);
  checkSameIdParity('Quiz', existingQuizzes, prepared.quizzes);
  checkSameIdParity('Note', existingNotes, prepared.notes);
  checkSameIdParity('TrustedChannel', existingChannels, prepared.trustedChannels);
  checkSameIdParity('CareerResource', existingCareerResources, prepared.careerResources);
  checkSameIdParity('LifeSkill', existingLifeSkills, prepared.lifeSkills);
  checkSameIdParity('LectureKnowledge', existingLectureKnowledge, prepared.lectureKnowledge);
  checkSameIdParity(
    'ChapterImportantPoint',
    existingChapterImportantPoints,
    prepared.chapterImportantPoints
  );

  if (includeOperational) {
    const [
      existingUsers,
      existingInstitutions,
      existingVolunteers,
      existingLearners,
      existingNeeds,
      existingVolunteerRequests,
      existingSessions,
      existingDonations,
      existingCertificates,
    ] = await Promise.all([
      prisma.user.findMany(),
      prisma.institution.findMany(),
      prisma.volunteer.findMany(),
      prisma.learner.findMany(),
      prisma.institutionNeed.findMany(),
      prisma.volunteerRequest.findMany(),
      prisma.session.findMany(),
      prisma.donation.findMany(),
      prisma.certificate.findMany(),
    ]);

    checkSingleKey('User', 'email', existingUsers, prepared.users, (r) =>
      String(r.email || '').toLowerCase()
    );
    checkSingleKey('User', 'firebaseUid', existingUsers, prepared.users, (r) => r.firebaseUid);
    checkSingleKey(
      'Institution',
      'userId',
      existingInstitutions,
      prepared.institutions,
      (r) => r.userId
    );
    checkSingleKey(
      'Volunteer',
      'userId',
      existingVolunteers,
      prepared.volunteers,
      (r) => r.userId
    );
    checkSingleKey('Learner', 'userId', existingLearners, prepared.learners, (r) => r.userId);
    checkSingleKey('Session', 'requestId', existingSessions, prepared.sessions, (r) => r.requestId);
    checkSingleKey(
      'Certificate',
      'certificateNumber',
      existingCertificates,
      prepared.certificates,
      (r) => r.certificateNumber
    );
    checkSingleKey(
      'Certificate',
      'sessionId',
      existingCertificates,
      prepared.certificates,
      (r) => r.sessionId
    );
    checkSingleKey(
      'Certificate',
      'verificationCode',
      existingCertificates,
      prepared.certificates,
      (r) => r.verificationCode
    );

    checkSameIdParity('User', existingUsers, prepared.users);
    checkSameIdParity('Institution', existingInstitutions, prepared.institutions);
    checkSameIdParity('Volunteer', existingVolunteers, prepared.volunteers);
    checkSameIdParity('Learner', existingLearners, prepared.learners);
    checkSameIdParity('InstitutionNeed', existingNeeds, prepared.needs);
    checkSameIdParity('VolunteerRequest', existingVolunteerRequests, prepared.volunteerRequests);
    checkSameIdParity('Session', existingSessions, prepared.sessions);
    checkSameIdParity('Donation', existingDonations, prepared.donations);
    checkSameIdParity('Certificate', existingCertificates, prepared.certificates);
  }

  if (conflicts.length > 0) {
    const details = conflicts
      .slice(0, 15)
      .map(
        (c) =>
          `${c.model}.${c.field}="${c.value}" (targetId=${c.existingId}, backupId=${c.incomingId})`
      )
      .join('; ');
    throw new Error(
      `Pre-flight unique conflict check failed (${conflicts.length} conflict(s)) before any writes: ${details}`
    );
  }

  if (dataConflicts.length > 0) {
    const details = dataConflicts
      .slice(0, 15)
      .map((c) => `${c.model}#${c.id} differs on [${c.differingFields.join(', ')}]`)
      .join('; ');
    throw new Error(
      `Pre-flight same-ID data conflict check failed (${dataConflicts.length} mismatched row(s)) before any writes: ${details}`
    );
  }

  console.log('  ✓ Pre-flight unique constraint and same-ID data parity check passed (0 conflicts).');
}

/**
 * Verifies exact ID parity between prepared backup export and target DB for every imported model,
 * reports missing and unexpected IDs separately, and checks FK integrity across curriculum + operational tables.
 */
async function verifyTargetIntegrity(prisma, expected, includeOperational) {
  console.log('\n[Verify] Checking exact ID parity and foreign-key integrity on target DB...');

  const modelsToVerify = [
    ['Class', prisma.class, expected.classes],
    ['Subject', prisma.subject, expected.subjects],
    ['Chapter', prisma.chapter, expected.chapters],
    ['Topic', prisma.topic, expected.topics],
    ['Lesson', prisma.lesson, expected.lessons],
    ['LearningVideo', prisma.learningVideo, expected.learningVideos],
    ['Question', prisma.question, expected.questions],
    ['Quiz', prisma.quiz, expected.quizzes],
    ['Note', prisma.note, expected.notes],
    ['TrustedChannel', prisma.trustedChannel, expected.trustedChannels],
    ['CareerResource', prisma.careerResource, expected.careerResources],
    ['LifeSkill', prisma.lifeSkill, expected.lifeSkills],
    ['LectureKnowledge', prisma.lectureKnowledge, expected.lectureKnowledge],
    ['ChapterImportantPoint', prisma.chapterImportantPoint, expected.chapterImportantPoints],
    ...(includeOperational
      ? [
          ['User', prisma.user, expected.users],
          ['Institution', prisma.institution, expected.institutions],
          ['Volunteer', prisma.volunteer, expected.volunteers],
          ['Learner', prisma.learner, expected.learners],
          ['InstitutionNeed', prisma.institutionNeed, expected.needs],
          ['VolunteerRequest', prisma.volunteerRequest, expected.volunteerRequests],
          ['Session', prisma.session, expected.sessions],
          ['Donation', prisma.donation, expected.donations],
          ['Certificate', prisma.certificate, expected.certificates],
        ]
      : []),
  ];

  const missingSummary = [];
  for (const [modelName, delegate, expectedRows] of modelsToVerify) {
    const actualRows = await delegate.findMany({ select: { id: true } });
    const expectedIds = new Set(expectedRows.map((r) => r.id));
    const actualIds = new Set(actualRows.map((r) => r.id));

    const missingIds = [];
    for (const id of expectedIds) {
      if (!actualIds.has(id)) missingIds.push(id);
    }

    const unexpectedIds = [];
    for (const id of actualIds) {
      if (!expectedIds.has(id)) unexpectedIds.push(id);
    }

    console.log(
      `  - ${modelName}: expected=${expectedIds.size}, actual=${actualIds.size}, missing=${missingIds.length}, unexpected=${unexpectedIds.length}`
    );

    if (unexpectedIds.length > 0) {
      console.log(
        `    ⚠ ${modelName} unexpected IDs (sample): ${unexpectedIds.slice(0, 5).join(', ')}`
      );
    }

    if (missingIds.length > 0) {
      missingSummary.push(
        `${modelName}: missing ${missingIds.length} ID(s) [${missingIds.slice(0, 5).join(', ')}]`
      );
    }
  }

  if (missingSummary.length > 0) {
    throw new Error(`Exact ID verification failed: ${missingSummary.join(' | ')}`);
  }

  // Foreign-key orphan verification across ALL declared Prisma @relation FKs
  const orphanRows = await prisma.$queryRawUnsafe(`
    SELECT
      (SELECT COUNT(*)::int FROM "Subject" s LEFT JOIN "Class" c ON c.id = s."classId" WHERE c.id IS NULL) AS orphan_subjects,
      (SELECT COUNT(*)::int FROM "Chapter" ch LEFT JOIN "Subject" s ON s.id = ch."subjectId" WHERE s.id IS NULL) AS orphan_chapters,
      (SELECT COUNT(*)::int FROM "Topic" t LEFT JOIN "Chapter" ch ON ch.id = t."chapterId" WHERE ch.id IS NULL) AS orphan_topics,
      (SELECT COUNT(*)::int FROM "Lesson" l LEFT JOIN "Chapter" ch ON ch.id = l."chapterId" WHERE ch.id IS NULL) AS orphan_lessons_chapter,
      (SELECT COUNT(*)::int FROM "Lesson" l WHERE l."topicId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Topic" t WHERE t.id = l."topicId")) AS orphan_lessons_topic,
      (SELECT COUNT(*)::int FROM "Question" q LEFT JOIN "Chapter" ch ON ch.id = q."chapterId" WHERE ch.id IS NULL) AS orphan_questions,
      (SELECT COUNT(*)::int FROM "Quiz" qz LEFT JOIN "Chapter" ch ON ch.id = qz."chapterId" WHERE ch.id IS NULL) AS orphan_quizzes,
      (SELECT COUNT(*)::int FROM "Note" n LEFT JOIN "Chapter" ch ON ch.id = n."chapterId" WHERE ch.id IS NULL) AS orphan_notes,
      (SELECT COUNT(*)::int FROM "LearningVideo" v WHERE v."chapterId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Chapter" ch WHERE ch.id = v."chapterId")) AS orphan_videos_chapter,
      (SELECT COUNT(*)::int FROM "LearningVideo" v WHERE v."topicId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Topic" t WHERE t.id = v."topicId")) AS orphan_videos_topic,
      (SELECT COUNT(*)::int FROM "LearningVideo" v WHERE v."subjectId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Subject" s WHERE s.id = v."subjectId")) AS orphan_videos_subject,
      (SELECT COUNT(*)::int FROM "Institution" i LEFT JOIN "User" u ON u.id = i."userId" WHERE u.id IS NULL) AS orphan_institutions,
      (SELECT COUNT(*)::int FROM "Volunteer" v LEFT JOIN "User" u ON u.id = v."userId" WHERE u.id IS NULL) AS orphan_volunteers,
      (SELECT COUNT(*)::int FROM "Learner" l LEFT JOIN "User" u ON u.id = l."userId" WHERE u.id IS NULL) AS orphan_learners_user,
      (SELECT COUNT(*)::int FROM "Learner" l LEFT JOIN "Institution" i ON i.id = l."institutionId" WHERE i.id IS NULL) AS orphan_learners_institution,
      (SELECT COUNT(*)::int FROM "InstitutionNeed" n LEFT JOIN "Institution" i ON i.id = n."institutionId" WHERE i.id IS NULL) AS orphan_needs,
      (SELECT COUNT(*)::int FROM "VolunteerRequest" vr LEFT JOIN "Volunteer" v ON v.id = vr."volunteerId" WHERE v.id IS NULL) AS orphan_requests_volunteer,
      (SELECT COUNT(*)::int FROM "VolunteerRequest" vr LEFT JOIN "InstitutionNeed" n ON n.id = vr."needId" WHERE n.id IS NULL) AS orphan_requests_need,
      (SELECT COUNT(*)::int FROM "Session" se LEFT JOIN "Institution" i ON i.id = se."institutionId" WHERE i.id IS NULL) AS orphan_sessions_institution,
      (SELECT COUNT(*)::int FROM "Session" se LEFT JOIN "Volunteer" v ON v.id = se."volunteerId" WHERE v.id IS NULL) AS orphan_sessions_volunteer,
      (SELECT COUNT(*)::int FROM "Session" se WHERE se."requestId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "VolunteerRequest" vr WHERE vr.id = se."requestId")) AS orphan_sessions_request,
      (SELECT COUNT(*)::int FROM "Session" se WHERE se."needId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "InstitutionNeed" n WHERE n.id = se."needId")) AS orphan_sessions_need,
      (SELECT COUNT(*)::int FROM "Donation" d LEFT JOIN "User" u ON u.id = d."donorId" WHERE u.id IS NULL) AS orphan_donations_donor,
      (SELECT COUNT(*)::int FROM "Donation" d LEFT JOIN "InstitutionNeed" n ON n.id = d."needId" WHERE n.id IS NULL) AS orphan_donations_need,
      (SELECT COUNT(*)::int FROM "Certificate" cert LEFT JOIN "Volunteer" v ON v.id = cert."volunteerId" WHERE v.id IS NULL) AS orphan_certs_volunteer,
      (SELECT COUNT(*)::int FROM "Certificate" cert LEFT JOIN "Institution" i ON i.id = cert."institutionId" WHERE i.id IS NULL) AS orphan_certs_institution,
      (SELECT COUNT(*)::int FROM "Certificate" cert WHERE cert."sessionId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Session" se WHERE se.id = cert."sessionId")) AS orphan_certs_session
  `);

  const orphans = orphanRows[0];
  const failedOrphans = Object.entries(orphans).filter(([, cnt]) => cnt !== 0);
  if (failedOrphans.length > 0) {
    throw new Error(
      `Foreign-key integrity failure: ${failedOrphans.map(([k, v]) => `${k}=${v}`).join(', ')}`
    );
  }
  console.log('  ✓ Foreign-key integrity verified across all 27 declared FK checks (0 orphans).');

  // Separate soft-reference integrity checks (non-@relation ID columns in Prisma schema)
  const softRefRows = await prisma.$queryRawUnsafe(`
    SELECT
      (SELECT COUNT(*)::int FROM "Question" q WHERE q."classId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Class" c WHERE c.id = q."classId")) AS soft_question_class,
      (SELECT COUNT(*)::int FROM "Question" q WHERE q."subjectId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Subject" s WHERE s.id = q."subjectId")) AS soft_question_subject,
      (SELECT COUNT(*)::int FROM "Question" q WHERE q."topicId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Topic" t WHERE t.id = q."topicId")) AS soft_question_topic,
      (SELECT COUNT(*)::int FROM "LectureKnowledge" lk WHERE lk."chapterId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Chapter" ch WHERE ch.id = lk."chapterId")) AS soft_lk_chapter,
      (SELECT COUNT(*)::int FROM "ChapterImportantPoint" cip LEFT JOIN "Chapter" ch ON ch.id = cip."chapterId" WHERE ch.id IS NULL) AS soft_cip_chapter,
      (SELECT COUNT(*)::int FROM "ChapterImportantPoint" cip WHERE cip."topicId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Topic" t WHERE t.id = cip."topicId")) AS soft_cip_topic,
      (SELECT COUNT(*)::int FROM "ChapterImportantPoint" cip WHERE cip."lectureVideoId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "LearningVideo" v WHERE v.id = cip."lectureVideoId")) AS soft_cip_video
  `);

  const softOrphans = softRefRows[0];
  const failedSoft = Object.entries(softOrphans).filter(([, cnt]) => cnt !== 0);
  if (failedSoft.length > 0) {
    throw new Error(
      `Soft-reference integrity failure: ${failedSoft.map(([k, v]) => `${k}=${v}`).join(', ')}`
    );
  }
  console.log('  ✓ Soft-reference integrity verified across all 7 non-FK reference checks (0 dangling refs).');

  const qaUsersFound = await prisma.user.count({
    where: {
      OR: [{ email: { startsWith: 'cm-e2e-' } }, { email: { endsWith: '@test.local' } }],
    },
  });
  if (qaUsersFound > 0) {
    throw new Error(`QA test accounts found in target DB: ${qaUsersFound}`);
  }

  if (includeOperational && expected.users.length > 0) {
    const rootAdmin = await prisma.user.findUnique({
      where: { email: 'admin@shikshasetu.org' },
      select: { email: true, role: true, adminRole: true, isActive: true, passwordHash: true },
    });
    if (
      !rootAdmin ||
      rootAdmin.role !== 'ADMIN' ||
      rootAdmin.adminRole !== 'SUPER_ADMIN' ||
      !rootAdmin.isActive ||
      !rootAdmin.passwordHash.startsWith('scrypt$')
    ) {
      throw new Error('Super Admin verification failed: missing SUPER_ADMIN role or scrypt hash.');
    }
    console.log('  ✓ Super Admin (admin@shikshasetu.org) verified active with scrypt password hash.');
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has('--dry-run');
  const verifyOnly = args.has('--verify-only');
  const allowLocal = args.has('--allow-local');
  const curriculumOnly = args.has('--curriculum-only');
  const superAdminPassword = (process.env.SUPER_ADMIN_PASSWORD || '').trim();

  console.log('[Neon Migration] Loading verified backup archive...');
  const exportData = extractLogicalExportFromZip(BACKUP_ZIP_PATH);
  const fieldMap = buildModelFieldMap();

  const prepared = prepareFilteredDataset(
    exportData,
    fieldMap,
    superAdminPassword,
    !curriculumOnly
  );

  console.log('[Neon Migration] Prepared filtered dataset summary:');
  console.log(`  - Curriculum: Class=${prepared.classes.length}, Subject=${prepared.subjects.length}, Chapter=${prepared.chapters.length}, Topic=${prepared.topics.length}, Lesson=${prepared.lessons.length}, LearningVideo=${prepared.learningVideos.length}, Question=${prepared.questions.length}, Quiz=${prepared.quizzes.length}`);
  console.log(`  - Resources: TrustedChannel=${prepared.trustedChannels.length}, CareerResource=${prepared.careerResources.length}, LifeSkill=${prepared.lifeSkills.length}, LectureKnowledge=${prepared.lectureKnowledge.length}, ChapterImportantPoint=${prepared.chapterImportantPoints.length}, Note=${prepared.notes.length}`);
  console.log(`  - Clean Accounts & Ops: User=${prepared.users.length} (excluded ${exportData.counts.User - prepared.users.length} QA/test accounts), Institution=${prepared.institutions.length}, Volunteer=${prepared.volunteers.length}, Learner=${prepared.learners.length}, InstitutionNeed=${prepared.needs.length}, Donation=${prepared.donations.length}, Session=${prepared.sessions.length}, Certificate=${prepared.certificates.length}`);

  if (dryRun) {
    console.log('\n✅ --dry-run completed cleanly. Zero database connections or writes performed.');
    return;
  }

  assertTargetDatabaseSafety(allowLocal);

  if (!verifyOnly && !curriculumOnly && superAdminPassword.length < 10) {
    throw new Error(
      'SUPER_ADMIN_PASSWORD env var (minimum 10 characters) is required when migrating accounts.'
    );
  }

  const prisma = new PrismaClient();
  try {
    if (verifyOnly) {
      await verifyTargetIntegrity(prisma, prepared, !curriculumOnly);
      console.log('\n✅ --verify-only passed.');
      return;
    }

    await preflightUniqueConflictCheck(prisma, prepared, !curriculumOnly);

    console.log('\n[Neon Migration] Inserting records in dependency order (idempotent, skipDuplicates)...');
    await insertInBatches(prisma.class, prepared.classes, 'Class');
    await insertInBatches(prisma.subject, prepared.subjects, 'Subject');
    await insertInBatches(prisma.chapter, prepared.chapters, 'Chapter');
    await insertInBatches(prisma.topic, prepared.topics, 'Topic');
    await insertInBatches(prisma.lesson, prepared.lessons, 'Lesson');
    await insertInBatches(prisma.learningVideo, prepared.learningVideos, 'LearningVideo');
    await insertInBatches(prisma.question, prepared.questions, 'Question');
    await insertInBatches(prisma.quiz, prepared.quizzes, 'Quiz');
    await insertInBatches(prisma.note, prepared.notes, 'Note');
    await insertInBatches(prisma.trustedChannel, prepared.trustedChannels, 'TrustedChannel');
    await insertInBatches(prisma.careerResource, prepared.careerResources, 'CareerResource');
    await insertInBatches(prisma.lifeSkill, prepared.lifeSkills, 'LifeSkill');
    await insertInBatches(prisma.lectureKnowledge, prepared.lectureKnowledge, 'LectureKnowledge');
    await insertInBatches(
      prisma.chapterImportantPoint,
      prepared.chapterImportantPoints,
      'ChapterImportantPoint'
    );

    if (!curriculumOnly) {
      await insertInBatches(prisma.user, prepared.users, 'User');

      // Ensure Super Admin role, permissions & fresh scrypt password hash even if admin row already existed
      const adminPayload = prepared.users.find((u) => u.email === 'admin@shikshasetu.org');
      if (adminPayload) {
        await prisma.user.upsert({
          where: { email: 'admin@shikshasetu.org' },
          update: {
            role: 'ADMIN',
            adminRole: 'SUPER_ADMIN',
            adminPermissionsJson: adminPayload.adminPermissionsJson,
            isActive: true,
            isVerified: true,
            passwordHash: adminPayload.passwordHash,
          },
          create: adminPayload,
        });
      }

      await insertInBatches(prisma.institution, prepared.institutions, 'Institution');
      await insertInBatches(prisma.volunteer, prepared.volunteers, 'Volunteer');
      await insertInBatches(prisma.learner, prepared.learners, 'Learner');
      await insertInBatches(prisma.institutionNeed, prepared.needs, 'InstitutionNeed');
      await insertInBatches(prisma.volunteerRequest, prepared.volunteerRequests, 'VolunteerRequest');
      await insertInBatches(prisma.session, prepared.sessions, 'Session');
      await insertInBatches(prisma.donation, prepared.donations, 'Donation');
      await insertInBatches(prisma.certificate, prepared.certificates, 'Certificate');
    }

    await verifyTargetIntegrity(prisma, prepared, !curriculumOnly);
    console.log('\n✅ Production migration and verification completed successfully.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('❌ Migration failed:', err.message || err);
  process.exit(1);
});
