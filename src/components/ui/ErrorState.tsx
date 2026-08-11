import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Card } from './Card';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  message = 'Failed to load weather data. Please check your internet connection or try searching for another city.',
  onRetry,
}) => {
  return (
    <Card className="my-8 p-8 text-center max-w-xl mx-auto border-rose-300/80 bg-rose-500/10 dark:border-rose-500/30 dark:bg-rose-950/20 shadow-md">
      <div className="w-12 h-12 bg-rose-500/15 rounded-full flex items-center justify-center mx-auto mb-4 text-rose-700 dark:text-rose-400">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Weather Data Unavailable</h3>
      <p className="text-sm text-slate-800 dark:text-white/70 mb-6 leading-relaxed font-semibold">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600 text-white text-xs font-semibold transition-all shadow-lg shadow-rose-500/20 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Try Again</span>
        </button>
      )}
    </Card>
  );
};
