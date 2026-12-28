# Smart Timer

Timer de treinos para abrir no navegador do celular e espelhar na TV. Funciona sem internet depois da primeira visita.

- **Rounds:** número de rounds, atividade, descanso e preparação, com protocolos prontos (Luta, Kumite, Tabata, EMOM e AMRAP).
- **Exercícios:** lista com nome, tempo, descanso e séries, repetida em voltas. A tela mostra o exercício atual e o próximo.
- **Sons:** contagem 3-2-1, início, aviso final e fim, com gongo, buzina ou bipe, e ajuste para o atraso do som na TV.

Próximos passos: música com redução de volume nos avisos e placar de karatê. O escopo completo está em [docs/CONTEXTO.md](docs/CONTEXTO.md).

## Desenvolvimento

Requer Node.js 22.12 ou mais novo.

```sh
npm install
npm run dev      # abre o app em modo de desenvolvimento
npm test         # testes da lógica
npm run e2e      # gera o app e testa no navegador
npm run build    # gera o app em dist/
```

O modo sem internet, a tela sempre acesa e a instalação só funcionam em `https://` ou em `localhost`.
