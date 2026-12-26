import { heroes, type HeroId } from '../heroes/heroes.ts';

interface Option {
  text: string;
  points: Partial<Record<HeroId, number>>;
}

export interface Question {
  text: string;
  options: readonly Option[];
}

export const questions: readonly Question[] = [
  {
    text: 'São onze da noite. Onde você está?',
    options: [
      { text: 'No telhado, de fone, com a música alta.', points: { 'spider-man-1610': 2, 'spider-woman-65': 1 } },
      { text: 'Num beco, na chuva, de chapéu.', points: { 'spider-man-90214': 2 } },
      { text: 'No sofá, de moletom, com pizza fria.', points: { 'spider-man-616': 2, 'spider-ham-8311': 1 } },
      { text: 'No laboratório. Alguém precisa trabalhar.', points: { 'spider-man-928': 2, 'sp-dr-14512': 1 } },
    ],
  },
  {
    text: 'O plano deu errado. E agora?',
    options: [
      { text: 'Improviso. O plano era ruim mesmo.', points: { 'spider-man-1610': 2, 'spider-man-616': 1 } },
      { text: 'Refaço a conta até fechar.', points: { 'spider-man-928': 2, 'sp-dr-14512': 1 } },
      { text: 'Conto uma piada e tiro a marreta do bolso.', points: { 'spider-ham-8311': 2 } },
      { text: 'Resolvo sozinho e só conto depois.', points: { 'spider-man-90214': 2, 'spider-woman-65': 1 } },
    ],
  },
  {
    text: 'O que não pode faltar na mochila?',
    options: [
      { text: 'Lata de spray e caderno de desenho.', points: { 'spider-man-1610': 2 } },
      { text: 'Um par de baquetas reserva.', points: { 'spider-woman-65': 2 } },
      { text: 'Lanche. Dois, por garantia.', points: { 'spider-man-616': 2, 'spider-ham-8311': 1 } },
      { text: 'Chave de fenda e bateria carregada.', points: { 'sp-dr-14512': 2, 'spider-man-928': 1 } },
    ],
  },
  {
    text: 'Como você chega numa festa?',
    options: [
      { text: 'Pela janela, sem ninguém ver.', points: { 'spider-man-90214': 2, 'spider-man-1610': 1 } },
      { text: 'Tropeçando, e finjo que foi de propósito.', points: { 'spider-ham-8311': 2, 'spider-man-616': 1 } },
      { text: 'Cedo, para conferir a lista e as saídas.', points: { 'spider-man-928': 2 } },
      { text: 'Com quem eu confio. Sozinho, nem vou.', points: { 'sp-dr-14512': 2, 'spider-woman-65': 1 } },
    ],
  },
  {
    text: 'Que cor você veste hoje?',
    options: [
      { text: 'Preto. Cinza, se for domingo.', points: { 'spider-man-90214': 2, 'spider-man-928': 1 } },
      { text: 'Rosa com azul-turquesa.', points: { 'spider-woman-65': 2, 'sp-dr-14512': 1 } },
      { text: 'Vermelho, o clássico.', points: { 'spider-man-616': 2, 'spider-man-1610': 1 } },
      { text: 'Todas, e de uma vez.', points: { 'spider-ham-8311': 2, 'sp-dr-14512': 1 } },
    ],
  },
];

export const outcomes: Record<HeroId, string> = {
  'spider-man-616': 'Você já viu de tudo, reclama de tudo e mesmo assim aparece quando chamam.',
  'spider-woman-65': 'Você tem ritmo próprio e escolhe a dedo quem entra na banda.',
  'spider-man-1610': 'Você aprende fazendo, de preferência num lugar onde não podia estar.',
  'sp-dr-14512': 'Você resolve com calma, uma peça de cada vez, e cuida de quem está junto.',
  'spider-ham-8311': 'Você leva a piada a sério. Quem ri primeiro costuma perder a luta.',
  'spider-man-90214': 'Você fala pouco, repara em tudo e fica melhor com chuva.',
  'spider-man-928': 'Você tem um plano, um plano reserva e uma lista de quem furou os dois.',
};

export function resolveQuiz(answers: readonly number[]): HeroId {
  const totals = new Map<HeroId, number>(heroes.map(({ id }) => [id, 0]));
  answers.forEach((answer, index) => {
    for (const [id, points] of Object.entries(questions[index].options[answer].points)) {
      totals.set(id as HeroId, totals.get(id as HeroId)! + points);
    }
  });
  return [...totals].reduce((best, entry) => (entry[1] > best[1] ? entry : best))[0];
}
