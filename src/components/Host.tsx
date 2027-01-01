import { useEffect, useState } from 'react';
import hostSvg from '../assets/host.svg?raw';
import { onSpeaking } from '../lib/voice';

interface Props {
  className?: string;
}

/** Ведущий-сказитель (SVG): книга, голова и свет «оживают», пока звучит озвучка. */
export default function Host({ className = '' }: Props) {
  const [talking, setTalking] = useState(false);

  useEffect(() => onSpeaking(setTalking), []);

  return (
    <div
      role="img"
      aria-label="Ведущий"
      className={`${talking ? 'talking' : ''} ${className} [&>svg]:h-full [&>svg]:w-auto`}
      dangerouslySetInnerHTML={{ __html: hostSvg }}
    />
  );
}
