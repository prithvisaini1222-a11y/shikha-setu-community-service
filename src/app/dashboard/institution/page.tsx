import React from 'react';
import { requireRole } from '@/lib/auth/session';
import { UserRole } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { InstitutionDashboardClient } from '@/components/institution/InstitutionDashboardClient';

export const dynamic = 'force-dynamic';

export default async function InstitutionDashboardPage() {
  const user = await requireRole(UserRole.INSTITUTION, 'Institution Portal');

  const institution = await prisma.institution.findFirst({
    where: { userId: user.id },
  });

  if (!institution) {
    return (
      <div className="min-h-[70vh] bg-[#F8FAF8] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2E8E0] p-6 text-center space-y-2 shadow-xs">
          <h1 className="text-lg font-bold text-[#18261E]">Institution Workspace Managed</h1>
          <p className="text-xs text-[#4E5C53]">
            This Institution account does not have an assigned institution profile yet. Contact a ShikshaSetu administrator to complete onboarding.
          </p>
        </div>
      </div>
    );
  }

  const [needs, volunteerRequests, sessions, donations, doubts, learners] = await Promise.all([
    prisma.institutionNeed.findMany({
      where: { institutionId: institution.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.volunteerRequest.findMany({
      where: { need: { institutionId: institution.id } },
      include: { volunteer: true, need: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.session.findMany({
      where: { institutionId: institution.id },
      include: { volunteer: true, certificate: true },
      orderBy: { scheduledStart: 'desc' },
    }),
    prisma.donation.findMany({
      where: { need: { institutionId: institution.id } },
      include: { donor: true, need: true },
      orderBy: { initiatedAt: 'desc' },
    }),
    prisma.doubt.findMany({
      where: {
        OR: [
          { learner: { institutionId: institution.id } },
          { status: 'OPEN' },
        ],
      },
      include: {
        learner: true,
        subject: true,
        chapter: true,
        answeredBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    }),
    prisma.learner.findMany({
      where: { institutionId: institution.id },
      include: {
        progress: { take: 3 },
        quizAttempts: { take: 3, orderBy: { completedAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <InstitutionDashboardClient
        institution={institution}
        needs={needs}
        volunteerRequests={volunteerRequests}
        sessions={sessions}
        donations={donations}
        doubts={doubts}
        learners={learners}
      />
    </div>
  );
}
