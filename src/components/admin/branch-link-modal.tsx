'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, QrCode as QrIcon } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { QrCode, qrSrc } from '@/components/ui/qr-code';
import { branchName, useI18n } from '@/components/providers/i18n-provider';
import { useToast } from '@/components/ui/toast';
import type { BranchWithStats } from '@/components/admin/branch-form';

/** Modal showing the public rating link + QR code for a single branch. */
export function BranchLinkModal({ branch, onClose }: { branch: BranchWithStats | null; onClose: () => void }) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    setCopied(false);
  }, [branch?.id]);

  const url = branch && origin ? `${origin}/b/${encodeURIComponent(branch.code)}` : '';
  const name = branch ? branchName(branch, locale) : '';

  const copy = async () => {
    if (!url) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      toast.success(t.branches.linkCopied, t.branches.linkCopiedDesc);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error(t.branches.copyFailed, url);
    }
  };

  return (
    <Modal
      open={branch != null}
      onClose={onClose}
      size="md"
      title={t.branches.linkTitle}
      subtitle={name}
      icon={<QrIcon size={20} />}
      footer={
        <>
          <Button variant="secondary" size="md" onClick={onClose}>
            {t.common.close}
          </Button>
          <Button
            variant="primary"
            size="md"
            icon={copied ? <Check size={16} /> : <Copy size={15} />}
            onClick={() => void copy()}
            disabled={!url}
          >
            {copied ? t.branches.linkCopied : t.branches.copyLink}
          </Button>
        </>
      }
    >
      {branch ? (
        <div className="space-y-4 pb-1">
          <p className="text-[13px] leading-relaxed text-ink-muted">{t.branches.linkSubtitle}</p>

          <div className="flex flex-col items-center gap-4 rounded-3xl border border-line/80 bg-canvas/60 p-5 sm:flex-row sm:items-center sm:gap-5">
            <div className="shrink-0 rounded-2xl bg-white p-2 shadow-soft ring-1 ring-line">
              {url ? (
                <QrCode value={url} size={148} alt={t.branches.linkTitle} className="rounded-xl" />
              ) : (
                <div className="skeleton-shimmer h-[148px] w-[148px] rounded-xl" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-center sm:text-start">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-2 py-1 text-[11px] font-bold tracking-[0.08em] text-brand-700 ring-1 ring-brand-100" dir="ltr">
                {branch.code}
              </span>
              <p className="mt-2 text-[13px] font-semibold leading-relaxed text-ink">{name}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-muted">{t.branches.scanHint}</p>
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11.5px] font-semibold text-ink-soft">{t.branches.linkTitle}</p>
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-3 py-2">
              <span dir="ltr" className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink-soft">
                {url || '…'}
              </span>
              <button
                type="button"
                onClick={() => void copy()}
                aria-label={t.branches.copyLink}
                title={t.branches.copyLink}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-ink-muted transition-colors hover:bg-brand-50 hover:text-brand-700"
              >
                {copied ? <Check size={15} className="text-brand-600" /> : <Copy size={15} />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={url ? `/b/${encodeURIComponent(branch.code)}` : '#'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[12.5px] font-semibold text-ink-soft shadow-soft transition-colors hover:border-brand-300/70 hover:bg-brand-50 hover:text-brand-800"
            >
              <ExternalLink size={14} />
              {t.branches.openLink}
            </a>
            {url ? (
              <a
                href={qrSrc(url, 640)}
                download={`hmr-branch-${branch.code}-qr.png`}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[12.5px] font-semibold text-ink-soft shadow-soft transition-colors hover:border-gold-300/70 hover:bg-gold-50 hover:text-ink"
              >
                <Download size={14} />
                {t.branches.downloadQr}
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
