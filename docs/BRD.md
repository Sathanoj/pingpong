# BRD — Documento de Requisitos de Negócio

## Visão Geral
Jogo **Pong clássico** para fins de **aprendizado de desenvolvimento de jogos web**. Um jogador humano enfrenta uma IA com **3 níveis de dificuldade selecionáveis**. Estilo visual **neon/arcade** com glow e partículas. Roda no navegador via **Vite + TypeScript + HTML5 Canvas**, deploy estático (GitHub Pages, Netlify, Vercel).

## Escopo MVP
- Loop de jogo completo: 2 raquetes, bola, colisão, pontuação, vitória
- Menu inicial com seleção de **dificuldade da IA** (Fácil / Médio / Impossível) e **velocidade da bola**
- Controles: teclado **W/S** (jogador 1) ou **Setas ↑/↓** (jogador 1 — opção única)
- IA determinística por nível: Fácil erra muito, Médio erra pouco, Impossível não erra
- Regra de vitória: **primeiro a 7 pontos**, velocidade da bola **fixa** durante a partida (configurável antes de iniciar)
- Tela de *Game Over* com placar final e opção de reiniciar
- Estilo **neon/arcade**: cores vibrantes, glow, partículas simples em colisões
- Build: `npm run build` → pasta `dist/` pronta para deploy estático

## Escopo do Ciclo 2 (atual)
- **Correção de pontuação:** cada gol vale exatamente **1 ponto** e a bola volta ao centro; hoje um único gol marca 7 e encerra a partida.
- **Multi-bola no Impossível:** a partir de 6 rebatidas na mesma sequência entra uma bola extra, até **5 bolas** em jogo.
- **Controle de som:** opção no menu para ligar/desligar o áudio, lembrada entre sessões.

## Fora de Escopo (Não-Objetivos)
- Multiplayer online / rede (qualquer conexão entre dispositivos)
- IA avançada / machine learning (oponentes que aprendem)
- Persistência de high scores / saves entre sessões
- Editor de níveis / customização de arena / power-ups
- Suporte a gamepad/joystick
- Modo 2 jogadores humanos local
- PWA / service worker / offline

## Requisitos Funcionais

| ID | Requisito | Critério Observável (como você verá) | Prioridade |
|----|-----------|--------------------------------------|------------|
| RF01 | Menu inicial com opções | Ao abrir o jogo, você verá uma tela com: título "PONG", botão "Iniciar", seletor de dificuldade (Fácil/Médio/Impossível), seletor de velocidade da bola (ex.: Lenta/Normal/Rápida) | Alta |
| RF02 | Loop de jogo jogável | Após clicar "Iniciar", você verá: arena neon, 2 raquetes, bola, placar (0-0), bola em movimento, raquete do jogador respondendo a W/S ou Setas | Alta |
| RF03 | IA com 3 níveis | Selecionando "Fácil", a IA erra ~60% das bolas; "Médio" erra ~20%; "Impossível" nunca erra (rastreia a bola perfeitamente) | Alta |
| RF04 | Velocidade da bola configurável | No menu, ao escolher "Lenta/Normal/Rápida", a velocidade inicial da bola muda proporcionalmente (ex.: 4/6/8 px/frame) | Alta |
| RF05 | Colisão e pontuação | Bola rebate nas raquetes e paredes superior/inferior; ao passar da raquete, ponto do oponente; placar atualiza em tempo real | Alta |
| RF06 | Vitória a 7 pontos | Quando um lado atinge 7 pontos, o jogo para e mostra tela de Game Over | Alta |
| RF07 | Tela de Game Over | Exibe "VITÓRIA" ou "DERROTA", placar final (ex.: 7-3), botão "Jogar Novamente" (volta ao menu) e "Sair" (recarrega menu) | Alta |
| RF08 | Estilo neon/arcade | Fundo escuro, raquetes/bola com cores neon (ciano/magenta/amarelo), glow via `shadowBlur`, partículas curtas ao rebater | Alta |
| RF09 | Build para deploy estático | `npm run build` gera pasta `dist/` com `index.html`, `assets/*.js`, `assets/*.css` — pronta para GitHub Pages/Netlify/Vercel | Alta |
| RF10 | Pontuação de 1 ponto por gol | Ao passar uma bola pela raquete, o placar sobe **exatamente 1** (ex.: 3 - 0 → 3 - 1); a bola volta ao centro servindo para quem sofreu o gol e a partida continua até 7 pontos | Alta |
| RF11 | Multi-bola no Impossível | Jogando no Impossível, a cada **6 rebatidas** na mesma sequência surge uma bola extra no centro (direção aleatória), até **5 bolas**; o HUD mostra `Bolas: N/5` quando N > 1 | Alta |
| RF12 | Ligar/desligar o som | No menu, a opção `SOM: LIGADO/DESLIGADO` alterna com ←/→; desligado, nenhum beep toca (raquete, parede ou ponto); a escolha é mantida ao recarregar a página | Alta |

## Regras de Negócio

| ID | Regra |
|----|-------|
| RN01 | A IA **nunca** usa machine learning — apenas lógica determinística por nível |
| RN02 | Velocidade da bola **não aumenta** durante a partida (fixa conforme configuração pré-jogo) |
| RN03 | Controles: **W/S** OU **Setas ↑/↓** (não ambos simultaneamente; escolha única no código) |
| RN04 | Jogo **single-player only** — não há modo 2P local nem online |
| RN05 | Sem persistência de progresso — ao fechar a aba, placar e partida são perdidos. **Exceção:** a preferência de som (ligado/desligado) é gravada localmente (ver RN10) |
| RN06 | Partículas e glow são **puramente visuais** — não afetam gameplay |
| RN07 | Cada bola que passa por uma raquete vale **exatamente 1 ponto**; com mais de uma bola em jogo, a bola perdida sai e as demais continuam; quando a última bola sai, o saque é refeito no centro |
| RN08 | Multi-bola só na dificuldade **Impossível**, até **5 bolas**; entra uma a cada **6 rebatidas** (soma das duas raquetes) desde o último saque; o contador **zera** sempre que qualquer bola sai |
| RN09 | A IA **não prevê** trajetórias nem escolhe abandonar bola: a cada frame ela mira a bola mais próxima do seu gol e tenta cobrir todas, ainda que fisicamente não consiga |
| RN10 | A preferência de som fica em `localStorage` (`pong:muted`) e é a única informação persistida; por padrão o som começa **ligado** |

## Fluxos Principais
1. **Início → Menu** → Usuário escolhe dificuldade + velocidade + som → Clica "Iniciar"
2. **Jogo** → Loop: input → update (IA + física) → render (neon + partículas) → checa vitória
3. **Impossível** → a cada 6 rebatidas entra uma bola extra (até 5); cada bola perdida desconta o placar do seu lado e, na última, o saque é refeito
4. **Fim** → Tela Game Over → "Jogar Novamente" volta ao Menu / "Sair" recarrega Menu