'use client';

import Link from 'next/link';

interface ClinicalResearchLauncherProps {
  compact?: boolean;
}

/** A consistent, low-risk entry point from each clinical workflow. */
export function ClinicalResearchLauncher({ compact = false }: ClinicalResearchLauncherProps) {
  return (
    <Link
      href="/dashboard/research"
      className={`inline-flex items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/[0.08] font-semibold text-violet-200 transition-colors hover:border-violet-300/40 hover:bg-violet-500/[0.14] ${
        compact ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'
      }`}
      title="Open the research model catalog and Python starter workspace"
    >
      <span aria-hidden="true" className="text-base leading-none">⌘</span>
      {compact ? 'Research tools' : 'Clinical research tools'}
    </Link>
  );
}
