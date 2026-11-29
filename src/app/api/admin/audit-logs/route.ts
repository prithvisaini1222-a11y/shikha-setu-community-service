import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireAdminApi } from '@/lib/admin/admin-api-auth';

export async function GET(request: NextRequest) {
  const guard = await requireAdminApi('settings');
  if (!guard.ok) return guard.response;

  const entityType = request.nextUrl.searchParams.get('entityType') || undefined;
  const takeParam = Number(request.nextUrl.searchParams.get('limit') || 50);
  const take = Number.isFinite(takeParam) ? Math.min(Math.max(takeParam, 1), 150) : 50;

  const logs = await prisma.auditLog.findMany({
    where: entityType ? { entityType } : undefined,
    include: {
      user: { select: { id: true, name: true, email: true, role: true, adminRole: true } },
    },
    orderBy: { createdAt: 'desc' },
    take,
  });

  return NextResponse.json({ logs });
}
