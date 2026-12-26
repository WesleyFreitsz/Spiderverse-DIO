'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { questions, resolveQuiz } from '../../quiz/quiz';
import styles from './page.module.css';

export function QuizSheet() {
  const router = useRouter();
  const [answers, setAnswers] = useState<number[]>([]);
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const step = Math.min(answers.length, questions.length - 1);
  const { text, options } = questions[step];

  useEffect(() => {
    if (answers.length > 0) heading.current?.focus();
  }, [answers.length]);

  const answer = (option: number) => {
    const next = [...answers.slice(0, step), option];
    setAnswers(next);
    if (next.length === questions.length) startTransition(() => router.push(`/quiz/${resolveQuiz(next)}`));
  };

  return (
    <section className={`sheet ${styles.sheet}`} aria-busy={pending}>
      <p className={styles.step}>Pergunta {step + 1} de {questions.length}</p>
      <h2 ref={heading} tabIndex={-1}>{text}</h2>
      <ul>
        {options.map((option, index) => (
          <li key={option.text}>
            <button type="button" className={styles.option} disabled={pending} onClick={() => answer(index)}>{option.text}</button>
          </li>
        ))}
      </ul>
      <p className={styles.back}>
        {pending ? (
          <span role="status">Tirando o seu gibi da pilha...</span>
        ) : (
          <button type="button" className="sticker small" disabled={step === 0} onClick={() => setAnswers(answers.slice(0, step - 1))}>Voltar uma pergunta</button>
        )}
      </p>
    </section>
  );
}
