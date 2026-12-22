import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SettingsView } from '@/components/admin/settings-view';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'الإعدادات' };
export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/settings');
  return <SettingsView canWrite={user.role === 'admin' || user.role === 'manager'} user={user} />;
}
