'use client';

import { useRouter } from 'next/navigation';
import { useTransition, type ChangeEvent } from 'react';
import { heroes, type HeroId } from '../../heroes/heroes';
import styles from './page.module.css';

export function PairForm({ left, right }: { left: HeroId; right: HeroId }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const change = ({ currentTarget }: ChangeEvent<HTMLSelectElement>) => {
    const data = new FormData(currentTarget.form!);
    startTransition(() => router.replace(`/comparar?a=${data.get('a')}&b=${data.get('b')}`, { scroll: false }));
  };

  return (
    <form action="/comparar" className={styles.pair} aria-busy={pending} key={`${left}${right}`}>
      {[
        { name: 'a', label: 'Primeiro personagem', value: left, taken: right },
        { name: 'b', label: 'Segundo personagem', value: right, taken: left },
      ].map(({ name, label, value, taken }) => (
        <label key={name}>
          <span className="hidden">{label}</span>
          <select name={name} defaultValue={value} onChange={change}>
            {heroes.map((hero) => (
              <option key={hero.id} value={hero.id} disabled={hero.id === taken}>
                {hero.person}
              </option>
            ))}
          </select>
        </label>
      ))}
      <noscript>
        <button className="sticker small">Comparar</button>
      </noscript>
    </form>
  );
}
