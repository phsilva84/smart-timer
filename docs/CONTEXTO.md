# Contexto do Projeto: Smart Timer & Placar para Lutas e Treinos

## 1. Visão Geral do Produto

Aplicação web única, aberta no navegador do celular (Android ou iPhone) e espelhada em uma TV ou monitor instalado em ambiente de treino ou tatame. O foco é unir cronometragem inteligente de exercícios/rounds, música com ducking (redução automática de volume nos avisos sonoros) e um modo secundário de placar de karatê (kumite).

## 2. Arquitetura: App Web com Espelhamento

- **Um único app web:** toda a lógica, o áudio e a interface rodam no navegador do celular, sem app receptor na TV.
- **Etapa 1 (MVP) — espelhamento de tela:** o celular é espelhado na TV por AirPlay (iPhone) ou por Chromecast/Google TV (Android).
  - A TV mostra a mesma tela do celular, inclusive os botões.
  - Deve funcionar sem internet durante o treino.
- **Etapa 2 (possível, fora do MVP) — tela própria na TV:** uma visualização que mostra só o timer ou o placar. Depende de internet e de um serviço de sincronização.

O primeiro passo é uma página simples com timer e gongo, para validar a proposta em aparelho.

- **Testado (28/12/2026, iPhone, Chrome no iOS, sem espelhamento):** o timer de 50 segundos rodou até o fim, o bloqueio de tela oficial (wake lock) manteve a tela acesa e o ajuste de atraso do som foi de 25 ms.
- **Falta testar:** um treino mais longo, o uso sem internet e o espelhamento na TV (atraso do som e distância de leitura).

## 3. Módulo Principal: Treinos, Rounds e Exercícios

- **Modos de tempo:**
  - Cronômetro progressivo (stopwatch) e contagem regressiva simples.
  - Rounds configuráveis (preparação inicial, tempo de atividade, descanso entre rounds, quantidade de rounds e alerta de últimos segundos, ex.: 10 s ou 30 s).
  - Protocolos prontos e salvos: Tabata, EMOM, AMRAP e circuitos personalizados.
- **Contador de exercícios / blocos:**
  - Lista sequencial de exercícios com nome, tempo ativo, tempo de pausa e número de séries/repetições.
  - Transição automática entre exercício e pausa, exibindo na TV o exercício atual e o próximo exercício.
- **Sinais sonoros:**
  - Sons distintos e configuráveis para contagem regressiva (3-2-1), início de atividade/round, aviso final e fim de atividade/pausa (bipe agudo, buzina ou gongo).
- **Música:**
  - O app toca os arquivos de música do próprio usuário.
  - Audio ducking automático: reduz o volume da música (ex.: para 20%–30%) durante os avisos sonoros e restaura logo após.
  - Opção de pausar a música automaticamente durante o descanso ou trocar a faixa ao iniciar o round.
  - Fora do escopo: controlar ou baixar o volume do Spotify e de outros apps de streaming.

## 4. Módulo Secundário: Placar de Karatê (Kumite)

Modo dedicado para lutas e simulações de competição, baseado nas regras básicas da [WKF](https://www.wkfworld.com/) (World Karate Federation), com parâmetros editáveis para treinos internos ou categorias de base:

- **Identificação dos atletas:** AKA (vermelho) e AO (azul), com nome opcional e indicador de Senshu (vantagem do primeiro ponto sem resposta).
- **Pontuação (WKF):**
  - Yuko: +1 ponto (soco/tsuki ou ataque válido de mão/braço).
  - Waza-ari: +2 pontos (chute no tronco / chudan).
  - Ippon: +3 pontos (chute na cabeça / jodan ou técnica de pontuação após queda/projeção controlada).
  - Botões rápidos de desfazer (`-1`, `-2`, `-3` ou histórico da última ação) para correção imediata pelo mesário.
- **Faltas / Penalidades (categoria unificada WKF):**
  - Contador progressivo por atleta: C1, C2, C3, HC (Hansoku-Chui) e H (Hansoku — desclassificação).
- **Timer e sinais da luta:**
  - Tempo padrão configurável (ex.: 3 min sênior masculino, 2 min feminino/categorias menores ou tempo livre de treino).
  - Comandos de Hajime (iniciar), Yame (pausar relógio mantendo o placar) e Tsuzukete Hajime (retomar).
  - Aviso sonoro de Atoshi Baraku (15 segundos finais de luta) e sinal de encerramento do tempo.
- **Condições automáticas de encerramento (configuráveis):**
  - Fim do tempo regulamentar (vitória por maior pontuação; em empate, destaque visual para quem possui Senshu ou indicação de Hantei/decisão).
  - Diferença de 8 pontos encerrando a luta imediatamente.
  - Penalidade máxima (Hansoku / H).

## 5. Requisitos de Interface (Tela Única Espelhada)

No MVP, a mesma tela serve ao operador, no celular, e a quem olha para a TV.

- **Leitura na TV / Monitor:**
  - Tipografia de alto contraste legível a 10–15 metros, fundo escuro no modo treino e divisão nítida AKA (vermelho) vs. AO (azul) no modo karatê.
  - Código de cores por estado no treino: amarelo/âmbar (preparação), verde (atividade), vermelho/azul (descanso).
- **Operação no celular:**
  - Botões grandes para uso rápido durante a aula (iniciar/pausar, pular bloco, somar ponto, registrar falta e desfazer última ação), sem competir com o timer ou o placar.
  - Funcionamento 100% offline para cronômetro, placar e sinais sonoros locais.

## 6. Stack e Modelo de Estado

- **Stack:** app web para navegador de celular em TypeScript e Vite, sem framework de interface. A lógica do treino não depende da tela, então adotar um framework depois mexe só em `src/ui`.
- **Uso sem internet:** o app é instalável (PWA) e guarda tudo no aparelho depois da primeira visita.
- **Estado do app (JSON):** referência para a lógica interna. No MVP nada é transmitido; na etapa 2, o mesmo formato pode servir para sincronizar a tela da TV.

```json
{
  "mode": "workout | karate",
  "state": "idle | running | paused | finished",
  "phase": "prep | work | rest",
  "clockMs": 180000,
  "round": { "current": 1, "total": 5, "label": "Saco de pancada", "next": "Descanso" },
  "karate": {
    "aka": { "score": 3, "senshu": true, "penalties": 1 },
    "ao": { "score": 1, "senshu": false, "penalties": 0 }
  },
  "cue": "countdown | start | warning | end | finish"
}
```

## 7. Escopo Recomendado para o MVP

1. Página simples com timer e gongo, testada com espelhamento na TV.
2. Timer de rounds e contador sequencial de exercícios com pausas e sinais sonoros.
3. Música do usuário com audio ducking.
4. Modo placar de karatê (AKA/AO, Yuko/Waza-ari/Ippon, penalidades C1–H, Senshu, Atoshi Baraku e regra dos 8 pontos).
