import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Cover } from '../../../heroes/cover';
import { findHero, heroes } from '../../../heroes/heroes';
import { outcomes } from '../../../quiz/quiz';
import styles from '../page.module.css';
import { ShareButton } from './share-button';

export const dynamicParams = false;

export function generateStaticParams() {
  return heroes.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<'/quiz/[id]'>): Promise<Metadata> {
  const hero = findHero((await params).id);
  if (!hero) return {};
  const title = `Eu sou da Terra-${hero.earth}. E você?`;
  const description = outcomes[hero.id];
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: `/previa/${hero.id}.jpg`, width: 1200, height: 630, alt: `${hero.person}: ${hero.print.label}` }] },
  };
}

export default async function ResultPage({ params }: PageProps<'/quiz/[id]'>) {
  const hero = findHero((await params).id);
  if (!hero) notFound();
  return (
    <main id="conteudo" className={`${styles.stage} ${styles.result}`}>
      <section className={`sheet ${styles.sheet}`}>
        <h1>Terra-{hero.earth}</h1>
        <p className={styles.lead}>Essa é a dimensão de {hero.person}.</p>
        <p>{outcomes[hero.id]}</p>
        <div className={styles.actions}>
          <Link href={`/heroi/${hero.id}`} className="sticker yellow">Abrir este gibi</Link>
          <ShareButton earth={hero.earth} />
          <Link href="/quiz" className="sticker">Fazer o quiz</Link>
        </div>
      </section>
      <div className={styles.prize}><Cover hero={hero} turn={4} /></div>
    </main>
  );
}
