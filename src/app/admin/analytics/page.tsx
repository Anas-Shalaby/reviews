import type { Metadata } from 'next';
import { AnalyticsView } from '@/components/admin/analytics-view';

export const metadata: Metadata = { title: 'التحليلات المتقدمة' };
export const dynamic = 'force-dynamic';

export default function AdminAnalyticsPage() {
  return <AnalyticsView />;
}
