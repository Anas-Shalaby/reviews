import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { FeedbackView } from '@/components/admin/feedback-view';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'إدارة التقييمات' };
export const dynamic = 'force-dynamic';

export default async function AdminFeedbackPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/feedback');
  return (
    <Suspense fallback={null}>
      <FeedbackView canWrite={user.role === 'admin' || user.role === 'manager'} />
    </Suspense>
  );
}
