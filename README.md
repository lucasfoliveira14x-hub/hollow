# PAVIO: O Panteão das Horas

Demo de um metroidvania original focado em bosses, em pixel art, feito com
JavaScript puro e Canvas. Arte, animação, música e efeitos são gerados por código.

## Como jogar
Abra o `index.html` no navegador. Não precisa instalar nada.

| Ação | Tecla |
|---|---|
| Mover | Setas ou WASD |
| Pular (também na parede) | Z ou Espaço |
| Golpear | X |
| Dash (depois de encontrar a relíquia) | C ou Shift |
| Centelha / Bigorna / Gêiser | V / Baixo+V / Cima+V |
| Recuperar vida | Segurar F |
| Descansar / entrar no Panteão | E |
| Pausa / som | Esc / M |

## Arquivos
- `js/core.js`: desenho em pixels, fonte, controles, partículas e luz
- `js/audio.js`: música e efeitos sintetizados
- `js/world.js`: cenário, mapa, colisão e inimigos
- `js/player.js`: Pavio, golpes e magias
- `js/boss.js`: Dona Garoa e seus ataques
- `js/main.js`: telas, câmera e interface
- `PROMPT.md`: documento de design
