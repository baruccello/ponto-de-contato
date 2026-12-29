# Diretrizes do player: Ponto de Contato

Valem para a faixa "Ouvir" do artigo, a barra do rodapé, o player aberto e a página Ouvir.

## 1. Hierarquia
- Ordem do player aberto: capa, título, sinopse, ondas, controles, ações de apoio.
- Tocar/pausar é o único botão cheio. Voltar e avançar são ícones sem moldura. Velocidade e "Ler o artigo" têm só contorno e ficam na última linha.
- A logo fica no topo, uma vez, nunca entre o título e as ondas.

## 2. Botão no artigo
- Fica na base da abertura, em linha própria, separada por um fio e de ponta a ponta no painel do título.
- Autor, data e tempo de leitura ficam juntos, acima do fio.
- Nada flutua sobre título, sinopse ou data. Quando o áudio toca, a barra do rodapé acompanha o leitor.
- Sem áudio, a faixa não aparece e o fio também some.

## 3. Cor
- Fundo: a cor do artigo (`--theme`). Texto e ícones: `--on` na abertura e `--on-theme` no player. Nunca branco fixo, porque o amarelo de Cultura pede preto.
- Botão de tocar: cores invertidas (fundo `--on-theme`, ícone `--theme`).
- Não reduza a opacidade de textos. Só as ondas ainda não ouvidas ficam a 42%.
- Contraste mínimo de texto: 4,5 para 1. Confira ao escolher a cor de cada artigo.
- O verde #777d61 com texto branco dá 4,4 para 1, logo abaixo do mínimo. Prefira #6f755a (4,8 para 1).

## 4. Tipografia
- Newsreader: título (28 a 36 px, peso 500) e sinopse (18 px, itálico).
- Metropolis: todo o resto, entre 13 e 17 px, pesos 400 e 500. A fonte não tem o peso 600.
- Sem caixa alta no player. Tempos com algarismos de largura fixa (`tabular-nums`).
- Limites: título em 3 linhas, sinopse em 2.

## 5. Capa
- De borda a borda, com o corte diagonal escolhido no admin. O corte é a assinatura da marca: não arredonde nem coloque texto ou botão sobre a foto.
- Foto com pelo menos 1200 px de largura e o rosto ou assunto perto do ponto de foco.

## 6. Ondas e posição
- As ondas são a barra de progresso: cheias até o ponto atual, apagadas depois, com uma linha vertical no ponto exato.
- Movimento mais forte só perto da linha. Param no pause e para quem pede menos movimento no aparelho.
- No início, mostre a duração total. Depois, quanto falta, com o sinal de menos.

## 7. Toque e acessibilidade
- Área de toque mínima de 44 × 44 px. Tocar: 76 px. Voltar e avançar: 56 px.
- Todo botão só de ícone tem nome para leitor de tela. Foco do teclado sempre visível.
- Setas do teclado andam 5 segundos nas ondas.
- Avise em texto quando carregar, falhar ou copiar o link.

## 8. Textos
- Diga o que acontece: "Ouvir este artigo", "Continuar ouvindo", "Ler o artigo".
- No player aberto, não escreva o tema: a cor e a capa já situam o artigo.
- No player, a narração por IA é um símbolo discreto entre os tempos. O texto se abre ao passar o mouse, focar ou tocar. Na faixa do artigo, continua por extenso.

## 9. Tamanhos de tela
- Celular em pé: uma coluna, tudo visível sem rolar a partir de 360 × 600.
- Computador e celular deitado: capa à esquerda, controles à direita.

## 10. Compartilhar
- O botão abre um painel que desliza de baixo, reto e na cor do artigo, sem branco e sem corte. O corte diagonal fica só na foto. Os símbolos entram um depois do outro.
- WhatsApp, Instagram e X usam o símbolo oficial em uma só cor, sem distorcer. O nome aparece sempre embaixo.
- WhatsApp e X abrem com título e link prontos. O Instagram não aceita link vindo de um site: o painel copia o link e explica onde colar.
- Fechar o painel não fecha o player nem para o áudio.

## 11. Antes de publicar uma mudança
- [ ] Teste com um artigo escuro e com um de Cultura (amarelo).
- [ ] Teste com um título de uma linha e com um de três.
- [ ] Teste em 360, 390 e 1366 px de largura.
- [ ] Toque, pause, arraste, mude a velocidade e troque de página com o áudio tocando.
- [ ] Bloqueie a tela em um iPhone e em um Android de verdade.

## Próximas melhorias, por ordem de valor
1. **Ondas do próprio áudio:** hoje o desenho é fixo por artigo, mas não vem do som. Dá para calcular uma vez, no envio do MP3.
2. **Temporizador para dormir:** útil quando houver narrações longas.
3. **Texto acompanhando a voz:** destacar o parágrafo que está sendo lido.
