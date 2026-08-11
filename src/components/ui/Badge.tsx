import React, { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  variant?: 'sky' | 'amber' | 'rose' | 'emerald' | 'slate';
  className?: string;
  id?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'sky',
  className = '',
  id,
}) => {
  const variantStyles = {
    sky: 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/20',
    amber: 'bg-amber-500/15 text-amber-800 border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
    rose: 'bg-rose-500/15 text-rose-800 border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20',
    emerald: 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
    slate: 'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };

  return (
    <span
      id={id}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
