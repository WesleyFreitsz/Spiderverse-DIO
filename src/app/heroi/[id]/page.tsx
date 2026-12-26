import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { findHero, heroes, neighbours, profile } from '../../../heroes/heroes';
import { PageTurner } from './page-turner';
import styles from './page.module.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return heroes.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<'/heroi/[id]'>): Promise<Metadata> {
  const hero = findHero((await params).id);
  if (!hero) return {};
  const title = `${hero.person}, ${hero.name} da Terra-${hero.earth}`;
  const description = `${hero.print.label}. Estreou em ${hero.debut.title}, ${hero.debut.year}.`;
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: `/previa/${hero.id}.jpg`, width: 1200, height: 630, alt: `${hero.person}: ${hero.print.label}` }] },
  };
}

export default async function HeroPage({ params }: PageProps<'/heroi/[id]'>) {
  const hero = findHero((await params).id);
  if (!hero) notFound();
  const { previous, next } = neighbours(hero.id);
  const colors = { '--paper': hero.colors.paper, '--ink': hero.colors.ink, '--accent': hero.colors.accent, '--on-accent': hero.colors.onAccent };

  return (
    <main id="conteudo" className={styles.stage}>
      <PageTurner previous={previous.id} next={next.id}>
        <article key={hero.id} className={styles.spread} style={colors as CSSProperties}>
          <div className={styles.art} data-art={hero.id}>
            <Image
              className={`flat ${styles.print}`}
              src={`/paginas/${hero.id}.webp`}
              alt={`${hero.person}. ${hero.print.label}.`}
              width={900}
              height={1320}
              loading="eager"
              fetchPriority="high"
              unoptimized
            />
            <p className={styles.caption}>Enquanto isso, na <span>Terra-{hero.earth}</span></p>
          </div>
          <div className={styles.page} data-page>
            <div className={styles.text}>
              <header>
                <h1>{hero.name}</h1>
                <p className={styles.person}>{hero.person}</p>
              </header>
              <p className={styles.balloon}>{hero.speech}</p>
              <dl className={styles.profile}>
                {profile(hero).map(({ label, value }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <figure className={styles.debut}>
                <Image src={`/estreias/${hero.id}.webp`} alt={`Capa de ${hero.debut.title}`} width={84} height={127} unoptimized />
                <figcaption>
                  Estreou em <cite>{hero.debut.title}</cite>, {hero.debut.year}.{hero.debut.note && ` ${hero.debut.note}.`}
                </figcaption>
              </figure>
              <p className={styles.press}>
                <strong>{hero.print.label}.</strong> <span>{hero.print.hint}</span>
              </p>
            </div>
          </div>
        </article>
      </PageTurner>
      <nav className={styles.turner} aria-label="Edições">
        <Link href={`/heroi/${previous.id}`} className="sticker" data-warm={previous.id}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M14.5 5 7.5 12l7 7" /></svg>
          <span><span className="hidden">Edição anterior: </span>{previous.person}</span>
        </Link>
        <Link href={`/comparar?a=${hero.id}&b=${next.id}`} className="sticker yellow">Comparar</Link>
        <Link href={`/heroi/${next.id}`} className="sticker" data-warm={next.id}>
          <span><span className="hidden">Próxima edição: </span>{next.person}</span>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m9.5 5 7 7-7 7" /></svg>
        </Link>
      </nav>
    </main>
  );
}
