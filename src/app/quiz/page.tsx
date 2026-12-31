import type { Metadata } from 'next';
import { heroes } from '../../heroes/heroes';
import { QuizSheet } from './quiz-sheet';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'De que dimensão você é?',
  description: 'Cinco perguntas curtas e um gibi sai da pilha com a sua dimensão.',
};

const turns = [-9, 6, -4, 10, -7, 3, -2];

export default function QuizPage() {
  return (
    <main id="conteudo" className={styles.stage}>
      <h1>De que dimensão você é?</h1>
      <QuizSheet />
      <div className={styles.pile} aria-hidden="true">
        {heroes.map(({ id }, index) => (
          <span key={id} className="cover" data-cover={id} data-turn={turns[index]} style={{ rotate: `${turns[index]}deg`, backgroundImage: `url(/capas/${id}.webp)` }} />
        ))}
      </div>
    </main>
  );
}
