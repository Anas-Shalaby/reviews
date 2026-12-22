import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import '@fontsource-variable/cairo';
import '@fontsource-variable/inter';
import './globals.css';
import { AppProviders } from '@/components/providers/app-providers';
import { LOCALE_COOKIE } from '@/components/providers/i18n-provider';
import type { Locale } from '@/lib/types';

export const metadata: Metadata = {
  title: {
    default: 'صيدليات HMR | تجربة العملاء',
    template: '%s | صيدليات HMR',
  },
  description:
    'منصة HMR لتجربة العملاء — كشك تقييم فوري ولوحة تحليلات تنفيذية لقياس رضا العملاء في كل فروع صيدليات HMR.',
  applicationName: 'HMR CX',
  icons: { icon: '/logo.jpg', apple: '/logo.jpg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#06180F',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieLocale = cookies().get(LOCALE_COOKIE)?.value;
  const locale: Locale = cookieLocale === 'en' ? 'en' : 'ar';

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <AppProviders initialLocale={locale}>{children}</AppProviders>
      </body>
    </html>
  );
}
