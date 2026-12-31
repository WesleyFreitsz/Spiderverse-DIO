'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode, type TouchEvent } from 'react';
import { swipeStep, type HeroId } from '../../../heroes/heroes';

export function PageTurner({ previous, next, children }: { previous: HeroId; next: HeroId; children: ReactNode }) {
  const router = useRouter();
  const origin = useRef<Touch | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    const routes: Record<string, string> = { ArrowLeft: `/heroi/${previous}`, ArrowRight: `/heroi/${next}`, Escape: '/' };
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !routes[event.key]) return;
        event.preventDefault();
        router.push(routes[event.key], { scroll: false });
      },
      { signal: abort.signal },
    );
    return () => abort.abort();
  }, [next, previous, router]);

  const start = ({ touches }: TouchEvent) => {
    origin.current = touches.length === 1 ? (touches[0] as Touch) : null;
  };
  const finish = ({ changedTouches }: TouchEvent) => {
    if (!origin.current) return;
    const step = swipeStep(changedTouches[0].clientX - origin.current.clientX, changedTouches[0].clientY - origin.current.clientY);
    origin.current = null;
    if (step) router.push(`/heroi/${step > 0 ? next : previous}`, { scroll: false });
  };

  return (
    <div style={{ touchAction: 'pan-y pinch-zoom' }} onTouchStart={start} onTouchEnd={finish}>
      {children}
    </div>
  );
}
