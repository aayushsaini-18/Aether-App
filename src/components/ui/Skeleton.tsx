import React from 'react';

interface SkeletonProps {
  className?: string;
  id?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', id }) => {
  return (
    <div
      id={id}
      className={`animate-pulse bg-[#1A1A1A]/[0.07] rounded-[2px] ${className}`}
    />
  );
};
