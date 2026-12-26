# Aranhaverso

Sete personagens do Aranhaverso em sete gibis espalhados numa mesa de desenhista. Cada dimensão imprime do seu jeito: o Peter B. Parker sai em retícula de quatro cores fora de registro, a Gwen em aquarela, o Noir em nanquim com chuva, o Miguel em planta técnica. Dá para abrir cada gibi, comparar dois personagens lado a lado e responder um quiz de cinco perguntas.

**Projeto de fã, sem fins comerciais.** Os personagens, as artes e as capas são da Marvel e da Sony, e este repositório não tem vínculo com nenhuma das duas. As imagens e os áudios vieram do material do curso. Começou como exercício de um curso da DIO e foi refeito do zero. O exercício original está no histórico do git.

## A página manda na cena

O 3D não tem layout próprio. A página é HTML comum, com links, tabela e imagens. O arquivo `src/desk/desk-view.tsx` mede onde cada gibi está na tela e a cena em Three.js desenha um gibi de verdade exatamente ali, com papel que dobra, grampo e sombra.

Isso funciona porque a câmera usa uma projeção deslocada: tudo que está na altura da mesa coincide com os pixels da página, e só o que está acima dela se move com o ponteiro. É por isso que a figura sai do quadro e o texto ao lado fica parado.

O resultado prático:

- Celular e desktop usam o mesmo código de cena. Quem decide a posição é o CSS.
- Teclado, leitor de tela e busca enxergam uma página normal.
- Sem WebGL, sobra um gibi plano. As imagens dele saem dos mesmos shaders do 3D.

## Uma arte, sete impressões

Cada personagem tem uma única imagem em `public/arte`. As sete impressões são shaders em `src/desk/print.ts`. O script `scripts/print.py` lê esse mesmo arquivo e gera as capas, as páginas planas e as prévias de link. Depois de mexer num shader, rode o script para as imagens acompanharem.

## Rodar

Precisa de Node 22.18 ou mais novo.

```bash
npm install
npm run dev
```

Abra http://localhost:3105.

| Comando | O que faz |
|---|---|
| `npm test` | Testa datas, comparação, gesto, quiz e se todo personagem tem seus arquivos |
| `npm run lint` | Confere o estilo do código |
| `npm run typecheck` | Confere os tipos |
| `npm run build` e `npm start` | Gera e serve a versão de produção na porta 3105 |
| `uv run scripts/print.py` | Refaz capas, páginas e prévias (precisa de [uv](https://docs.astral.sh/uv/) e de placa com OpenGL 3.3) |

## Variáveis de ambiente

`SITE_URL` é o endereço público do site, usado nas prévias de link. Na Vercel, se ela não existir, vale o domínio de produção do projeto.

## Limites conhecidos

- O Miguel O’Hara aparece com nascimento desconhecido. O dado antigo dizia 1970, o que não combina com alguém de 2099, e não achei fonte para a data certa.
- A capa mostrada na estreia do Porco-Aranha é a de uma reedição.
- Trocar de gibi rasgando a página só acontece no modo 3D.

## Créditos

- Fontes [Londrina Solid](https://github.com/marcelommp/Londrina-Typeface) e [Shantell Sans](https://github.com/arrowtype/shantell-sans), licença SIL Open Font 1.1, com os textos em `src/fonts`.
- [Three.js](https://threejs.org), licença MIT.
