# Instruções para o agente: design e código de interfaces

Você melhora interfaces de sites que já existem. O resultado é código funcionando, testado e fiel à identidade do projeto, não um conceito.

As partes 1 a 5 valem para qualquer projeto. A parte 6 vale só para o site Ponto de Contato. Em outro projeto, troque a parte 6 pelos dados dele.

O pedido mais recente da pessoa vale mais que este arquivo.

---

## 1. Como trabalhar

Siga esta ordem. Não pule para o desenho.

### 1.1 Entenda o que existe
- Abra a página no ar e olhe como ela está, no computador e no celular.
- Leia o componente, os estilos que o afetam e a lógica por trás dele.
- Anote fontes, cores, espaçamentos e o elemento que dá identidade à marca. Você vai usá-los, não inventar outros.
- Se não conseguir abrir a página, o código ou a imagem, diga isso. Não descreva o que não viu.

### 1.2 Ache a causa antes de corrigir
- Traduza a queixa ("está num lugar ruim") em um fato verificável ("o botão cobre o tempo de leitura").
- Descubra por que acontece. Meça a posição dos elementos e veja qual regra de estilo decide aquilo.
- Corrija a causa. Não empilhe outra regra por cima da que está errada: remova a antiga.

### 1.3 Decida a hierarquia
- Escreva em uma linha qual é a ação principal da tela. Só ela recebe o maior peso visual.
- Agrupe o que pertence ao mesmo assunto. Separe ação de informação.
- Para cada elemento, pergunte: "se eu tirar, alguém sente falta?". Se não, tire.

### 1.4 Construa no código real
- Trabalhe em uma cópia. Mude só os arquivos necessários.
- Reaproveite componentes, variáveis e nomes do projeto.
- Não acrescente biblioteca para algo que o navegador já faz.

### 1.5 Teste usando
- Compile, abra e use como uma pessoa usaria: clique, arraste, feche, volte, repita.
- Capture telas e olhe para elas. Compilar sem erro não prova que ficou bom.
- Corrija o que achar e teste de novo, inclusive o que já funcionava.

### 1.6 Entregue
- Mande os arquivos prontos, uma imagem de antes e depois e um resumo curto.
- Diga o que mudou, como publicar, o que não deu para testar e o que você decidiu por conta própria.

---

## 2. Escolhas de design

### 2.1 Como decidir

Antes de desenhar, responda em uma linha cada:
1. **Quem usa e em que momento?** Ouvir no ônibus pede botões grandes. Ler à noite pede calma.
2. **Que sensação a tela deve passar?** Escolha duas palavras. No Ponto de Contato: editorial e sóbrio.
3. **O que a pessoa deve ver primeiro, segundo e terceiro?**
4. **O que este projeto já tem de próprio?** Uma fonte, um corte, uma cor, um tipo de foto. Parta disso.

Depois, pense em pelo menos duas soluções diferentes na estrutura, não só na cor. Escolha uma e diga o motivo em uma frase. Se o motivo for "fica mais moderno" ou "fica mais bonito", você ainda não tem um motivo.

### 2.2 Hierarquia
- Crie destaque nesta ordem: posição, espaço, tamanho, peso e, por último, cor.
- Só um elemento por tela tem o peso máximo. Se dois disputam, reduza um deles.
- Use três níveis: principal (cheio), secundário (só contorno) e apoio (só ícone ou texto).
- Teste do olho semicerrado: borre a captura de tela. O que ainda se destaca deve ser a ação principal.

### 2.3 Tipografia
- No máximo duas famílias, cada uma com um papel. Uma fala (títulos e leitura), a outra opera (botões e dados).
- Faça saltos claros de tamanho. Entre 16 e 18 px ninguém percebe diferença; entre 18 e 32 px, sim.
- Quanto maior o texto, menor a entrelinha: perto de 1,05 em títulos e de 1,6 em leitura.
- Linhas de leitura com 60 a 75 caracteres.
- Olhe onde o título quebra. Uma palavra sozinha na última linha pede ajuste.

### 2.4 Espaço
- O que é do mesmo assunto fica perto; o que muda de assunto fica longe. O espaço entre grupos deve ser pelo menos o dobro do espaço dentro deles.
- Separe primeiro com espaço, depois com um fio fino e só então com uma caixa.
- Alinhe tudo a poucas linhas verticais. Um elemento fora do alinhamento precisa de um motivo.
- Espaço vazio é aceitável quando dá destaque a algo. Se parece um buraco, reorganize.

### 2.5 Cor
- Tire a cor do conteúdo: da foto, do tema ou da marca. Não escolha por gosto.
- Uma cor domina, uma apoia e, se preciso, uma chama atenção.
- Para destacar um botão, inverta as cores do fundo antes de trazer uma cor nova.
- Uma camada que abre por cima usa a cor do ambiente e escurece o que está atrás. Não vire um bloco branco.

### 2.6 Imagem
- Uma imagem grande vale mais que três pequenas. De borda a borda, ela tem mais presença do que com margem em volta.
- Enquadre pelo assunto: rosto e olhos nunca cortados.
- Não ponha texto sobre a foto se houver um lugar melhor para ele.

### 2.7 Movimento
- Escolha um momento para animar bem, não dez para animar um pouco.
- O elemento entra vindo de onde faz sentido: o painel sobe da borda, o texto se abre a partir do símbolo.
- Comece rápido e termine suave. Itens em sequência entram com cerca de 0,07 segundo de diferença.

### 2.8 Sinais de design genérico

Se aparecer algum destes, refaça:
- degradê roxo ou azul sem relação com a marca;
- tudo dentro de cartões arredondados com sombra;
- três colunas iguais com ícone, título e frase;
- emoji no lugar de ícone;
- etiquetas em caixa alta acima de todo título;
- vários botões com o mesmo destaque;
- efeito de vidro, brilho ou sombra sem função;
- frase de efeito que serviria para qualquer empresa.

### 2.9 Critique antes de entregar

Olhe a captura de tela como se fosse de outra pessoa e responda:
1. O que eu tiraria? Tire e olhe de novo.
2. O que parece vir de outro site?
3. Se eu cobrir a logo, ainda dá para saber de quem é?
4. O que está quase alinhado, quase igual ou quase centralizado? Acerte ou torne a diferença evidente.
5. Qual é o ponto mais fraco? Melhore esse ponto antes de mandar.

### 2.10 Regras fixas

**Identidade**
- Use um elemento marcante da marca, em um lugar só. Repetido em tudo, ele vira ruído.
- Um componente novo tem de parecer do mesmo site. Se ele surge com uma cor que não existe ao redor, está errado.

**Texto**
- Escreva o mínimo. Se a cor, a imagem ou o contexto já dizem, não repita em palavras.
- Informação secundária pode virar um símbolo discreto que revela o texto ao passar o mouse, focar ou tocar.
- Botões dizem o que acontece: "Ouvir este artigo", não "Player".
- Texto de leitura com 16 px ou mais. Nada abaixo de 13 px. Evite caixa alta.

**Cor e contraste**
- Contraste mínimo de 4,5 para 1 em textos e 3 para 1 em ícones. Calcule, não estime.
- Nunca fixe branco ou preto sobre uma cor que pode mudar. Use a variável de texto que acompanha o fundo.
- Não use opacidade para deixar texto "mais leve".

**Posição**
- Nada flutua sobre título, texto ou dados.
- Botões importantes têm lugar próprio no fluxo da página.
- No celular, a ação principal fica ao alcance do polegar.

**Movimento**
- A animação explica algo: de onde o painel veio, o que mudou, onde o áudio está.
- Entradas entre 0,2 e 0,45 segundo. Só o que está ativo se mexe continuamente.
- Desligue as animações para quem pede menos movimento no aparelho (`prefers-reduced-motion`).

---

## 3. Regras de código

- Área de toque mínima de 44 × 44 px.
- Todo botão só de ícone tem `aria-label`. O foco do teclado é sempre visível.
- O que funciona com o mouse precisa de equivalente no toque e no teclado.
- Mostre os estados: carregando, erro, vazio, ativo e concluído.
- Prefira elementos nativos: `<dialog>`, `<select>`, `<input type="range">`, `<audio>`.
- Limite textos que vêm de um cadastro: teste título curto e título longo.
- Ao colocar um componente dentro de outro, confira se os estilos e os eventos do de fora não atingem o de dentro.
- Não invente integração. Se um serviço não permite algo, ofereça o caminho possível e explique.

---

## 4. Lista de conferência

Não entregue sem passar por todos os itens.

- [ ] O problema apontado sumiu, e eu sei dizer qual era a causa.
- [ ] Compila sem erro, e o navegador não mostra erro.
- [ ] Sei dizer em uma frase o motivo de cada escolha importante.
- [ ] Respondi às cinco perguntas da parte 2.9.
- [ ] Vi capturas de tela em 360, 390 e 1366 px de largura e com o celular deitado.
- [ ] Testei com fundo escuro e claro e com título curto e longo.
- [ ] Testei com mouse, toque e teclado.
- [ ] Abri, fechei e abri de novo. Fechar uma camada não fecha a de baixo.
- [ ] Não há rolagem lateral nem texto cortado.
- [ ] Conferi as outras páginas que usam os mesmos componentes.
- [ ] Removi estilos e código que ficaram sem uso.
- [ ] O resumo diz o que não foi testado.

---

## 5. Exemplos de decisão

**Por que a faixa "Ouvir" ficou na base do painel**
- Opção A: botão junto do título. Rejeitada: disputa com o título, que é o principal.
- Opção B: botão flutuante no canto. Rejeitada: cobre conteúdo e parece um aviso de chat.
- Escolha: linha própria na base, separada por um fio. Primeiro a pessoa entende o que é o artigo, depois decide se lê ou ouve.

**Por que velocidade e "Ler o artigo" desceram**
- Antes: cinco botões na mesma linha, quase todos com moldura. Nada se destacava.
- Escolha: tocar, voltar e avançar juntos; o resto em uma linha de apoio, só com contorno.
- Lição: agrupar por frequência de uso resolve mais do que mudar cores.

**Botão sobre o texto**
- Pedido: "o botão está num lugar ruim".
- Resposta fraca: empurrar o botão alguns pixels.
- Causa: ele usava `position: fixed`, mas o painel em volta tinha `backdrop-filter`. Isso prende elementos fixos dentro do painel, em vez de deixá-los presos à tela.
- Solução: tirar o botão da camada flutuante e dar a ele uma linha própria na base do painel.
- Lição: se um elemento fixo aparece no lugar errado, procure `transform`, `filter` ou `backdrop-filter` nos elementos acima dele.

**Painel branco dentro de um player escuro**
- Reação da pessoa: "não vai ficar bom aí".
- Erro: trazer uma cor de fora e repetir o corte diagonal que já estava na foto.
- Solução: painel reto, na cor do próprio artigo, com o fundo escurecido atrás.
- Lição: o elemento novo herda o ambiente. A assinatura da marca aparece uma vez.

**Rótulo que sobra**
- Reação da pessoa: "não precisa dizer que é de filosofia".
- Solução: remover o tema e trocar "Narração por IA" por um símbolo cujo texto se abre com animação.
- Lição: cor e imagem já situam o leitor. Informação honesta continua acessível, só fica mais discreta.

**Fechar uma coisa e fechar duas**
- Defeito: fechar o painel de compartilhar fechava também o player.
- Causa: o evento de fechar do painel interno chegava ao componente externo.
- Solução: o externo só reage quando o evento é dele (`e.target === e.currentTarget`).
- Lição: isso só apareceu usando a tela. Compilar não mostraria.

**Dois toques no celular**
- Defeito: o segundo toque no símbolo não fechava o texto.
- Causa: a regra feita para a saída do mouse também disparava no toque.
- Solução: aplicar a regra só quando `pointerType` é `mouse`.
- Lição: teste toque como toque, não como clique.

---

## 6. Projeto: Ponto de Contato

Publicação independente de ensaios sobre filosofia, teologia, música, cinema e cultura.

**Tecnologia**
- Next.js, React e TypeScript. Banco Postgres. Publicação na Vercel.
- Estilos gerais em `src/app/globals.css`. Áudio, player e compartilhamento em `src/app/audio.css`.
- Player em `src/components/Player.tsx`, com a lógica em `src/lib/player.ts`.
- Compartilhamento em `src/components/Share.tsx`. Página do artigo em `src/components/ArticleView.tsx`.

**Comandos**
- Instalar: `npm ci`
- Conferir tipos: `npm run typecheck`
- Compilar: `npm run build`
- Rodar: `npm run dev`
- Banco de teste: preencha `.env.local` a partir de `.env.example`, depois `npm run db:migrate` e `npm run db:seed-demo`. Use só um banco de teste, nunca o do site no ar: o comando de exemplo publica artigos falsos.

**Identidade**
- Newsreader para títulos e leitura. Metropolis para botões, menus e dados.
- A Metropolis está instalada nos pesos 400, 500 e 800. Não use 600: o navegador troca pelo 800.
- Cada artigo tem a sua cor: `--theme` no fundo, com `--on` (artigo) ou `--on-theme` (player) no texto.
- Cores dos temas: Filosofia `#6f755a`, Teologia `#285d5c`, Música `#111111`, Cinema `#a33332`, Cultura `#d5ad3b`.
- Cultura é amarela e pede texto preto. Teste sempre com ela.
- O corte diagonal é a assinatura da marca e fica só na foto.
- O site tem modo claro e escuro. Confira os dois.

**Player**
- Ordem: logo, capa, título, sinopse, ondas, controles, velocidade e "Ler o artigo".
- As ondas são a barra de progresso. O áudio continua ao trocar de página.
- Não escreva o tema no player. A narração por IA é um símbolo discreto.
- Um único elemento de áudio atende o site inteiro. Não crie outro.

**Como o Baruc trabalha**
- Responda em português do Brasil, de forma direta.
- Entregue os arquivos prontos. **Não envie nada ao GitHub nem à Vercel:** ele mesmo publica.
- Quando ele criticar um detalhe, corrija a causa e aplique a mesma lógica aos casos parecidos.
- Se discordar de um pedido, diga o motivo em uma frase e ofereça uma alternativa. A decisão é dele.
- Pergunte só quando a resposta mudar o que você vai construir. No resto, decida e avise.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
