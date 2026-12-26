import type { Metadata } from 'next';
import { Cover } from '../../heroes/cover';
import { pickPair, profile, verdict } from '../../heroes/heroes';
import { PairForm } from './pair-form';
import styles from './page.module.css';

export async function generateMetadata({ searchParams }: PageProps<'/comparar'>): Promise<Metadata> {
  const [left, right] = await readPair(searchParams);
  return { title: `${left.person} e ${right.person}, lado a lado`, description: verdict(left, right) };
}

async function readPair(searchParams: PageProps<'/comparar'>['searchParams']) {
  const { a, b } = await searchParams;
  return pickPair([a].flat()[0], [b].flat()[0]);
}

export default async function ComparePage({ searchParams }: PageProps<'/comparar'>) {
  const [left, right] = await readPair(searchParams);
  const [leftRows, rightRows] = [left, right].map((hero) => [
    ...profile(hero),
    { label: 'Estreia', value: `${hero.debut.title}, ${hero.debut.year}` },
    { label: 'Impressão', value: hero.print.label },
  ]);

  return (
    <main id="conteudo" className={styles.stage}>
      <h1>Comparar dois</h1>
      <div className={styles.first}><Cover key={left.id} hero={left} turn={-3} /></div>
      <div className={styles.second}><Cover key={right.id} hero={right} turn={3} /></div>
      <section className={`sheet ${styles.sheet}`} aria-label="Comparação">
        <PairForm left={left.id} right={right.id} />
        <table role="table">
          <thead className="hidden">
            <tr>
              <th scope="col">{left.person}</th>
              <th scope="col">Dado</th>
              <th scope="col">{right.person}</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {leftRows.map(({ label, value }, index) => (
              <tr key={label} role="row">
                <td role="cell">{value}</td>
                <th scope="row" role="rowheader">{label}</th>
                <td role="cell">{rightRows[index].value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={styles.verdict}>{verdict(left, right)}</p>
      </section>
    </main>
  );
}
