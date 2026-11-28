# Memórias Partidas

Jogo narrativo de terror psicológico em primeira pessoa. Explore um apartamento, examine objetos e encontre fragmentos de memória para reconstituir a história de Alexandre Meira. As escolhas alteram o desfecho.

> **Aviso de conteúdo:** inclui imagens intermitentes, deformações visuais e sons súbitos.

## Como jogar no computador

1. No diretório do projeto, rode `python -m http.server 8000`.
2. Acesse [localhost:8000](http://localhost:8000/) e selecione **Iniciar jogo**. Permita a captura do mouse se o navegador solicitar.
3. Use **WASD** para mover, o **mouse** para olhar e **E** para interagir. **Tab** abre o inventário e **Esc** libera o mouse e pausa a partida. Durante um diálogo, use **E**, **Enter** ou **Espaço** para avançar e as setas ou **W/S** para selecionar opções.

A versão jogável requer teclado, mouse, WebGL e conexão para carregar Three.js pelo CDN. A fonte externa é opcional. Prefira um navegador de computador atualizado; controle por toque não é suportado. Se a captura do mouse falhar, use **Retomar jogo** para tentar novamente.

Abra **Opções** no menu inicial ou na pausa para ajustar o volume (0% silencia o jogo) e exibir os diálogos sem animação de digitação. O navegador guarda essas preferências quando o armazenamento local está disponível, mas não salva o progresso da história.

## Desenvolvimento e teste

A versão ativa usa `index.html`, `js/game3d.js`, `js/world3d.js` e `js/data/story.js`. Os protótipos 2D e Java continuam no repositório, mas não são necessários para executar a versão web.

Execute `node --test tests/*.test.mjs` com Node.js 22 ou posterior. Os testes simulam a interface de desktop e o áudio e cobrem início, pausa, reinício, progressão e opções. Para validar uma versão candidata, além desses testes, faça a verificação manual abaixo com WebGL habilitado:

- Abra os controles e as opções com o teclado. Comece a partida, abra o inventário e avance um diálogo.
- Pause com Esc e retome. Ajuste o volume e teste a exibição imediata do texto; recarregue para confirmar que as opções foram mantidas.
- Em uma partida completa, avance todos os capítulos, confira o desfecho e retorne ao menu. Inicie de novo e confirme que o inventário está vazio.
