---
name: verificar-app
description: Verifica o Smart Timer rodando de verdade. Use antes de dar por concluída qualquer mudança em telas, sons, tempo ou uso sem internet, e ao preparar um teste no celular ou na TV.
---

# Verificar o Smart Timer

## Verificação automática

1. `npm test` confere a lógica do treino.
2. `npm run e2e` gera o app e o testa no Chromium. Na primeira vez em um computador novo, rode `npx playwright install chromium`.
3. Se só alguns testes falharem, rode só eles até corrigir: `npx playwright test -g "parte do nome"`. Rode `npm run build` antes, porque os testes usam o app gerado.

## Tempo e sons nos testes

- Use `page.clock` para avançar o relógio. Nunca espere o tempo real de um treino.
- Os botões somem 3 segundos depois do último toque. Para usá-los depois disso, toque antes no fundo da tela.
- Os sons são conferidos pela frequência de cada `OscillatorNode`: 990 Hz é a contagem 3-2-1, 1760 Hz é o aviso final e 392 Hz é a base do gongo.

## Conferir a aparência

Tire fotos da tela em 375×667 (celular em pé), 812×375 (celular deitado, como vai para a TV) e 1280×720. Em cada uma, confira a preparação, a atividade, o descanso e a pausa. O relógio deve ser o maior elemento e nunca ficar atrás dos botões.

## O que só o aparelho mostra

O Chromium não prova o comportamento do iPhone. Peça um teste no celular quando a mudança mexer em:

- som com o iPhone no modo silencioso, ou depois de uma ligação ou troca de app;
- tela acesa durante um treino inteiro;
- atraso do som e leitura a 10–15 metros com espelhamento na TV;
- abertura sem internet pelo ícone na tela de início.
