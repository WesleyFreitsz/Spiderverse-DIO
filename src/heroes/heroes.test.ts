import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { findHero, heroes, neighbours, pickPair, profile, swipeStep, verdict, type Hero } from './heroes.ts';

const hero = (id: string) => findHero(id) as Hero;
const birth = (id: string) => profile(hero(id))[0].value;

test('birthday keeps the written day in any time zone', () => {
  for (const zone of ['America/Sao_Paulo', 'Pacific/Kiritimati', 'UTC']) {
    process.env.TZ = zone;
    assert.equal(birth('spider-man-616'), '27 de agosto de 1980');
  }
});

test('missing birthday never becomes 1970', () => {
  assert.equal(birth('spider-ham-8311'), 'Desconhecido');
  assert.equal(birth('spider-man-928'), 'Desconhecido');
});

test('unknown id finds nobody', () => {
  assert.equal(findHero('qualquer-coisa'), undefined);
});

test('editions wrap around in both directions', () => {
  assert.equal(neighbours('spider-man-616').previous.id, 'spider-man-928');
  assert.equal(neighbours('spider-man-928').next.id, 'spider-man-616');
});

test('a tap or a vertical scroll does not change the edition', () => {
  assert.equal(swipeStep(0, 0), 0);
  assert.equal(swipeStep(40, 0), 0);
  assert.equal(swipeStep(80, 200), 0);
  assert.equal(swipeStep(-90, 12), 1);
  assert.equal(swipeStep(90, 12), -1);
});

test('comparison survives missing, invalid and repeated ids', () => {
  const ids = (a?: string, b?: string) => pickPair(a, b).map(({ id }) => id);
  assert.deepEqual(ids(), ['spider-man-616', 'spider-woman-65']);
  assert.deepEqual(ids('x', 'sp-dr-14512'), ['spider-man-616', 'sp-dr-14512']);
  assert.deepEqual(ids('sp-dr-14512', 'sp-dr-14512'), ['sp-dr-14512', 'spider-ham-8311']);
});

test('verdict states the gap without float noise', () => {
  assert.equal(
    verdict(hero('spider-man-616'), hero('spider-woman-65')),
    'Peter B. Parker tem 13 cm a mais e 19,05 kg a mais que Gwen Stacy.',
  );
});

test('every edition has its files and the same print in the layout', () => {
  const layout = JSON.parse(readFileSync('src/desk/layout.json', 'utf8'));
  for (const { id, print } of heroes) {
    assert.equal(layout.heroes[id].kind, print.kind);
    for (const file of [`arte/${id}.webp`, `capas/${id}.webp`, `paginas/${id}.webp`, `estreias/${id}.webp`, `previa/${id}.jpg`, `vozes/${id}.mp3`]) {
      assert.ok(existsSync(`public/${file}`), file);
    }
  }
});
