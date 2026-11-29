import React from 'react';
import { getCurrentUser } from '@/lib/auth/session';
import { CareerExplorerClient } from '@/components/career/CareerExplorerClient';

export const dynamic = 'force-dynamic';

export default async function CareerPage() {
  const user = await getCurrentUser();
  const isLearnerSession = user?.role === 'LEARNER';
  const classNumber = user?.classLevel || 8;

  return (
    <CareerExplorerClient
      classNumber={classNumber}
      isLearnerSession={isLearnerSession}
      studentName={user?.name || null}
    />
  );
}
