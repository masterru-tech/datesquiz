import { useEffect, useState } from 'react';
import dedSvg from '../assets/ded-moroz.svg?raw';
import { onSpeaking } from '../lib/voice';

interface Props {
  className?: string;
}

/** SVG-ведущий: рот и борода «оживают», пока звучит озвучка. */
export default function DedMoroz({ className = '' }: Props) {
  const [talking, setTalking] = useState(false);

  useEffect(() => onSpeaking(setTalking), []);

  return (
    <div
      role="img"
      aria-label="Дед Мороз-ведущий"
      className={`${talking ? 'talking' : ''} ${className} [&>svg]:h-full [&>svg]:w-auto`}
      dangerouslySetInnerHTML={{ __html: dedSvg }}
    />
  );
}
