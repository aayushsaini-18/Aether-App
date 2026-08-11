import React, { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  id?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '', id }) => {
  return (
    <div
      id={id}
      className={`glass p-6 text-slate-900 dark:text-white transition-all duration-300 ${className}`}
    >
      {children}
    </div>
  );
};
