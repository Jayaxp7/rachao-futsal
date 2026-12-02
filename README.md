# Rachão Futsal ⚽

Jogo de futsal visto de cima, para celular, em 2v2 ou 4v4.

**Jogar:** https://jayaxp7.github.io/rachao-futsal/

- Treino contra bots (fácil, médio, difícil)
- Campeonato com 9 times de paródia
- Chute com força e curva, passe, sprint e segurar a bola
- Sons, narração e comemoração de gol

Controles: joystick no lado esquerdo da tela. No PC: WASD/setas, Espaço chuta, J passa, Shift sprint, K segura.

## 🦀 Pega Caranguejo (Modo TV)

Na sala do Modo TV, escolha **🦀 CARANGUEJO**. Cada um cata caranguejos no mangue e leva pro **barco** antes da maré subir (90 s). Comum vale 1, grandão 3 (puxa 3 vezes), dourado 5; o siri azul belisca. Balaio cabe 5. **EMPURRAR** derruba o balaio dos outros; quem entrar na água perde o que carrega.

## 📺 Modo TV (celular vira controle)

1. No notebook (ou TV), abra o link do jogo e toque em **MODO TV**.
2. Escaneie o QR Code com o celular — todos no mesmo Wi‑Fi.
3. O jogo aparece no notebook; o celular vira só o controle.

As salas online normais (CRIAR SALA / ENTRAR) também funcionam pelo link, cada um jogando no próprio celular.

## Android (APK) — Rachão Controle

Baixe em **Releases → rachao-futsal.apk** e instale no celular (permita "instalar apps desconhecidos").

O app é um **controle genérico** (na horizontal): no notebook abra o jogo e toque em **MODO TV**; no app digite o apelido e o código que aparece na tela. O controle lê qual jogo a TV está rodando e monta os botões sozinho (`controle.html`). Sem o app, dá pra abrir `controle.html` pelo QR Code.

O APK é gerado automaticamente pelo GitHub Actions a cada push (`android-build/`).


### Corrida de Canoa (Modo TV)
No Modo TV escolha 🛶 CANOA. Dois por canoa: o primeiro rema na esquerda e o segundo na direita, cada um no seu botão REMAR (remar alternado com o parceiro rende muito mais), desvia de troncos, pedras e redemoinhos com o joystick e usa FORÇA! pra dar um arranque. Correnteza (setas) acelera. Quem ficar pra trás é puxado pela correnteza. Sempre 4 canoas (8 remadores); vagas viram bots.

### Dominó (Modo TV)
Na tela inicial escolha DOMINÓ. Quatro jogadores em duplas (1º e 3º contra 2º e 4º). Cada celular mostra as pedras do jogador: na sua vez, toque numa pedra que encaixa (e escolha a ponta, se servir nas duas). A mão bate a pedra na mesa da TV. Quem não tem pedra passa sozinho. Bateu ou trancou, a dupla faz o ponto; ganha quem fizer 3 rodadas. Vagas viram bots. Pedras e mão em pixel art desenhadas no próprio jogo.

### Stop! (Modo TV)
Na tela inicial escolha STOP!. A TV sorteia a letra e cada um escreve no celular: Nome, Animal, Lugar, Fruta, Objeto e Profissão. Quem completar tudo aperta STOP! e os outros têm 5 segundos. Na conferência, cada um marca no celular o que não vale (precisa da maioria pra anular). Resposta única vale 10, repetida 5, vazia ou com outra letra 0. São 5 rodadas, até 8 jogadores, sem bots.

### Torre (Modo TV)
Na tela inicial escolha TORRE. Tela dividida: cada um constrói o seu prédio (até 4, vagas viram bots). O guindaste balança o andar e você aperta SOLTAR no celular na hora certa. O que sobra pra fora é cortado e cai; acertou em cheio é PERFEITO (3 seguidos alargam o prédio). Errou de vez perde uma vida (3). Ganha o prédio mais alto em 2 minutos.

### Taco (Modo TV)
Na tela inicial escolha TACO (bets de rua). Duplas (1º e 3º contra 2º e 4º, vagas viram bots). Quem arremessa segura AÇÃO pra dar força e solta, mirando com o joystick: derrubou a casinha, troca. Quem rebate aperta AÇÃO na hora certa (o joystick mira a tacada) e depois CORRER: a dupla cruza os tacos e cada cruzada vale 1. No campo, pegue a bola e derrube a casinha de quem estiver fora da base: QUEIMOU, troca. Ganha quem fizer 10 (ou quem tiver mais em 5 minutos).

### Queimada (Modo TV)
Na tela inicial escolha QUEIMADA. Dois times (1º, 3º, 5º… contra 2º, 4º, 6º…), até 8, vagas viram bots. Com a bola: segura AÇÃO e solta pra arremessar (o joystick mira; sem mirar, vai no adversário mais perto). Sem bola: AÇÃO tenta pegar no ar e PULAR desvia. Queimado vai pro cemitério atrás do time rival e volta se queimar alguém de lá. Time sem ninguém na quadra perde a rodada; melhor de 3.

### Bolinha de gude (Modo TV)
Na tela inicial escolha GUDE. Até 4, um de cada vez (com 1 jogador entra 1 bot). Na sua vez, mire com o joystick, segure JOGAR pra dar força e solte. Bolinha que sair do triângulo é sua e você joga de novo (até 3 seguidas). Acertou a búlica de outro: MATOU, toma 1 bolinha dele. Acabou o triângulo, ganha quem tiver mais.

### Pião (Modo TV)
Na tela inicial escolha PIÃO. Até 4, vagas viram bots. Mire com o joystick, segure GIRAR pra enrolar a cordinha e solte pra lançar na roda. Rodando, o joystick inclina o pião e TRANCO dá uma investida (gasta um pouco de giro). Batida tira giro de quem apanha; parou de girar ou saiu da roda, perdeu. Último rodando ganha a rodada; quem fizer 3 é o rei do pião.

### Pique-bandeira (Modo TV)
Na tela inicial escolha PIQUE-BANDEIRA. Dois times (1º, 3º… contra 2º, 4º…), até 8, vagas viram bots. Joystick move e CORRER dá um arranco (recarrega em ~2,5s). Encoste na bandeira do outro lado e leve pro seu campo pra pontuar. No campo inimigo, se um adversário te encostar você fica COLADO no lugar até um companheiro livre vir te encostar (aí você tem 1,5s de imunidade). Quem leva a bandeira e é pego solta ela. Primeiro a 3 bandeiras, ou mais pontos em 4 minutos.
Na sala escolha 2v2 ou 4v4 e a dificuldade (fácil/médio/difícil). Os bots desviam dos defensores, fazem arranco pra fugir ou pegar a bandeira, os zagueiros se dividem pra perseguir e cortar, e no difícil eles resgatam colados e perseguem quem rouba a bandeira com mais precisão.


### Créditos de arte
Sprites pixel art do Pega Caranguejo: [Kenney](https://kenney.nl) — Tiny Town e Tiny Dungeon (CC0).

### Goleiro
No 2x2 cada time tem um goleiro automático (camisa 1, cores invertidas). Ele fica preso na pequena área, acompanha a bola na linha do gol e sai pra cortar quando ela chega perto; com a bola, passa pra um companheiro ou chuta longe. No 4x4 o camisa 1 também não sai da pequena área.

## Fio (cooperativo, 2 a 8)
Estilo Unravel Two: bichinhos de lã presos num fio em corrente. As fases são geradas conforme o número de jogadores (2 a 8), então os muros, placas e pontes pedem mais gente quando tem mais gente.
- Joystick anda, **PULAR** pula, **PUXAR** dá um puxão no vizinho de fio (joga ele na sua direção, dá pra lançar alguém pra cima do muro).
- Pise na cabeça dos outros pra fazer escada humana.
- Placas pesadas (`2/3`) só ativam com o número certo de jogadores em cima; portas e pontes dependem delas.
- Serras e fossos com espinhos: quem morre volta perto de um amigo vivo; se todos morrem, volta ao checkpoint.
- Todos segurando PUXAR por 2s reinicia a fase no último checkpoint.
- 5 fases. Com 1 humano, os outros viram bots seguidores.

## Pixel art (PX)
`jogos/pixel.js` é a biblioteca de pixel art própria, desenhada em código (sem imagens): bichinho de lã (4 frames, qualquer cor), jogador de futsal e bola, serra, espinhos, tiles (grama, terra, pedra, tábua, porta, areia), decorações (nuvem, árvore, arbusto, pedra, flor, cogumelo), ícones (caveira, relógio, estrela, coração, bandeira) e helpers (`PX.panel`, `PX.circle`, `PX.line`, `PX.box`, `PX.ell`, `PX.sky`, `PX.hills`). Cada pixel de arte = 3 unidades do mundo.
- Futsal: quadra pré-renderizada em pixels, jogadores/bola em sprite.
- Fio: refeito inteiro (céu em faixas, colinas em degraus, tiles, portal, bandeirinhas, HUD).
- Demais jogos: linhas, círculos, sombras e bolinhas convertidos para pixel.
- Fonte: Pixelify Sans (sem ligaduras) no site e no controle; botões e cards com cantos em degrau.
