# PROMPT: "PAVIO: O Panteão das Horas" (demo)

Você é um desenvolvedor sênior de jogos de ação 2D e animador de pixel art.
Construa uma demo jogável e original de metroidvania focado em bosses, que abra
com dois cliques no `index.html`, sem instalar nada.

## Mundo
**Pluviária** é uma cidade de relojoeiros onde a chuva nunca para e os canais
subiram até as portas. Doze guardiões, as **Horas**, prenderam o tempo no alto
do Panteão.
- **Clima:** melancólico e silencioso.
- **Cores:** ameixa e verde-petróleo nas sombras, cobre e âmbar nas luzes.
- **Ambiente:** torres e relógios ao fundo em várias camadas, chuva, respingos,
  poças com reflexo e luz dinâmica.

## Herói: Pavio
Um acendedor de lampiões com **cabeça de lanterna de cobre** e uma chama viva
dentro do vidro. Usa casaco curto e um cachecol vermelho que balança com o
movimento. A chama enfraquece quando ele perde vida.
- **Arma:** o Ponteiro, uma agulha arrancada de um relógio. Ataca para os lados,
  para cima e para baixo (o golpe para baixo quica no alvo).
- **Movimento:** pulo variável, pulo na parede e **Passo de Vapor**, um dash
  invulnerável encontrado no mapa.
- **Óleo:** enche ao acertar golpes e é gasto em:
  - **Centelha:** cometa de fogo para a frente.
  - **Bigorna:** queda em chamas com onda de impacto.
  - **Gêiser:** coluna de vapor para cima.
  - **Reacender:** segurar para recuperar vida.

## Mapa da demo
1. **Rua das Calhas:** sino de treino, inimigos simples, uma torre com o dash e
   um canal que só se atravessa com ele.
2. **Panteão:** banco de descanso e portão com três medalhões, um aceso e dois
   selados para bosses futuros.
3. **Arena:** campanário alagado com um relógio gigante ao fundo.

## Boss: Dona Garoa, a Sineira
Uma garça enorme com chapéu de cobre e um cajado com um sino na ponta.

**Animações:** entrada, parada, andar, salto para trás, bicada, bicada dupla,
badalada, salto com mergulho, vendaval, carrilhão, rasante, reação a cada golpe,
atordoada, troca de fase e derrota. Pernas, pescoço, asas, penas e sino se movem
separadamente, para dar fluidez.

- **Fase 1:** bicada, badalada (ondas no chão), mergulho e vendaval de penas.
- **Fase 2:** mais rápida, com bicada dupla e sinos caindo do teto.
- **Fase 3:** rasante pela arena e badalada dupla.
- Todo ataque tem aviso claro, golpe e um momento para contra-atacar.
- O relógio ao fundo mostra o progresso da luta.
- Ao perder, você vê até onde chegou e tenta de novo na hora. Ao vencer, vê
  tempo, dano sofrido e nota.

## Técnica
- JavaScript puro e Canvas em 384x216, com pixels nítidos em tela cheia.
- 60 quadros por segundo, pausa de impacto, tremor de câmera e partículas.
- Música e efeitos sonoros originais, gerados por código.
- Teclado e controle.

## Pronto quando
- Dá para ir do título até a vitória sem erros.
- O canal é impossível sem o dash e confortável com ele.
- Todos os ataques do boss foram testados e podem ser evitados.
- Morrer, tentar de novo, descansar e vencer funcionam.
