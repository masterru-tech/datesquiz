import { useEffect, useRef } from 'react';

interface Props {
  count?: number;
  /** true — частицы только внутри родителя (окно вопроса), false — на весь экран. */
  local?: boolean;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
  hue: number;
}

/** Плавные золотистые световые частицы (блики), без снежинок. */
export default function Motes({ count = 60, local = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0;
    let h = 0;
    let raf = 0;
    let motes: Mote[] = [];

    const resize = () => {
      const box = local && canvas.parentElement ? canvas.parentElement : null;
      w = canvas.width = Math.max(1, box ? box.clientWidth : window.innerWidth);
      h = canvas.height = Math.max(1, box ? box.clientHeight : window.innerHeight);
      motes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 2.6,
        vy: 0.08 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() < 0.7 ? 43 : 155, // золото или изумруд
      }));
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const m of motes) {
        m.y -= m.vy;
        m.phase += 0.02;
        const x = m.x + Math.sin(m.phase + t / 2000) * 14;
        const alpha = 0.35 + 0.35 * Math.sin(m.phase * 1.3);
        if (m.y < -10) {
          m.y = h + 10;
          m.x = Math.random() * w;
        }
        const g = ctx.createRadialGradient(x, m.y, 0, x, m.y, m.r * 4);
        g.addColorStop(0, `hsla(${m.hue}, 90%, 70%, ${alpha})`);
        g.addColorStop(1, `hsla(${m.hue}, 90%, 60%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, m.y, m.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [count, local]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`pointer-events-none z-0 ${local ? 'absolute inset-0' : 'fixed inset-0'}`}
    />
  );
}
