import React, { useEffect, useState } from 'react';

interface AnalogClockProps {
  timezone?: string;
}

export const AnalogClock: React.FC<AnalogClockProps> = ({ timezone }) => {
  const [time, setTime] = useState<Date>(new Date());

  useEffect(() => {
    let animFrameId: number;

    const updateClock = () => {
      setTime(new Date());
      animFrameId = requestAnimationFrame(updateClock);
    };

    animFrameId = requestAnimationFrame(updateClock);
    return () => cancelAnimationFrame(animFrameId);
  }, []);

  // Compute angles for hands taking timezone into account if specified
  let hours = time.getHours();
  let minutes = time.getMinutes();
  let seconds = time.getSeconds();
  let milliseconds = time.getMilliseconds();

  if (timezone) {
    try {
      const targetTimeStr = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: false,
      }).format(time);

      const parts = targetTimeStr.split(':');
      if (parts.length === 3) {
        hours = parseInt(parts[0], 10);
        minutes = parseInt(parts[1], 10);
        seconds = parseInt(parts[2], 10);
      }
    } catch {
      // Fallback to local system time
    }
  }

  const secondAngle = ((seconds + milliseconds / 1000) / 60) * 360;
  const minuteAngle = ((minutes + seconds / 60) / 60) * 360;
  const hourAngle = (((hours % 12) + minutes / 60) / 12) * 360;

  return (
    <div id="analog-clock-container" className="flex flex-col items-center justify-center">
      <div className="relative w-48 h-48 sm:w-64 sm:h-64 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-xl shadow-2xl flex items-center justify-center p-4">
        {/* Outer ambient glowing ring */}
        <div className="absolute inset-0 rounded-full border border-sky-500/20 shadow-[0_0_30px_rgba(56,189,248,0.15)] pointer-events-none" />

        {/* Hour / Minute Tick Marks */}
        {Array.from({ length: 12 }).map((_, i) => {
          const rotation = i * 30;
          return (
            <div
              key={i}
              className="absolute w-full h-full flex justify-center pt-2 pointer-events-none"
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              <div
                className={`rounded-full ${
                  i % 3 === 0
                    ? 'w-1 h-3.5 bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.8)]'
                    : 'w-0.5 h-2 bg-white/30'
                }`}
              />
            </div>
          );
        })}

        {/* 12, 3, 6, 9 Numbers */}
        <div className="absolute inset-0 p-5 flex flex-col justify-between items-center text-[10px] font-bold text-white/40 pointer-events-none">
          <span>12</span>
          <div className="w-full flex justify-between px-1">
            <span>9</span>
            <span>3</span>
          </div>
          <span>6</span>
        </div>

        {/* Hour Hand */}
        <div
          className="absolute bottom-1/2 left-1/2 -translate-x-1/2 origin-bottom transition-transform duration-75 pointer-events-none"
          style={{
            transform: `translateX(-50%) rotate(${hourAngle}deg)`,
            height: '28%',
            width: '5px',
          }}
        >
          <div className="w-full h-full bg-gradient-to-t from-slate-200 to-white rounded-full shadow-md" />
        </div>

        {/* Minute Hand */}
        <div
          className="absolute bottom-1/2 left-1/2 -translate-x-1/2 origin-bottom transition-transform duration-75 pointer-events-none"
          style={{
            transform: `translateX(-50%) rotate(${minuteAngle}deg)`,
            height: '38%',
            width: '3.5px',
          }}
        >
          <div className="w-full h-full bg-gradient-to-t from-sky-200 to-white rounded-full shadow-md" />
        </div>

        {/* Second Hand */}
        <div
          className="absolute bottom-1/2 left-1/2 -translate-x-1/2 origin-bottom pointer-events-none"
          style={{
            transform: `translateX(-50%) rotate(${secondAngle}deg)`,
            height: '42%',
            width: '2px',
          }}
        >
          <div className="w-full h-full bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.9)] rounded-full" />
        </div>

        {/* Center Cap Dot */}
        <div className="relative w-4 h-4 rounded-full bg-sky-400 border-2 border-[#090b13] shadow-[0_0_12px_rgba(56,189,248,0.9)] z-10" />
      </div>
    </div>
  );
};
