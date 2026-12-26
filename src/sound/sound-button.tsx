'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

export function SoundButton() {
  const pathname = usePathname();
  const [on, setOn] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const hero = pathname.startsWith('/heroi/') ? pathname.slice('/heroi/'.length) : null;

  useEffect(() => {
    const audio = player.current;
    if (!audio || !on || !hero) return;
    const abort = new AbortController();
    const play = (file: string) => {
      audio.src = `/vozes/${file}.mp3`;
      audio.play().catch(() => {
        if (!abort.signal.aborted) setOn(false);
      });
    };
    audio.addEventListener('ended', () => play(hero), { signal: abort.signal, once: true });
    play('rasgo');
    return () => {
      abort.abort();
      audio.pause();
    };
  }, [hero, on]);

  return (
    <>
      <audio ref={player} preload="none" />
      <button type="button" className="sticker small" aria-pressed={on} onClick={() => setOn(!on)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9.5v5h3.6L13 19V5L7.6 9.5Z" fill="currentColor" />
          {on ? <path d="M16.5 9a4.4 4.4 0 0 1 0 6M19 6.2a8.6 8.6 0 0 1 0 11.6" /> : <path d="m17 9.5 5 5m0-5-5 5" />}
        </svg>
        {on ? 'Som ligado' : 'Som desligado'}
      </button>
    </>
  );
}
