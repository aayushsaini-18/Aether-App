import React, { useEffect, useRef } from 'react';
import { WeatherVisualState } from '../../utils/weatherVisualEngine';

interface WeatherPhysicsCanvasProps {
  visualState: WeatherVisualState;
  isVisible?: boolean;
}

interface CloudPuff {
  ox: number;
  oy: number;
  r: number;
  alpha: number;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  layer: number;
  puffs: CloudPuff[];
}

interface WindRibbon {
  x: number;
  y: number;
  length: number;
  speed: number;
  amp: number;
  phase: number;
  alpha: number;
  width: number;
}

interface LightningBolt {
  segments: Array<{ x1: number; y1: number; x2: number; y2: number; width: number }>;
  alpha: number;
  flashAlpha: number;
}

function getCloudPalette(tint: WeatherVisualState['cloudTint']): [string, string] {
  switch (tint) {
    case 'golden':
      return ['rgba(255, 224, 186, 0.34)', 'rgba(217, 128, 108, 0.18)'];
    case 'storm':
      return ['rgba(148, 169, 194, 0.22)', 'rgba(42, 58, 79, 0.34)'];
    case 'night':
      return ['rgba(148, 184, 232, 0.12)', 'rgba(30, 48, 82, 0.2)'];
    case 'snow':
      return ['rgba(235, 244, 255, 0.34)', 'rgba(186, 208, 230, 0.2)'];
    case 'day':
    default:
      return ['rgba(255, 255, 255, 0.38)', 'rgba(219, 238, 255, 0.22)'];
  }
}

function createLightningBolt(w: number, h: number): LightningBolt {
  const startX = w * (0.2 + Math.random() * 0.6);
  let curX = startX;
  let curY = 0;
  const targetY = h * (0.45 + Math.random() * 0.25);
  const segments: LightningBolt['segments'] = [];

  while (curY < targetY) {
    const nextY = curY + 22 + Math.random() * 34;
    const nextX = curX + (Math.random() - 0.5) * 52;
    segments.push({ x1: curX, y1: curY, x2: nextX, y2: nextY, width: 2.2 });

    if (Math.random() < 0.32) {
      let bx = nextX;
      let by = nextY;
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (let b = 0; b < 3; b++) {
        const nbx = bx + dir * (18 + Math.random() * 28);
        const nby = by + 18 + Math.random() * 24;
        segments.push({ x1: bx, y1: by, x2: nbx, y2: nby, width: 1.1 });
        bx = nbx;
        by = nby;
      }
    }

    curX = nextX;
    curY = nextY;
  }

  return { segments, alpha: 0.95, flashAlpha: 0.16 };
}

/**
 * Ambient atmospheric canvas for volumetric drifting clouds, wind streamlines,
 * and branching storm bolts (rain, snow, and fog particles are handled by CssWeatherOverlay).
 */
export const WeatherPhysicsCanvas: React.FC<WeatherPhysicsCanvasProps> = ({
  visualState,
  isVisible = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<WeatherVisualState>(visualState);
  stateRef.current = visualState;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const isMobile = width < 768;

    const makeCloud = (index: number, total: number): Cloud => {
      const layer = index % 3;
      const puffs: CloudPuff[] = [];
      const puffCount = 5 + (index % 3);
      for (let p = 0; p < puffCount; p++) {
        const t = (p / (puffCount - 1)) * 2 - 1;
        puffs.push({
          ox: t * (70 + (p % 2) * 28),
          oy: Math.abs(t) * 18 - 10 + (p % 2 === 0 ? -6 : 8),
          r: (56 + (1 - Math.abs(t)) * 46) * (0.85 + layer * 0.18),
          alpha: 0.55 + (1 - Math.abs(t)) * 0.35,
        });
      }
      return {
        x: ((index + 0.3) / total) * (width + 420) - 210,
        y: height * (0.08 + layer * 0.14) + (index % 4) * 24,
        scale: isMobile ? 0.72 + layer * 0.16 : 0.95 + layer * 0.28,
        speed: 5 + layer * 5 + (index % 3) * 2,
        layer,
        puffs,
      };
    };

    const clouds: Cloud[] = Array.from({ length: isMobile ? 7 : 12 }, (_, i) =>
      makeCloud(i, isMobile ? 7 : 12)
    );

    const windRibbons: WindRibbon[] = Array.from({ length: isMobile ? 6 : 11 }, (_, i) => ({
      x: Math.random() * width,
      y: height * (0.12 + (i / 11) * 0.72),
      length: 110 + Math.random() * 160,
      speed: 85 + Math.random() * 90,
      amp: 6 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.08 + Math.random() * 0.1,
      width: 1 + Math.random() * 0.8,
    }));

    let activeBolt: LightningBolt | null = null;
    let nextLightningTime = performance.now() + 2800 + Math.random() * 4000;
    let lastTime = performance.now();
    let animId = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const vs = stateRef.current;
      ctx.clearRect(0, 0, width, height);

      const windFactor = Math.max(0.5, Math.min(3.2, (vs.windSpeed || 12) / 14));

      // 1. VOLUMETRIC LAYERED CLOUDS
      const activeCloudCount =
        vs.cloudDensity === 'heavy'
          ? clouds.length
          : vs.cloudDensity === 'medium'
          ? Math.ceil(clouds.length * 0.65)
          : vs.cloudDensity === 'light'
          ? Math.ceil(clouds.length * 0.35)
          : 0;

      if (activeCloudCount > 0) {
        const [lightCol, shadowCol] = getCloudPalette(vs.cloudTint);
        for (let i = 0; i < activeCloudCount; i++) {
          const c = clouds[i];
          if (!prefersReducedMotion) {
            c.x += c.speed * windFactor * dt * 0.9;
            if (c.x - 240 * c.scale > width) {
              c.x = -240 * c.scale;
            }
          }

          for (const puff of c.puffs) {
            const px = c.x + puff.ox * c.scale;
            const py = c.y + puff.oy * c.scale;
            const pr = puff.r * c.scale;
            const grad = ctx.createRadialGradient(px, py - pr * 0.25, pr * 0.1, px, py, pr);
            grad.addColorStop(0, lightCol);
            grad.addColorStop(0.62, shadowCol);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 2. AERODYNAMIC WIND STREAMLINES
      const showWindCount =
        vs.windSpeed >= 26
          ? windRibbons.length
          : vs.windSpeed >= 12 || vs.precipitation !== 'none'
          ? Math.ceil(windRibbons.length * 0.65)
          : Math.ceil(windRibbons.length * 0.35);

      ctx.save();
      for (let i = 0; i < showWindCount; i++) {
        const r = windRibbons[i];
        if (!prefersReducedMotion) {
          r.x += r.speed * windFactor * dt;
          r.phase += dt * 1.4;
          if (r.x - r.length > width + 60) {
            r.x = -r.length - Math.random() * 140;
            r.y = height * (0.1 + Math.random() * 0.78);
          }
        }

        const lineGrad = ctx.createLinearGradient(r.x, r.y, r.x + r.length, r.y);
        const ribbonAlpha = r.alpha * Math.min(1.8, 0.75 + windFactor * 0.45);
        lineGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        lineGrad.addColorStop(0.5, `rgba(226, 240, 255, ${ribbonAlpha.toFixed(3)})`);
        lineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = r.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const steps = 12;
        for (let s = 0; s <= steps; s++) {
          const frac = s / steps;
          const sx = r.x + frac * r.length;
          const sy = r.y + Math.sin(frac * Math.PI * 2 + r.phase) * r.amp;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      ctx.restore();

      // 3. THUNDERSTORM BRANCHING LIGHTNING BOLTS
      if (vs.hasLightning && !prefersReducedMotion) {
        if (!activeBolt && now >= nextLightningTime) {
          activeBolt = createLightningBolt(width, height);
          nextLightningTime = now + 4500 + Math.random() * 6500;
        }

        if (activeBolt) {
          ctx.fillStyle = `rgba(219, 234, 254, ${activeBolt.flashAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, width, height);

          ctx.save();
          ctx.shadowColor = 'rgba(147, 197, 253, 0.9)';
          ctx.shadowBlur = 18;
          ctx.strokeStyle = `rgba(240, 249, 255, ${activeBolt.alpha.toFixed(3)})`;
          for (const seg of activeBolt.segments) {
            ctx.lineWidth = seg.width;
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            ctx.stroke();
          }
          ctx.restore();

          activeBolt.alpha -= dt * 3.8;
          activeBolt.flashAlpha -= dt * 1.4;
          if (activeBolt.alpha <= 0) {
            activeBolt = null;
          }
        }
      }

      if (!prefersReducedMotion && isVisible) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [isVisible]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
};
