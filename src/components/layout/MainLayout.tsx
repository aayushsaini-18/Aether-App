import React, { ReactNode } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import { AtmosphericEnvironment, AppVisualMode } from '../weather/AtmosphericEnvironment';
import { WeatherData } from '../../types/weather';

interface MainLayoutProps {
  children: ReactNode;
  weatherData?: WeatherData | null;
  activeMode?: AppVisualMode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  weatherData,
  activeMode = 'weather',
}) => {
  return (
    <div
      id="main-layout-wrapper"
      className="min-h-screen flex flex-col text-[#F8FAFC] relative overflow-x-clip"
    >
      <AtmosphericEnvironment weatherData={weatherData} mode={activeMode} />

      <Header />
      <main id="main-content" className="flex-1 flex flex-col w-full relative z-10">
        {children}
      </main>
      <Footer />
    </div>
  );
};
