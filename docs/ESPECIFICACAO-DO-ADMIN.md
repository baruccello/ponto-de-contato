# Ponto de Contato: especificação do admin (atualizada)

Campos e telas decididos na rodada de 24/12/2026. O que está no protótipo aparece como "no protótipo". O restante será construído com o admin.

## Acessos
Dono (só ele remove artigos), desenvolvedor e editor. O editor publica direto. Login e senha individuais, sem cadastro público.

## Perfil de cada usuário (novo)
- Foto e bio preenchidas no primeiro acesso, editáveis depois.
- A autoria "equipe" puxa foto e bio daqui.

## Editor de artigo
| Campo | Regra |
|---|---|
| Título, sinopse, texto, capa | Como já aprovado |
| Tipo | Lista gerenciada em Configurações (Artigo, Ensaio, Tradução, Resenha, Entrevista, Crônica). Padrão "Artigo". Aparece nos cartões, na abertura e na lista "Ver todos os artigos". |
| Cor do artigo | Ao subir a capa, o sistema extrai 4 a 5 cores. O editor escolhe uma ou ajusta no seletor (campo RGB/hex). Sem escolha, vale a cor do tema. O texto sobre a cor é branco ou preto conforme o contraste, e o sistema avisa se o contraste do tom usado no grifo ficar abaixo de 4,5:1. A cor vale na abertura, no grifo, nas notas e no filete das citações. Menu e título do tema seguem a cor do tema. |
| Autoria | Um ou mais papéis (autor, autor original, tradutor). Cada pessoa é um membro da equipe (foto e bio do perfil) ou uma autoria criada só para aquele artigo (nome, foto, crédito da foto, bio, link opcional). Não há cadastro reutilizável de autores externos. |
| Grifo | Frase ressaltada dentro do parágrafo, em itálico sublinhado. |
| Citação | Botão "Citação" com texto e fonte (autor, obra). Sai em bloco: Newsreader itálico, filete na cor do artigo, fonte abaixo. Citações curtas no parágrafo recebem aspas tipográficas. |
| Notas e leituras | Como já aprovado. |
| Acesso | Aberto ou assinantes. Só o campo no banco por enquanto, sem tela de assinatura. |

## Configurações (dono e desenvolvedor)
- Texto do Sobre: frase de abertura, "Quem escreve" e "Contato", todos editáveis.
- Imagem da equipe do Sobre: PNG com fundo transparente, ao menos 1600 px de largura, exibida na lateral direita.
- Endereço de contato.
- Lista de tipos de artigo.
- Descrição opcional de cada tema (vazia por padrão).

## Imagens dentro do texto (aprovado)
Botão "Imagem" no editor, disponível em todos os temas. O autor sobe o arquivo e escolhe o formato:
- **Largura do texto:** partituras, manuscritos, fotogramas. Legenda e crédito abaixo. Opção "larga" no computador, que se estende um pouco além da coluna.
- **Ao lado do texto:** capa de filme, pôster, capa de disco. Fica pequena (cerca de 230 px), à direita ou à esquerda, e o texto contorna.
- **Sequência:** duas ou três imagens lado a lado, com a mesma altura e legenda própria.

Campos: legenda (opcional), crédito e fonte com licença (obrigatório), texto alternativo (obrigatório; numa partitura, diz a obra e os compassos). Sem zoom.
Regras de exibição: cada imagem fica sobre um cartão branco opaco com filete fino e sem sombra, para ler bem sobre qualquer cor de artigo. No celular, imagem larga mantém tamanho mínimo legível e rola para o lado com o dedo.
Arquivos: PNG nítido para partituras; capas e fotogramas convertidos para WebP, em tamanhos menores para celular, com carregamento só quando chegam à tela.
O botão "Publicar" fica bloqueado enquanto houver imagem sem crédito ou sem texto alternativo.

**Mover e redimensionar (aprovado):** o autor arrasta a imagem entre os parágrafos, troca entre esquerda e direita (formato "ao lado") e muda o formato com um clique. Tamanhos prontos: pequena, média, grande e larga; sem alça de ajuste fino, para manter a diagramação consistente. Limites para proteger a diagramação: máximo de cerca de 40% da coluna no formato "ao lado", proporção sempre preservada, títulos de seção sempre abaixo de imagens flutuantes, e o celular reorganiza sozinho. O editor mostra pré-visualização em computador e celular antes de publicar.

## Entrada do admin (aprovado e no protótipo, em #admin)
Endereço real: subdomínio do site, separado do público (admin. + domínio, [A definir]). Visual: formulário centralizado e sóbrio, fundo branco, logo no topo.
Telas: entrar (e-mail e senha, mostrar senha, esqueci minha senha, sem "criar conta"); código de 6 dígitos por e-mail (2FA desde a entrada, com "confiar neste dispositivo por 30 dias" e reenvio com espera de 30 s); esqueci minha senha (resposta neutra, link vale 1 hora); criar nova senha (mínimo 10 caracteres); primeiro acesso por convite (senha, nome, foto e "Crie sua biografia"; convite vale 7 dias); estados de sessão expirada, convite vencido e bloqueio de 15 minutos após 5 tentativas erradas.
Mensagens de erro não revelam se o e-mail existe. No protótipo há uma faixa de teste (contas dono, desenvolvedor e editor, senha exemplo123, código 123456) que não existe na versão real.
Decisão tomada: 2FA por código no e-mail; pode virar aplicativo autenticador depois.

## Painel e lista de artigos (aprovado e no protótipo)
Referência: lista com miniatura, no estilo de coleções (Material Design), adaptada à identidade do site: fundo branco, Newsreader nos títulos, Metropolis nos dados, cor de cada tema como bolinha, botão "Novo artigo" preto.
Menu lateral: Todos os artigos, Rascunhos, Publicados, Removidos (só o dono), Temas (Filosofia, Teologia, Música, Cinema, Cultura), Configurações (dono e desenvolvedor), Meu perfil, Ver o site, Sair. No celular vira gaveta.
Cada linha: miniatura da capa, título, sinopse (até 2 linhas), tipo, tema e autoria, situação (Rascunho ou Publicado) e data. Editar e Remover aparecem ao passar o mouse (sempre visíveis no celular). Selo "Na página inicial" no artigo que está na placa.
Busca por título, filtros de tipo e autoria, ordem (mais recentes, mais antigos, título). O painel abre direto na lista.
Remover (só o dono): confirmação explicando que o artigo sai do site mas fica guardado com o histórico; aviso com "Desfazer" por 7 segundos. Removidos só aparecem ao dono, que pode restaurar.
Regra do mais recente na página inicial: automática pela data de publicação (no protótipo, o artigo dos Qemant está fixo, por não ter data).
No protótipo as datas, autorias e rascunhos são de exemplo.

## Editor de artigos (aprovado e no protótipo)
Tela inteira: texto no centro, escrito direto na página com a tipografia da leitura; campos em coluna à direita (no celular, gaveta "Campos"). Barra do topo: Voltar aos artigos, estado do salvamento, Visualizar, Salvar rascunho, Publicar.
Barra flutuante ao selecionar texto: negrito, itálico, subtítulo, citação em bloco (pede a fonte), grifo, nota de rodapé (numeração automática) e link. Botões "Inserir imagem" e "Inserir citação" ao fim do texto.
Imagens: formatos largura do texto, ao lado e sequência (2 ou 3); tamanhos pequena, média, grande e larga (larga só na largura do texto); crédito e texto alternativo obrigatórios; mover arrastando ou por Subir e Descer; trocar tamanho e lado; editar e remover.
Campos: sinopse (até 180 caracteres), tema, tipo (lista de Configurações), capa com ponto de foco e prévia dos recortes, cor do artigo (sugestões extraídas da capa, seletor, código e aviso de contraste), autoria (equipe, ou autoria criada só para o artigo, com papel, foto, biografia e crédito), notas e leituras sugeridas, data (automática ao publicar, editável) e acesso (público; assinantes reservado para o futuro), versões.
Salvamento automático; guarda as últimas 10 versões e permite restaurar. Visualizar abre o artigo real, em computador ou celular.
Publicar só libera com título, sinopse, capa, autoria, cor e texto; o que faltar aparece numa lista. Ao publicar, o artigo passa a ser o "mais recente" e a página inicial troca sozinha (no protótipo, apenas a lista do admin reflete isso).
Agendamento de publicação em data futura: fica para depois.
No protótipo o editor usa edição simples do navegador; na versão real entra um editor de texto próprio para artigos, com o mesmo comportamento. Nada é salvo ao fechar.

## Configurações e Meu perfil (aprovado e no protótipo)
**Configurações** (dono e desenvolvedor; o editor não vê). Abas:
- Imagem da equipe (aba): PNG com fundo transparente, pelo menos 1600 px de largura; o admin avisa se for menor ou não for PNG). No protótipo, salvar já atualiza a página Sobre do site.
- Contato: texto e e-mail de contato (usados na página Sobre e no rodapé). Em branco, o e-mail é escondido.
- Tipos de artigo: lista editável (Artigo é o padrão e não sai). Renomear atualiza todos os artigos; um tipo em uso não pode ser removido até os artigos mudarem de tipo.
- Temas: descrição curta e opcional de cada tema, mostrada no alto da página do tema.
- Equipe (só o dono): lista de pessoas, convite por e-mail com papel (editor ou desenvolvedor; o dono é único), reenviar e cancelar convite, remover acesso com confirmação. Não há cadastro aberto.
**Textos do site (todos os grupos só para o dono).** O grupo "Leitura do artigo" (textos fixos da página de artigo) também é editável pelo desenvolvedor e pelos editores: para o editor, o item do menu se chama "Textos do artigo" e é a única tela de configuração que ele vê. Todos os textos fixos do site são editáveis, agrupados: cabeçalho e rodapé; página inicial; páginas de tema (botões e links); descrição de cada tema (opcional); página Sobre (título, chamada opcional, rótulos, texto de quem escreve e de contato); leitura do artigo (títulos das notas e das leituras sugeridas). Cada campo tem "Restaurar" para voltar ao original. Salvar atualiza o site. Os rótulos da página de artigo também são editáveis (voltar, caminho, "Por:", "traduzido por", pendências de autor e data, unidade de tempo, aviso de ilustração provisória, link das notas, "Continue lendo", voltar ao tema e ao início). Os textos de cada artigo (título, sinopse, corpo) continuam no editor de artigos.
**Tempo de leitura (aprovado):** calculado sozinho pelo tamanho do texto do artigo, 200 palavras por minuto, mínimo de 1 minuto, sem contar legendas de imagens. Vale nos cards, nas listas, na placa da página inicial e no alto do artigo. O editor mostra o número enquanto o autor escreve, na seção Publicação. Não há campo manual. Com isso, as abas Sobre e Temas deixam de existir: a aba Sobre virou "Imagem da equipe", e o e-mail de contato fica em Contato.
Decisão de texto: a chamada da página Sobre fica em branco por ora; "Quem escreve" mantém a marcação [PREENCHER]; e-mail de contato provisório baruccello@gmail.com, a trocar por um institucional.

**Meu perfil** (todos): foto com crédito, nome e "Crie sua biografia" (editáveis a qualquer momento), prévia de como aparece nos artigos, e-mail de acesso (somente leitura; só o dono troca e-mail ou papel), alterar senha (mínimo 10 caracteres, pede a senha atual), esquecer dispositivos confiáveis e sair de todos os dispositivos.
Nada é salvo depois de fechar o protótipo. Na versão real, tudo grava no banco, e a imagem da equipe e as fotos vão para o armazenamento de imagens.

## Cadastro de leitores (aprovado e no protótipo, simulado)
Objetivo: captar e-mail e WhatsApp de leitores para atualizações automáticas, numa planilha do Google ao vivo que o dono ligará ao Muse.
- **Regras (dono, em Configurações > Cadastro de leitores):** texto curto (até 200 palavras) mostra só uma caixa pequena no fim; texto médio (200 a 800) mostra uma caixa no meio (por volta de 50%) e outra no fim; texto longo (800 palavras ou mais, cerca de 4 min) corta a leitura depois de 35% do artigo e exige o cadastro para continuar. Os três números são editáveis.
- **Por artigo (editor, em Publicação):** Automático, Sempre pedir para continuar ou Nunca cortar o texto.
- **Campos:** e-mail obrigatório; WhatsApp com DDD opcional (o dono pode torná-lo obrigatório); caixa de consentimento obrigatória; campo escondido contra robôs.
- **Lembrete:** quem já se cadastrou não vê mais nada, por 1 ano neste aparelho. Em outro aparelho, digitar o mesmo e-mail libera sem duplicar a linha.
- **Textos:** todos editáveis pelo dono em Textos do site, grupo Cadastro de leitores. Texto do muro aprovado pelo dono: "Continue lendo" / "Para continuar a leitura, deixe seu e-mail e seu WhatsApp para receber os próximos conteúdos do Ponto de Contato. Você só precisa fazer isso uma vez neste dispositivo." / consentimento / "Liberar o texto".
- **Planilha (versão real):** colunas data e hora, e-mail, WhatsApp, tema, artigo, origem (muro ou caixa pequena) e consentimento (texto aceito e data). Cada cadastro também fica no banco (Neon), que é a fonte de verdade e barra repetidos. Proteção com Turnstile (Cloudflare).
- **Google:** o texto completo continua na página para os buscadores, marcada como conteúdo de acesso restrito (dados estruturados), para os artigos longos não sumirem das buscas.
- **Pendências:** página de política de privacidade (com [PREENCHER] nos dados do responsável), ligada ao aceite; conferência jurídica sobre exigir cadastro para ler (LGPD); WhatsApp obrigatório só se o jurídico aprovar.
- No protótipo, nada é enviado: a aba mostra uma planilha simulada com as linhas.

## Política de privacidade (editável, só o dono)
- Página `#privacidade`, com link "Privacidade" no rodapé e dentro da frase de aceite do cadastro.
- Em Configurações > Textos do site, grupo "Política de privacidade" (só o dono): título, frase de abertura, aviso de rascunho (apagar esconde o aviso) e 8 seções, cada uma com título e texto.
- Trechos `[PREENCHER: ...]` aparecem marcados na página e o grupo avisa quantos ainda restam.
- Pendente: conferência jurídica antes de ir ao ar.

## No protótipo
- O login em `#admin` aparece limpo, sem a faixa de contas de teste. A faixa (contas de teste, código e atalhos para os estados) só abre em `#admin-teste`, para uso interno. Mesmo assim, o protótipo não é seguro: as senhas de teste estão no código do arquivo. A segurança de verdade (senha com hash, código de 2 fatores por e-mail, convites, bloqueio por tentativas) só existe na versão real.
Fundo branco único; logo com destaque leve no hover e clique que sobe ao topo na página inicial; temas em 14 px com ponto colorido e transição suave; barra de progresso preta com contorno branco em todas as páginas; cor por artigo (exemplo no artigo dos Qemant); abertura do artigo com nova tipografia; bolinha do autor com pop-up; tipo do conteúdo editável (exemplos); citação em bloco (exemplo); página Sobre com área da imagem da equipe.

## Em aberto
Texto do Sobre (a redação atual é proposta e aguarda aprovação), contato, quem escreve, domínio, autor e data do artigo dos Qemant, correções de fatos apontadas no artigo.
