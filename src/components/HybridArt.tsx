/** Все SVG гибридов подключаются через импорт Vite (не из public/), поэтому base и пути не ломаются. */
const modules = import.meta.glob('../assets/hybrids/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export function hybridSvg(name: string): string | undefined {
  return modules[`../assets/hybrids/${name}.svg`];
}

interface Props {
  name: string;
  className?: string;
}

export default function HybridArt({ name, className = '' }: Props) {
  const svg = hybridSvg(name);
  if (!svg) {
    return (
      <div className={`flex items-center justify-center rounded-2xl bg-white/10 text-white ${className}`}>
        Рисунок «{name}» не найден
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={`Гибрид: ${name}`}
      className={`flex justify-center [&>svg]:h-full [&>svg]:w-auto ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
