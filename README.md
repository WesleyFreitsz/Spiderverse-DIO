# Spiderverse-DIO

Carrossel de personagens do Aranhaverso desenvolvido como projeto de estudos da DIO.

## Rodar localmente

Use Node.js 22 a partir da versão 22.13 ou Node.js 24 ou superior, com npm.

```sh
cd dio-spiderverse-master
npm ci
npm run dev
```

Acesse [localhost:3000](http://localhost:3000). Selecione um personagem na página inicial. No carrossel, arraste as imagens para os lados, role sobre elas ou use as setas do teclado com o carrossel em foco.

## Verificar

Rode `npm run lint` e `npm run build`. Para testar as rotas do build, inicie o servidor com `npm start` e rode `npm run test:smoke` em outro terminal.

O projeto usa Next.js 16, React 19, TypeScript, Framer Motion e Tailwind CSS 3.
