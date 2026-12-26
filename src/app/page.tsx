import Link from 'next/link';
import { Cover } from '../heroes/cover';
import { heroes } from '../heroes/heroes';
import styles from './page.module.css';

const turns = [-6, 3.5, -3, 6, 5, -4.5, 4];

export default function Home() {
  return (
    <main id="conteudo" className={styles.table}>
      <div className={styles.intro}>
        <h1>
          <span>Sete gibis.</span> <span>Sete dimensões.</span>
        </h1>
        <p>Cada dimensão imprime do seu jeito: retícula, aquarela, nanquim, spray. Puxe um gibi da pilha e abra.</p>
        <div className={styles.actions}>
          <Link href="/quiz" className="sticker yellow">Fazer o quiz</Link>
          <Link href="/comparar" className="sticker">Comparar dois</Link>
        </div>
      </div>
      <div className={styles.region}>
        <ol className={styles.pile} aria-label="Edições">
          {heroes.map((hero, index) => (
            <li key={hero.id}>
              <Cover hero={hero} turn={turns[index]} />
            </li>
          ))}
        </ol>
        <div className={styles.tools} aria-hidden="true">
          <span data-prop="lapis" data-turn="14" />
          <span data-prop="pena" data-turn="-9" />
          <span data-prop="tinta" data-turn="12" />
          <span data-prop="fita" />
        </div>
      </div>
    </main>
  );
}
