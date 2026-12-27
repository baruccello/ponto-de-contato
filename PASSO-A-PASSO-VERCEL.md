# Colocar o Ponto de Contato no ar, passo a passo

Tempo estimado: 40 a 60 minutos na primeira vez. Você vai criar contas gratuitas em alguns serviços e copiar alguns textos de um lugar para outro. Não precisa saber programar.

**Regra de ouro:** senhas, chaves e códigos ficam só nos painéis dos serviços (Vercel, Neon, Resend...). Nunca coloque nenhum deles dentro dos arquivos do projeto e nunca os envie por mensagem.

## O que cada serviço faz

| Serviço | Para quê | Obrigatório? | Custo para começar |
|---|---|---|---|
| GitHub | Guarda os arquivos do site | Sim | Grátis |
| Vercel | Publica o site | Sim | Hobby (grátis) só para uso pessoal ou não comercial. Com anúncios, venda ou alguém pago pelo site, é o Pro, US$ 20/mês |
| Neon | Banco de dados (artigos, leitores, equipe) | Sim | Grátis |
| Vercel Blob | Guarda as imagens enviadas no admin | Sim | Grátis até o limite do plano |
| Resend | Envia o código de acesso por e-mail | Sim | Grátis até 100 e-mails por dia e 3.000 por mês |
| Cloudflare Turnstile | Barra robôs no formulário de leitores | Recomendado | Grátis |
| Google Cloud (planilha) | Cada novo leitor vira uma linha na planilha | Opcional (necessário para o passo 11) | Grátis |
| Brevo | Envia por e-mail o aviso de artigo novo | Opcional | Grátis até 300 envios por dia |
| Canal do WhatsApp | Avisa quem seguir o canal | Opcional | Grátis |

---

## Passo 1. Subir os arquivos no GitHub

O envio pelo navegador aceita até 100 arquivos por vez, e o projeto tem mais que isso. Use o **GitHub Desktop** (desktop.github.com).

1. Descompacte o arquivo `ponto-de-contato sem assinatura.zip`.
2. Abra o GitHub Desktop e entre com sua conta.
3. Vá em **File > Add local repository** e escolha a pasta descompactada.
4. Clique no link **create a repository** que aparece no aviso e confirme em **Create repository**.
5. Clique em **Publish repository**, deixe **Keep this code private** marcado e confirme.

Confira: na página do repositório devem aparecer as pastas `src`, `public`, `scripts`, `db` e o arquivo `package.json`.

## Passo 2. Criar o banco de dados (Neon)

1. Entre em neon.tech e crie a conta (pode usar o Google).
2. Clique em **Create project**. Nome: `ponto-de-contato`. Em **Region**, escolha **AWS South America (São Paulo)** se aparecer, porque fica mais perto dos seus leitores.
3. Na tela do projeto, clique em **Connect**. Marque a opção **Connection pooling** ligada e copie o texto que começa com `postgresql://`. Esse é o seu `DATABASE_URL`.
4. Guarde esse texto num bloco de notas por enquanto. Ele tem a senha do banco dentro, então não mostre a ninguém.

## Passo 3. Criar o projeto na Vercel

1. Entre em vercel.com e crie a conta com o **mesmo GitHub** do passo 1.
2. Clique em **Add New... > Project**, encontre `ponto-de-contato` e clique em **Import**. Se o repositório não aparecer, clique em **Adjust GitHub App Permissions** e autorize o repositório.
3. A Vercel reconhece sozinha que é um projeto Next.js. **Não clique em Deploy ainda.** Abra a seção **Environment Variables** e cadastre as variáveis abaixo (nome à esquerda, valor à direita):

| Nome | Valor |
|---|---|
| `DATABASE_URL` | O texto copiado do Neon no passo 2 |
| `BETTER_AUTH_URL` | O endereço final do site, sem barra no fim. Enquanto não tiver domínio próprio, use `https://NOME-DO-PROJETO.vercel.app`, trocando pelo nome que a Vercel mostrou no campo "Project Name" |
| `BETTER_AUTH_SECRET` | Um segredo gerado (veja abaixo) |
| `SUBSCRIBER_COOKIE_SECRET` | Outro segredo gerado, diferente do primeiro |
| `MAIL_FROM` | `Ponto de Contato <acesso@seudominio.com.br>` (veja o passo 6) |

**Como gerar um segredo:** no computador com o Node instalado (nodejs.org, versão LTS), abra o Terminal (Mac) ou o Prompt de Comando (Windows) e rode:

```
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Copie o texto que aparecer. Rode de novo para gerar o segundo.

4. Agora clique em **Deploy**. Na primeira vez o site abre, mas ainda sem tabelas. Isso é esperado.

## Passo 4. Ligar o armazenamento de imagens (Vercel Blob) e escolher a região

1. No painel do projeto na Vercel, abra **Storage** e crie um **Blob** com o nome `pdc-imagens`, acesso **Public** (não dá para trocar depois) e região São Paulo.
2. Conecte ao projeto `ponto-de-contato`. A Vercel cria sozinha a variável `BLOB_STORE_ID`.
3. Em **Settings > Functions > Function Regions**, escolha **São Paulo (gru1)**, perto do banco. O padrão é Washington.
4. Vá em **Deployments**, clique nos três pontinhos do último deploy e em **Redeploy**.

## Passo 5. Criar as tabelas e o seu acesso de dono

Este passo roda no **seu computador**, uma única vez. Precisa do Node.js instalado (versão 20 ou mais nova).

1. Baixe os arquivos do projeto de novo (a pasta descompactada do passo 1 serve).
2. Dentro dessa pasta, crie um arquivo chamado `.env.local` (com o ponto no começo) contendo **apenas** estas três linhas, trocando pelos seus valores. O `BETTER_AUTH_SECRET` e o `BETTER_AUTH_URL` precisam ser **iguais** aos que você cadastrou na Vercel:

```
DATABASE_URL=postgresql://...o texto do Neon...
BETTER_AUTH_SECRET=...o mesmo segredo da Vercel...
BETTER_AUTH_URL=https://NOME-DO-PROJETO.vercel.app
```

3. Abra o Terminal dentro da pasta (no Windows: clique na barra de endereço da pasta, digite `cmd` e aperte Enter). Rode, um de cada vez:

```
npm install
npm run db:migrate
npm run db:seed
npm run owner:invite -- seuemail@exemplo.com
```

- `db:migrate` cria as tabelas. Deve terminar com "Banco pronto".
- `db:seed` cria os 5 temas, os tipos de artigo e os textos padrão. Deve terminar com "Dados essenciais prontos".
- `owner:invite` imprime um **link de primeiro acesso**. Copie esse link. Ele vale por 7 dias, só funciona uma vez e é o único jeito de criar o dono.

4. Quer ver o site com artigos de exemplo antes de escrever os seus? Rode também `npm run db:seed-demo`. Os artigos de exemplo aparecem no admin e você pode removê-los.
5. Depois de usar o link, **apague o arquivo `.env.local`** do seu computador. Ele não deve ficar guardado.

> Sem Node no computador? Uma alternativa é abrir o repositório no GitHub, clicar em **Code > Codespaces > Create codespace** e rodar os mesmos comandos no terminal que abre no navegador. Nesse caso, crie o `.env.local` dentro do Codespace.

## Passo 6. Configurar o envio de e-mails (Resend)

O login do admin pede um código de 6 números enviado por e-mail. Sem o Resend funcionando, ninguém consegue entrar.

1. Entre em resend.com e crie a conta.
2. Em **Domains**, adicione o domínio do site (por exemplo `pontodecontato.com.br`) e siga as instruções para criar os registros DNS no lugar onde o domínio foi comprado. A verificação leva de alguns minutos a algumas horas.
3. Em **API Keys**, clique em **Create API Key**, permissão **Sending access**, e copie a chave.
4. Na Vercel, em **Settings > Environment Variables**, cadastre `RESEND_API_KEY` com essa chave e confira o `MAIL_FROM` (tem que usar o domínio verificado, por exemplo `Ponto de Contato <acesso@pontodecontato.com.br>`).
5. Faça um **Redeploy**.

Enquanto o domínio não estiver verificado, o Resend só deixa enviar para o e-mail da sua própria conta Resend, usando `MAIL_FROM` = `Ponto de Contato <onboarding@resend.dev>`. Serve para o primeiro acesso do dono. Para convidar editores é preciso o domínio verificado.

## Passo 7. Primeiro acesso

1. Abra o link de primeiro acesso do passo 5.
2. Crie sua senha (mínimo de 10 caracteres), escreva seu nome como vai aparecer nos artigos e sua biografia. Clique em **Concluir e entrar**.
3. Entre em `https://SEU-SITE/admin` com seu e-mail e senha. O sistema manda um código de 6 números para o seu e-mail. Digite o código. Marque "Confiar neste dispositivo por 30 dias" se o computador é só seu.
4. No painel, abra **Configurações** e confira, em ordem: **Textos do site**, **Contato** (e-mail institucional), **Imagem da equipe**, **Cadastro de leitores**, **Equipe** (convide editores por e-mail).
5. Em **Textos do site > Política de privacidade**, troque cada trecho marcado `[PREENCHER]` pelos dados reais da publicação. Peça a uma pessoa de confiança do jurídico para revisar o texto da política e o aviso de consentimento do formulário (LGPD).

## Passo 8. Proteger o formulário de leitores (Cloudflare Turnstile)

Recomendado. Sem isso o formulário só tem proteção básica contra robôs.

1. Entre em dash.cloudflare.com, abra **Turnstile** e clique em **Add widget**.
2. Nome: Ponto de Contato. Domínio: o do site (e `vercel.app` enquanto testa). Modo: **Managed**.
3. Copie a **Site Key** e a **Secret Key**.
4. Na Vercel, cadastre `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (a Site Key) e `TURNSTILE_SECRET_KEY` (a Secret Key) e faça um **Redeploy**.

## Passo 9. Planilha do Google com os leitores (opcional)

Sem isso, os cadastros ficam guardados no banco e aparecem em **Configurações > Cadastro de leitores**. Com isso, cada novo leitor também vira uma linha na planilha.

1. Em sheets.google.com, crie uma planilha nova e dê o nome que quiser. Renomeie a aba de baixo para `Leitores`. Copie o código da planilha: é o trecho do endereço entre `/d/` e `/edit`. Esse é o `GOOGLE_SHEET_ID`.
2. Entre em console.cloud.google.com, crie um projeto, abra **APIs e serviços > Biblioteca**, procure **Google Sheets API** e clique em **Ativar**.
3. Em **APIs e serviços > Credenciais**, clique em **Criar credenciais > Conta de serviço**. Dê um nome e conclua.
4. Abra a conta de serviço criada, aba **Chaves**, **Adicionar chave > Criar nova chave > JSON**. Um arquivo é baixado. Guarde-o como se fosse uma senha.
5. Na planilha, clique em **Compartilhar** e adicione o e-mail da conta de serviço (termina em `iam.gserviceaccount.com`, está no arquivo JSON como `client_email`) com permissão de **Editor**.
6. Na Vercel, cadastre:
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`: o `client_email` do arquivo JSON.
   - `GOOGLE_PRIVATE_KEY`: o `private_key` do arquivo JSON, inteiro, do `-----BEGIN` ao `END-----`. Pode colar com as quebras de linha reais.
   - `GOOGLE_SHEET_ID`: o código do passo 1.
   - `GOOGLE_SHEET_TAB`: `Leitores`.
7. Faça um **Redeploy**. Teste cadastrando um e-mail seu num artigo longo. Se a linha não aparecer, abra **Configurações > Cadastro de leitores** e clique em **Enviar pendentes para a planilha**.

## Passo 10. Domínio próprio

1. Na Vercel, no projeto, abra **Settings > Domains**, adicione o seu domínio e siga as instruções de DNS.
2. Troque o valor de `BETTER_AUTH_URL` para o endereço novo (`https://www.seudominio.com.br`, sem barra no fim) e faça um **Redeploy**.
3. No Turnstile, adicione o domínio novo à lista do widget.

## Passo 11. Avisar os leitores de graça (e-mail e WhatsApp)

O e-mail vai pelo **Brevo**, para quem deixou o endereço no site. O WhatsApp vai por um **Canal**, para quem clicar em "Seguir". O Resend continua só para o código de acesso do admin.

Antes de começar, tenha o domínio próprio funcionando (passo 10) e a planilha configurada (passo 9). Os nomes dos menus do Brevo e do WhatsApp podem mudar um pouco com o tempo.

### 11.1 Preparar o Brevo (uma vez só)

1. Crie a conta em brevo.com, no plano **Free**.
2. Abra a área de remetentes e domínios (**Senders, Domains & Dedicated IPs**), adicione o seu domínio e siga a autenticação.
3. O Brevo mostra alguns registros DNS. Cadastre-os no registro.br (ou onde o domínio estiver). **Não apague os registros que já existem** da Vercel e do Resend.
4. Espere o domínio aparecer como autenticado e cadastre um remetente, por exemplo `avisos@seudominio.com.br`.

O plano gratuito permite 300 envios por dia e coloca a marca do Brevo nos e-mails.

### 11.2 Criar o Canal do WhatsApp (uma vez só)

1. No WhatsApp ou WhatsApp Business, abra a aba **Atualizações**.
2. Toque no **+** e em **Criar canal**.
3. Preencha nome, descrição e imagem e confirme.
4. Abra os dados do canal e copie o **link**.
5. Divulgue o link nos e-mails e nas redes sociais. Peça para a pessoa ativar o sino, porque as notificações de canais vêm desligadas.

O canal não usa os números de WhatsApp da planilha. O site ainda não tem botão para o canal.

### 11.3 A cada artigo novo

1. Publique o artigo no admin e copie o endereço dele.
2. Na planilha, vá em **Arquivo > Fazer download > Valores separados por vírgula (.csv)**, com a aba `Leitores` aberta.
3. No Brevo, abra **Contacts > Import contacts**, envie o arquivo e ligue a coluna `E-mail` ao campo de e-mail. Importe só o que for usar.
4. Em **Campaigns**, crie uma campanha de e-mail: remetente, assunto, um resumo do artigo, o link e o convite para o canal.
5. Envie um teste para você, confira e envie para a lista.
6. Se a lista passar de 300 pessoas, reenvie no dia seguinte para quem ainda não recebeu (opção **Requeue**).
7. Publique o título e o link do artigo no Canal.

### 11.4 Cuidados

- **Saída da lista:** mantenha o link de descadastro em todo e-mail. Não reative no Brevo quem saiu. Se a pessoa pedir a saída por outro caminho, bloqueie o contato no Brevo e apague a linha na planilha.
- **Consentimento:** o formulário pede aceite para "atualizações por e-mail e WhatsApp". Se for enviar publicidade, deixe isso claro na frase (admin, em **Textos do site**).
- **Privacidade:** inclua o Brevo e a planilha do Google na lista de serviços da política de privacidade.
- **Evite:** lista de transmissão (só chega a quem salvou o seu número) e robôs ou extensões de "disparo grátis" (risco de bloqueio do número).

## Conferência final

- [ ] A página inicial abre e mostra o artigo mais recente.
- [ ] `/admin` pede e-mail e senha, depois o código por e-mail.
- [ ] Você publica um artigo de teste com capa, e ele aparece na página inicial.
- [ ] Um texto longo mostra o corte com o formulário de cadastro. Depois de cadastrar, o texto abre inteiro.
- [ ] Um editor convidado recebe o e-mail, cria a senha e entra vendo só "Textos do artigo".
- [ ] `/sitemap.xml` abre e lista os artigos.
- [ ] O botão de modo claro e escuro, no topo, funciona e a escolha continua depois de recarregar.
- [ ] Se usar o passo 11: o e-mail de teste chega (olhe também o spam) e o link de descadastro funciona.
- [ ] Remover o artigo de teste pelo admin (só o dono remove).

## Quando algo dá errado

| Sintoma | O que verificar |
|---|---|
| O site abre, mas dá erro ao entrar nas páginas | Falta `DATABASE_URL` ou as tabelas não foram criadas (passo 5). |
| O código de acesso não chega | `RESEND_API_KEY` e `MAIL_FROM` na Vercel; o domínio precisa estar verificado no Resend. Olhe também a caixa de spam. |
| "Acesso bloqueado por pouco tempo" | Houve 5 tentativas erradas em 15 minutos. Espere ou use "Esqueci minha senha". |
| O envio de imagem falha | O Blob não está conectado ou faltou o Redeploy (passo 4) ou a imagem passa de 4 MB. |
| O link de primeiro acesso diz que venceu | Rode de novo `npm run owner:invite -- seuemail` (só funciona enquanto não existir um dono). |
| Login volta para a tela inicial sem entrar | `BETTER_AUTH_URL` precisa ser exatamente o endereço que você usa no navegador, com `https://` e sem barra no fim. Depois de mudar, faça Redeploy. |
| O formulário de leitores diz que não confirmou que você é uma pessoa | Chaves do Turnstile erradas, ou o domínio não está na lista do widget. |

Para ver o que aconteceu de errado: na Vercel, abra **Logs** (ou **Deployments > o deploy > Functions**). As mensagens de erro do servidor aparecem lá.

## Atualizar o site no futuro

Quando houver uma versão nova, copie os arquivos por cima da pasta do projeto e, no GitHub Desktop, clique em **Commit** e depois em **Push origin**. A Vercel publica sozinha. Se o banco mudou, rode de novo `npm run db:migrate` (passo 5). Artigos, leitores e textos ficam no banco e não são afetados.

## Cópia de segurança

O Neon guarda o histórico recente automaticamente. Para uma cópia sua, no painel do Neon use **Branches > Create branch** de tempos em tempos, e exporte a planilha dos leitores pelo Google.
