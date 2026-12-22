import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AccessDenied } from '@/components/admin/access-denied';
import { TeamView } from '@/components/admin/team-view';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'فريق العمل' };
export const dynamic = 'force-dynamic';

export default function AdminTeamPage() {
  const user = getCurrentUser();
  if (!user) redirect('/login?next=/admin/team');
  if (user.role !== 'admin') return <AccessDenied />;
  return <TeamView currentUser={user} />;
}
