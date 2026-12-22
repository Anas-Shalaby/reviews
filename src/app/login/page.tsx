import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { LoginView } from '@/components/auth/login-view';
import { getCurrentUser } from '@/lib/auth';
import { getPublicStats } from '@/lib/analytics';
import { DatabaseNotConfiguredError, DatabaseNotMigratedError } from '@/lib/db';

export const metadata: Metadata = { title: 'تسجيل الدخول' };
export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string };
}) {
  const user = await getCurrentUser();
  if (user) {
    const next = searchParams.next && searchParams.next.startsWith('/') && !searchParams.next.startsWith('//') ? searchParams.next : '/admin';
    redirect(next);
  }
  let stats: { total: number; avg: number; activeBranches: number };
  let databaseError: 'database_not_configured' | 'database_not_migrated' | undefined;
  try {
    stats = await getPublicStats();
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      databaseError = 'database_not_configured';
    } else if (error instanceof DatabaseNotMigratedError) {
      databaseError = 'database_not_migrated';
    } else {
      throw error;
    }
    stats = { total: 0, avg: 0, activeBranches: 0 };
  }

  return (
    <Suspense fallback={null}>
      <LoginView stats={stats} databaseError={databaseError} />
    </Suspense>
  );
}
