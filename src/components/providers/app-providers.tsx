'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { I18nProvider } from './i18n-provider';
import { ToastProvider } from '@/components/ui/toast';
import { ConfirmProvider } from '@/components/ui/confirm';
import { AppLoader } from '@/components/brand/app-loader';
import type { Locale } from '@/lib/types';

export function AppProviders({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  return (
    <I18nProvider initialLocale={initialLocale}>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <ConfirmProvider>
            <AppLoader />
            {children}
          </ConfirmProvider>
        </ToastProvider>
      </MotionConfig>
    </I18nProvider>
  );
}
