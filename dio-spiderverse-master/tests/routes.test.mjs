import assert from "node:assert/strict";
import test from "node:test";
import heroes from "../src/lib/json/heroes.json" with { type: "json" };

const baseUrl = process.env.SPIDERVERSE_URL ?? "http://localhost:3000";

test("a home lista os personagens e cada rota renderiza os dados no servidor", async () => {
  const home = await fetch(baseUrl);
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  const birthdayFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });

  for (const { id, name, universe, details } of heroes) {
    assert.ok(homeHtml.includes(`href="/hero/${id}"`), id);
    const response = await fetch(`${baseUrl}/hero/${id}`);
    assert.equal(response.status, 200, id);
    const html = await response.text();
    assert.ok(html.replaceAll("<!-- -->", "").includes(`>${name} (Universo-${universe})</h1>`), id);
    const birthday = details.birthday
      ? birthdayFormat.format(new Date(details.birthday))
      : "Não informada";
    assert.ok(html.includes(`>${birthday}</td>`), id);
  }
});

test("o carrossel tem acesso pelo teclado sem botões", async () => {
  const response = await fetch(`${baseUrl}/hero/${heroes[0].id}`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /role="region" aria-label="Carrossel de personagens" aria-describedby="carousel-instructions" tabindex="0"/);
  assert.doesNotMatch(html, /<button\b/);
});

test("um personagem inexistente retorna HTTP 404", async () => {
  const response = await fetch(`${baseUrl}/hero/nao-existe`);
  assert.equal(response.status, 404);
  await response.body?.cancel();
});
