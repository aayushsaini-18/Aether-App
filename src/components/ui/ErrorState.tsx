import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  message = 'Failed to load weather data. Please check your internet connection or try searching for another city.',
  onRetry,
}) => {
  return (
    <div className="my-12 p-8 text-center max-w-xl mx-auto weather-glass">
      <div className="w-11 h-11 rounded-xl border border-white/18 bg-white/8 flex items-center justify-center mx-auto mb-4 text-[#F2B866]">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h3 className="font-display text-2xl font-semibold text-white mb-2">
        Weather Data Unavailable
      </h3>
      <p className="text-sm text-white/75 mb-6 leading-relaxed">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F2B866] hover:bg-[#F7CA86] text-[#071120] text-[11px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
};
