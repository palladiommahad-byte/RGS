'use client';

import { FlaskConical } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DEMO_LOGIN } from '@/lib/demo';
import { cn } from '@/lib/utils';

/** "Demo mode", on demo sites only. compact = short label on phones. */
export function DemoBadge({ compact = false, className }: { compact?: boolean; className?: string }) {
  const t = useTranslations('common');
  if (!DEMO_LOGIN) return null;
  return (
    <span
      title={t('demoHint')}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-amber-900',
        className,
      )}
    >
      <FlaskConical className="size-3.5" aria-hidden />
      {compact ? (
        <>
          <span className="sm:hidden">{t('demoShort')}</span>
          <span className="hidden sm:inline">{t('demoMode')}</span>
        </>
      ) : (
        t('demoMode')
      )}
    </span>
  );
}
