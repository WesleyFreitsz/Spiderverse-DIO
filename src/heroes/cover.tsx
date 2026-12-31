import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Hero } from './heroes';

export function Cover({ hero, turn }: { hero: Hero; turn: number }) {
  return (
    <Link href={`/heroi/${hero.id}`} className="cover" data-cover={hero.id} data-turn={turn} style={{ '--turn': `${turn}deg` } as CSSProperties}>
      <Image
        className="flat"
        src={`/capas/${hero.id}.webp`}
        alt={`${hero.name}: ${hero.person}, Terra-${hero.earth}`}
        width={560}
        height={840}
        loading="eager"
        unoptimized
      />
    </Link>
  );
}
