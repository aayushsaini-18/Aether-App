import React, { ReactNode } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';

interface MainLayoutProps {
  children: ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  return (
    <div id="main-layout-wrapper" className="min-h-screen flex flex-col text-slate-900 dark:text-white relative overflow-x-clip transition-colors duration-300">
      <Header />
      <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-2.5 sm:px-6 lg:px-8 py-3 sm:py-6 relative z-10">
        {children}
      </main>
      <Footer />
    </div>
  );
};
