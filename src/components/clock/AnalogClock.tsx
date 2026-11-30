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
      // Fallback
    }
  }

  const secondAngle = ((seconds + milliseconds / 1000) / 60) * 360;
  const minuteAngle = ((minutes + seconds / 60) / 60) * 360;
  const hourAngle = (((hours % 12) + minutes / 60) / 12) * 360;

  return (
    <div id="analog-clock-container" className="flex flex-col items-center justify-center">
      <div className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-full border border-white/20 bg-[#071120]/55 backdrop-blur-md shadow-[inset_0_0_28px_rgba(255,255,255,0.06),0_12px_30px_rgba(2,8,23,0.45)] flex items-center justify-center p-4">
        <div className="absolute inset-2 rounded-full border border-white/10 pointer-events-none" />

        {Array.from({ length: 12 }).map((_, i) => {
          const rotation = i * 30;
          return (
            <div
              key={i}
              className="absolute w-full h-full flex justify-center pt-2.5 pointer-events-none"
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              <div
                className={`${
                  i % 3 === 0 ? 'w-[2px] h-3 bg-[#F2B866]' : 'w-[1px] h-2 bg-white/35'
                }`}
              />
            </div>
          );
        })}

        <div className="absolute inset-0 p-6 flex flex-col justify-between items-center font-display text-xs font-semibold text-white/65 pointer-events-none">
          <span>XII</span>
          <div className="w-full flex justify-between px-0.5">
            <span>IX</span>
            <span>III</span>
          </div>
          <span>VI</span>
        </div>

        {/* Hour Hand */}
        <div
          className="absolute bottom-1/2 left-1/2 -translate-x-1/2 origin-bottom pointer-events-none"
          style={{
            transform: `translateX(-50%) rotate(${hourAngle}deg)`,
            height: '27%',
            width: '3.5px',
          }}
        >
          <div className="w-full h-full bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.35)]" />
        </div>

        {/* Minute Hand */}
        <div
          className="absolute bottom-1/2 left-1/2 -translate-x-1/2 origin-bottom pointer-events-none"
          style={{
            transform: `translateX(-50%) rotate(${minuteAngle}deg)`,
            height: '38%',
            width: '2px',
          }}
        >
          <div className="w-full h-full bg-white/90 rounded-full" />
        </div>

        {/* Second Hand */}
        <div
          className="absolute bottom-1/2 left-1/2 -translate-x-1/2 origin-bottom pointer-events-none"
          style={{
            transform: `translateX(-50%) rotate(${secondAngle}deg)`,
            height: '42%',
            width: '1.2px',
          }}
        >
          <div className="w-full h-full bg-[#F2B866] shadow-[0_0_8px_rgba(242,184,102,0.7)]" />
        </div>

        <div className="relative w-2.5 h-2.5 rounded-full bg-[#F2B866] border border-[#071120] shadow-[0_0_10px_rgba(242,184,102,0.85)] z-10" />
      </div>
    </div>
  );
};
