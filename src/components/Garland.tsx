const COLORS = ['#ff4d6d', '#f4c35b', '#4dd2ff', '#7cfc98', '#c77dff'];

interface Props {
  position: 'top' | 'bottom';
}

/** Мерцающая гирлянда по краю экрана. */
export default function Garland({ position }: Props) {
  const bulbs = Array.from({ length: 26 }, (_, i) => i);
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute left-0 right-0 z-[1] flex justify-between px-[1vw] ${
        position === 'top' ? 'top-[0.6vh]' : 'bottom-[0.6vh]'
      }`}
    >
      {bulbs.map((i) => (
        <span
          key={i}
          className="garland-bulb animate-twinkle"
          style={{
            background: COLORS[i % COLORS.length],
            boxShadow: `0 0 14px ${COLORS[i % COLORS.length]}`,
            animationDelay: `${(i % 7) * 0.3}s`,
          }}
        />
      ))}
    </div>
  );
}
