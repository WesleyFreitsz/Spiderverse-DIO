'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { heroes, type HeroId } from '../heroes/heroes';
import styles from './desk-view.module.css';
import layout from './layout.json';
import type { PropKind } from './props';
import type { Arrangement, Edition, Rect } from './scene';

const editions = Object.fromEntries(
  heroes.map(({ id, colors, print }): [string, Edition] => [id, { ...layout.heroes[id], kind: print.kind, paper: colors.paper, ink: colors.ink }]),
) as Record<HeroId, Edition>;

function readArrangement(host: HTMLElement): Arrangement {
  const origin = host.getBoundingClientRect();
  const place = (element: HTMLElement): Rect => {
    const box = element.getBoundingClientRect();
    const [width, height] = [element.offsetWidth, element.offsetHeight];
    return { x: box.left - origin.left + (box.width - width) / 2, y: box.top - origin.top + (box.height - height) / 2, width, height };
  };
  const visible = (selector: string) => [...host.querySelectorAll<HTMLElement>(selector)].filter((element) => element.offsetWidth > 0);
  const turn = (element: HTMLElement) => (Number(element.dataset.turn ?? 0) * Math.PI) / 180;
  const middle = (element: HTMLElement) => {
    const { x, y, width, height } = place(element);
    return { x: x + width / 2, y: y + height / 2, width, height, turn: turn(element) };
  };
  const [art] = visible('[data-art]');
  const [page] = visible('[data-page]');
  return {
    covers: visible('[data-cover]').map((element) => ({ id: element.dataset.cover as HeroId, ...middle(element) })),
    spread: art && page ? { id: art.dataset.art as HeroId, art: place(art), page: place(page) } : null,
    props: visible('[data-prop]').map((element) => ({ kind: element.dataset.prop as PropKind, ...middle(element) })),
  };
}

export function DeskView({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = host.current;
    const surface = canvas.current;
    if (!element || !surface) return;
    const abort = new AbortController();
    const { signal } = abort;
    const goLive = () => element.toggleAttribute('data-live', true);
    const goFlat = () => element.removeAttribute('data-live');

    const start = ({ createDesk }: typeof import('./scene')) => {
      if (signal.aborted) return;
      const desk = createDesk(surface, {
        editions,
        panels: layout.panels,
        still: matchMedia('(prefers-reduced-motion: reduce)').matches,
        sway: matchMedia('(hover: none)').matches,
      });
      let last = '';
      let frame = 0;
      const arrange = () => {
        frame = 0;
        const next = readArrangement(element);
        const key = JSON.stringify(next);
        if (key === last) return;
        last = key;
        desk.arrange(next).then(() => {
          if (signal.aborted) return;
          goLive();
          schedule();
          for (const { dataset } of element.querySelectorAll<HTMLElement>('[data-warm]')) desk.warm(dataset.warm as HeroId);
        }, goFlat);
      };
      const schedule = () => {
        frame ||= requestAnimationFrame(arrange);
      };

      const resizing = new ResizeObserver(() => {
        desk.frame(element.clientWidth, element.clientHeight);
        schedule();
      });
      resizing.observe(element);
      const openPage = () => element.querySelector('[data-page]');
      const firstPage = openPage();
      const changing = new MutationObserver(() => {
        if (openPage() !== firstPage) element.toggleAttribute('data-moved', true);
        schedule();
      });
      changing.observe(element, { childList: true, subtree: true });
      const watching = new IntersectionObserver(([entry]) => desk.run(entry.isIntersecting));
      watching.observe(element);

      const reach = ({ target }: Event) => {
        const id = (target as Element).closest<HTMLElement>('a[data-cover]')?.dataset.cover as HeroId | undefined;
        desk.lift(id ?? null);
        if (id) desk.warm(id);
      };
      const release = () => desk.lift(null);
      element.addEventListener('pointerover', reach, { signal });
      element.addEventListener('focusin', reach, { signal });
      element.addEventListener('pointerleave', release, { signal });
      element.addEventListener('focusout', release, { signal });
      window.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerType === 'mouse') desk.point(event.clientX / innerWidth - 0.5, event.clientY / innerHeight - 0.5);
        },
        { signal },
      );
      surface.addEventListener('webglcontextlost', goFlat, { signal });
      surface.addEventListener('webglcontextrestored', goLive, { signal });
      signal.addEventListener('abort', () => {
        cancelAnimationFrame(frame);
        resizing.disconnect();
        changing.disconnect();
        watching.disconnect();
        goFlat();
        desk.dispose();
      });
    };

    import('./scene').then(start).catch(goFlat);
    return () => abort.abort();
  }, []);

  return (
    <div ref={host} className={`desk ${styles.host}`}>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
