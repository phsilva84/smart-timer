# Smart Timer

App web aberto no navegador do celular (Android/iPhone) e espelhado em uma TV/monitor, com timer de treinos e placar de karatê (kumite).

- Leia [docs/CONTEXTO.md](docs/CONTEXTO.md) antes de planejar ou implementar: visão do produto, arquitetura, regras do placar, modelo de estado e escopo do MVP.
- Stack: TypeScript e Vite, sem framework de interface. Não adicione um sem confirmar com o usuário.
- Comandos: `npm run dev`, `npm test` (lógica), `npm run e2e` (build e app no navegador), `npm run typecheck`.

## Organização

- `src/core/`: lógica pura do treino, sem DOM, áudio nem relógio próprio (o instante atual chega por parâmetro). Toda regra nova entra aqui, com teste ao lado.
- `src/audio/`: sons sintetizados e agendados no relógio do áudio.
- `src/platform/`: recursos do navegador (tela acesa, armazenamento).
- `src/ui/`: telas. `setup` configura e `stage` é a tela que aparece na TV.
- `e2e/`: testes do app pronto, com relógio simulado.

## Regras

- Tudo precisa funcionar sem internet: nada de fontes, scripts ou sons de outros servidores.
- O tempo vem sempre da diferença entre instantes, nunca da contagem de atualizações.
- Textos digitados pelo usuário entram na tela só como texto, nunca como HTML.
- O repositório é público: não inclua dados pessoais.

## Skills

- `frontend-design`: use ao criar ou mudar telas. Cópia de [anthropics/skills](https://github.com/anthropics/skills/tree/719bc4d770751e89b8937629f83a2f87bcdef070/skills/frontend-design).
- `verificar-app`: use antes de dar uma mudança por concluída.
