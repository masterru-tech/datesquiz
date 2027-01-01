import { useEffect, useRef } from 'react';

interface Props {
  count?: number;
  /** true — снег только внутри родителя (модальное окно), false — на весь экран. */
  local?: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  s: number;
  d: number;
}

export default function Snow({ count = 120, local = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0;
    let h = 0;
    let raf = 0;
    let flakes: Flake[] = [];

    const resize = () => {
      const box = local && canvas.parentElement ? canvas.parentElement : null;
      w = canvas.width = Math.max(1, box ? box.clientWidth : window.innerWidth);
      h = canvas.height = Math.max(1, box ? box.clientHeight : window.innerHeight);
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 3.2,
        s: 0.3 + Math.random() * 0.9,
        d: Math.random() * Math.PI * 2,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const f of flakes) {
        f.y += f.s;
        f.d += 0.01;
        f.x += Math.sin(f.d) * 0.6;
        if (f.y > h + 5) {
          f.y = -5;
          f.x = Math.random() * w;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    draw();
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
