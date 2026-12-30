# Ponto de Contato

Site da publicação independente de ensaios sobre filosofia, teologia, música, cinema e cultura, com painel de redação (admin) incluído.

Para publicar o site, siga o arquivo **PASSO-A-PASSO-VERCEL.md**.

## O que tem aqui

- **Site público** com páginas reais para buscadores: início, temas, artigos, Sobre e Privacidade, `sitemap.xml` e `robots.txt`.
- **Modo claro e escuro**: botão no topo. A escolha fica guardada no aparelho de cada leitor.
- **Cadastro de leitores** (e-mail, WhatsApp opcional e consentimento). Textos longos são cortados no servidor até o leitor se cadastrar. Buscadores recebem o texto inteiro, com a marcação de conteúdo de acesso restrito.
- **Admin em `/admin`** com login por senha mais código enviado por e-mail, três papéis (dono, desenvolvedor, editor), editor de artigos com imagens, notas de rodapé e histórico, textos editáveis do site, cadastro de leitores, equipe por convite e perfil.
- **Planilha do Google** opcional: cada cadastro vira uma linha.

## Tecnologias

Next.js 16 (App Router) com React 19, TypeScript, Better Auth (login), PostgreSQL (Neon) via `pg`, Vercel Blob (imagens), Resend (e-mails), Cloudflare Turnstile (anti-robô).

## Pastas

| Pasta | Conteúdo |
|---|---|
| `src/app` | Páginas e rotas de API. `(site)` é o site público, `admin` é o painel, `api` são as rotas |
| `src/components` | Peças do site (cabeçalho, cards, efeitos, formulário de leitores) |
| `src/admin-legacy/admin.js` | Código do painel (vem do protótipo aprovado, ligado à API) |
| `src/lib` | Banco, login, textos, regras de corte, planilha, envio de imagem |
| `db/schema.sql` | Tabelas do site |
| `scripts` | `migrate`, `seed`, `owner-invite` |
| `docs/ESPECIFICACAO-DO-ADMIN.md` | Especificação do admin |

## Comandos

```
npm install            instala as dependências
npm run db:migrate     cria/atualiza as tabelas (pode rodar quantas vezes quiser)
npm run db:seed        cria temas, tipos e textos padrão
npm run db:seed-demo   cria artigos de exemplo (opcional)
npm run owner:invite -- email   link de primeiro acesso do dono
npm run dev            roda no seu computador em http://localhost:3000
npm run build          gera a versão de produção
```

As variáveis de ambiente estão descritas em `.env.example`. Para testar no computador, copie esse arquivo para `.env.local` e preencha. Sem `RESEND_API_KEY`, em desenvolvimento os e-mails (incluindo o código de acesso) aparecem no terminal.

## Segurança, em resumo

- Não existe cadastro aberto. O dono é criado por um link de uso único gerado por `owner:invite`. Os demais entram por convite de 7 dias.
- Senha com no mínimo 10 caracteres, código por e-mail a cada entrada (ou a cada 30 dias em dispositivo marcado como confiável), limite de tentativas no login, no código e na recuperação de senha.
- Cada rota do admin confere o papel no servidor. Só o dono remove e restaura artigos, vê leitores e convida pessoas.
- O texto dos artigos é limpo no servidor (lista de tags permitidas) antes de ser salvo.
- Cabeçalhos de segurança básicos em `next.config.ts`. O formulário de leitores tem campo-armadilha, limite por IP e Turnstile.

## Avisos conhecidos

- A biblioteca de leitura de HTML (`cheerio`) tem avisos de lentidão com documentos muito aninhados. Só quem está logado no admin consegue enviar HTML, e o servidor recusa textos acima de 600 mil caracteres.
- Texto da política de privacidade e consentimento do formulário são modelos: precisam de revisão jurídica antes de ir ao ar.

### Atualização do acervo

Antes de servir esta versão, rode `npm run db:migrate` no banco da instalação.
A migração calcula o tempo de leitura e o texto pesquisável dos artigos existentes.
O PostgreSQL mantém os dois campos atualizados quando o corpo muda. Se a extensão
`pg_trgm` já estiver instalada, a migração também cria um índice para buscas por trecho.

### Verificação editorial local

Com um banco exclusivo de teste, rode a migração, carregue os dados de demonstração
e inicie o site. O teste cria e publica um artigo e cadastra um leitor nesse banco.
Use uma conta editorial de teste com login por senha, Python com Playwright e Chromium.
Defina `PDC_TEST_URL` (localhost), `PDC_TEST_EMAIL` e `PDC_TEST_PASSWORD` e execute
`python tests/editorial.py`. O caminho do navegador pode ser informado em `CHROMIUM_PATH`.
