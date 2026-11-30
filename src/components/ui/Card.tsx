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
      className={`bg-[#FBFBF9] border border-[#1A1A1A]/10 rounded-[2px] p-6 text-[#1A1A1A] transition-colors duration-200 ${className}`}
    >
      {children}
    </div>
  );
};
