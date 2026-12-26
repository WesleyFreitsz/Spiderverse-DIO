export type HeroId =
  | 'spider-man-616'
  | 'spider-woman-65'
  | 'spider-man-1610'
  | 'sp-dr-14512'
  | 'spider-ham-8311'
  | 'spider-man-90214'
  | 'spider-man-928';

export type PrintKind = 'reticula' | 'aquarela' | 'lambe' | 'anime' | 'chapada' | 'nanquim' | 'planta';

export interface Hero {
  id: HeroId;
  name: string;
  person: string;
  earth: string;
  birthday: string | null;
  homeland: string;
  height: number;
  weight: number;
  speech: string;
  debut: { title: string; year: number; note?: string };
  print: { kind: PrintKind; label: string; hint: string };
  colors: { paper: string; ink: string; accent: string; onAccent: string };
}

export const heroes: readonly Hero[] = [
  {
    id: 'spider-man-616',
    name: 'Homem-Aranha',
    person: 'Peter B. Parker',
    earth: '616',
    birthday: '1980-08-27',
    homeland: 'Queens, Nova York',
    height: 1.78,
    weight: 75.75,
    speech: 'Mais de vinte anos de uniforme, um divórcio e muita pizza. Virei professor do Miles sem querer.',
    debut: { title: 'Amazing Fantasy nº 15', year: 1962 },
    print: {
      kind: 'reticula',
      label: 'Retícula de quatro cores, fora de registro',
      hint: 'Mexa o ponteiro: as chapas de cor escorregam.',
    },
    colors: { paper: '#f1e6cf', ink: '#1d1613', accent: '#c81e1e', onAccent: '#ffffff' },
  },
  {
    id: 'spider-woman-65',
    name: 'Mulher-Aranha',
    person: 'Gwen Stacy',
    earth: '65',
    birthday: '2002-03-02',
    homeland: 'Manhattan, Nova York',
    height: 1.65,
    weight: 56.7,
    speech: 'Na minha dimensão, quem levou a picada fui eu. Toco bateria e sinto falta do Peter, meu melhor amigo.',
    debut: { title: 'Edge of Spider-Verse nº 2', year: 2014 },
    print: {
      kind: 'aquarela',
      label: 'Aquarela sobre papel molhado',
      hint: 'Mexa o ponteiro: a tinta corre para o lado.',
    },
    colors: { paper: '#f7f1f3', ink: '#2b1d3a', accent: '#a81e6b', onAccent: '#ffffff' },
  },
  {
    id: 'spider-man-1610',
    name: 'Homem-Aranha',
    person: 'Miles Morales',
    earth: '1610',
    birthday: '1999-08-03',
    homeland: 'Brooklyn, Nova York',
    height: 1.73,
    weight: 72.5,
    speech: 'Estudo no Brooklyn e grafito escondido. Também fico invisível e dou choque com a palma da mão.',
    debut: { title: 'Ultimate Fallout nº 4', year: 2011 },
    print: {
      kind: 'lambe',
      label: 'Spray e lambe-lambe',
      hint: 'Mexa o ponteiro: o estêncil sai do lugar.',
    },
    colors: { paper: '#ddd3c2', ink: '#17131c', accent: '#b3122f', onAccent: '#ffffff' },
  },
  {
    id: 'sp-dr-14512',
    name: 'SP//dr',
    person: 'Peni Parker',
    earth: '14512',
    birthday: '2009-10-22',
    homeland: 'Nova York',
    height: 1.5,
    weight: 47.6,
    speech: 'Piloto o robô que era do meu pai. Quem ajuda lá dentro é uma aranha radioativa, ligada à minha mente.',
    debut: { title: 'Edge of Spider-Verse nº 5', year: 2014 },
    print: {
      kind: 'anime',
      label: 'Traço de anime, sombra em dois tons',
      hint: 'Mexa o ponteiro: a sombra muda de lado.',
    },
    colors: { paper: '#f6f8fa', ink: '#14202e', accent: '#0a5f9e', onAccent: '#ffffff' },
  },
  {
    id: 'spider-ham-8311',
    name: 'Porco-Aranha',
    person: 'Peter Porker',
    earth: '8311',
    birthday: null,
    homeland: 'Queens, Nova York',
    height: 1.57,
    weight: 43.9,
    speech: 'Eu era uma aranha até levar a mordida de uma porca radioativa. A marreta? Fica no bolso.',
    debut: { title: 'Marvel Tails nº 1', year: 1983, note: 'Capa de uma reedição' },
    print: {
      kind: 'chapada',
      label: 'Tinta chapada, como desenho de sábado',
      hint: 'Mexa o ponteiro: a cor sai do contorno.',
    },
    colors: { paper: '#fdf0c4', ink: '#2a1405', accent: '#a83e06', onAccent: '#ffffff' },
  },
  {
    id: 'spider-man-90214',
    name: 'Homem-Aranha Noir',
    person: 'Peter Parker',
    earth: '90214',
    birthday: '1933-02-09',
    homeland: 'Queens, Nova York',
    height: 1.78,
    weight: 79,
    speech: 'Sou detetive numa Nova York dos anos 30. Aqui não existe cor. Vento, sim, até dentro de casa.',
    debut: { title: 'Spider-Man Noir nº 1', year: 2009 },
    print: {
      kind: 'nanquim',
      label: 'Nanquim, com chuva',
      hint: 'Mexa o ponteiro: a luz do poste acompanha.',
    },
    colors: { paper: '#dfddd7', ink: '#141414', accent: '#1f1f1f', onAccent: '#ffffff' },
  },
  {
    id: 'spider-man-928',
    name: 'Homem-Aranha 2099',
    person: 'Miguel O’Hara',
    earth: '928',
    birthday: null,
    homeland: 'Nueva York',
    height: 1.78,
    weight: 77.1,
    speech: 'Sou geneticista, de 2099. Montei a Sociedade-Aranha para vigiar todas as dimensões. Não, isto não é um sorriso.',
    debut: { title: 'Spider-Man 2099 nº 1', year: 1992 },
    print: {
      kind: 'planta',
      label: 'Planta técnica luminosa',
      hint: 'Mexa o ponteiro: a leitura varre o desenho.',
    },
    colors: { paper: '#0f2f6b', ink: '#e8f1ff', accent: '#ffd9cf', onAccent: '#3a0d05' },
  },
];

const SWIPE_DISTANCE = 60;

export function findHero(id: string | undefined): Hero | undefined {
  return heroes.find((hero) => hero.id === id);
}

export function neighbours(id: HeroId): { previous: Hero; next: Hero } {
  const index = heroes.findIndex((hero) => hero.id === id);
  return {
    previous: heroes[(index + heroes.length - 1) % heroes.length],
    next: heroes[(index + 1) % heroes.length],
  };
}

export function swipeStep(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

const longDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' });
const meters = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const kilos = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

export function profile({ birthday, homeland, height, weight }: Hero) {
  return [
    { label: 'Nascimento', value: birthday ? longDate.format(new Date(`${birthday}T00:00:00Z`)) : 'Desconhecido' },
    { label: 'Origem', value: homeland },
    { label: 'Altura', value: `${meters.format(height)} m` },
    { label: 'Peso', value: `${kilos.format(weight)} kg` },
  ];
}

export function pickPair(first: string | undefined, second: string | undefined): [Hero, Hero] {
  const left = findHero(first) ?? heroes[0];
  const right = findHero(second);
  return [left, right && right !== left ? right : neighbours(left.id).next];
}

function gap(a: number, b: number, unit: string, scale: number) {
  const size = Math.round((a - b) * scale * 100) / 100;
  return size === 0 ? null : `${kilos.format(Math.abs(size))} ${unit} a ${size > 0 ? 'mais' : 'menos'}`;
}

export function verdict(a: Hero, b: Hero): string {
  const gaps = [gap(a.height, b.height, 'cm', 100), gap(a.weight, b.weight, 'kg', 1)].filter((text) => text !== null);
  if (gaps.length === 0) return `${a.person} e ${b.person} têm a mesma altura e o mesmo peso.`;
  return `${a.person} tem ${gaps.join(' e ')} que ${b.person}.`;
}
