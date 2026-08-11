import React from 'react';

interface SkeletonProps {
  className?: string;
  id?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', id }) => {
  return (
    <div
      id={id}
      className={`animate-pulse bg-slate-200/80 dark:bg-slate-800/80 rounded-xl ${className}`}
    />
  );
};
