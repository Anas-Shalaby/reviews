import type { Metadata } from 'next';
import { KioskExperience } from '@/components/kiosk/kiosk-experience';

export const metadata: Metadata = {
  title: 'قيّم تجربتك — صيدليات HMR',
  description: 'شاركنا تجربتك في الفرع في ثوانٍ — صيدليات HMR.',
};

export const dynamic = 'force-dynamic';

/** Dedicated rating page for a single branch: `/b/<CODE>`. */
export default function BranchRatingPage({ params }: { params: { code: string } }) {
  let code = params.code;
  try {
    code = decodeURIComponent(code);
  } catch {
    // keep the raw value if it is not URI-encoded
  }
  return <KioskExperience initialBranchCode={code} />;
}
