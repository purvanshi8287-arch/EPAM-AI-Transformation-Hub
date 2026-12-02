import React from 'react';
import { CheckCircle2, Clock, Database, HelpCircle, Lightbulb } from 'lucide-react';
import type { ClaimTag } from '../../types/hub';

interface ClaimTagBadgeProps {
  tag: ClaimTag;
  evidenceRef?: string;
}

const TAG_STYLES: Record<
  ClaimTag,
  { classes: string; icon: React.ComponentType<{ className?: string }> }
> = {
  VERIFIED: {
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    icon: CheckCircle2,
  },
  ASSUMED: {
    classes:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    icon: HelpCircle,
  },
  PROPOSED: {
    classes:
      'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800/70',
    icon: Lightbulb,
  },
  PENDING: {
    classes:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    icon: Clock,
  },
  SYNTHETIC: {
    classes:
      'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/70',
    icon: Database,
  },
};

export const ClaimTagBadge: React.FC<ClaimTagBadgeProps> = ({ tag, evidenceRef }) => {
  const { classes, icon: Icon } = TAG_STYLES[tag];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap shrink-0 ${classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{tag}</span>
      {evidenceRef ? <span className="opacity-75">· {evidenceRef}</span> : null}
    </span>
  );
};

interface KpiCardProps {
  label: string;
  value: string;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  footnote: string;
  claimTag: ClaimTag;
  evidenceRef?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  delta,
  deltaTone = 'neutral',
  footnote,
  claimTag,
  evidenceRef,
}) => {
  const deltaClass =
    deltaTone === 'positive'
      ? 'text-emerald-700 dark:text-emerald-400'
      : deltaTone === 'negative'
        ? 'text-rose-700 dark:text-rose-400'
        : 'text-slate-600 dark:text-slate-400';

  return (
    <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 xl:p-5 dark:border-slate-800 dark:bg-[#0F1B2D]">
      <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5">
        <span className="min-w-0 text-[13px] font-medium leading-snug text-slate-600 dark:text-slate-400">
          {label}
        </span>
        <ClaimTagBadge tag={claimTag} evidenceRef={evidenceRef} />
      </div>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <span className="font-mono text-2xl font-semibold tracking-tight text-[#0B192C] tabular-nums whitespace-nowrap dark:text-white">
          {value}
        </span>
        {delta ? (
          <span className={`font-mono text-xs font-medium tabular-nums whitespace-nowrap ${deltaClass}`}>
            {delta}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{footnote}</p>
    </div>
  );
};

interface PageHeaderProps {
  title: string;
  description: string;
  claimTag?: ClaimTag;
  evidenceRef?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  claimTag,
  evidenceRef,
  actions,
}) => {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#0B192C] dark:text-white text-balance">
            {title}
          </h1>
          {claimTag ? <ClaimTagBadge tag={claimTag} evidenceRef={evidenceRef} /> : null}
        </div>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div> : null}
    </div>
  );
};

interface SectionCardProps {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  title,
  subtitle,
  headerRight,
  children,
  className = '',
}) => {
  return (
    <section
      className={`rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F1B2D] ${className}`}
    >
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#0B192C] dark:text-white">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          ) : null}
        </div>
        {headerRight ? <div className="shrink-0">{headerRight}</div> : null}
      </div>
      {children}
    </section>
  );
};
