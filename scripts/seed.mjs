import './load-env.mjs';
// Dados essenciais (temas, tipos e configurações padrão). Com --demo, cria também artigos de exemplo.
import pg from 'pg';
import fs from 'node:fs';

if (!process.env.DATABASE_URL) { console.error('Falta DATABASE_URL (coloque no arquivo .env.local).'); process.exit(1); }
const demo = process.argv.includes('--demo');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const THEMES = [['filosofia', 'Filosofia', '#6f755a'], ['teologia', 'Teologia', '#285d5c'], ['musica', 'Música', '#111111'], ['cinema', 'Cinema', '#a33332'], ['cultura', 'Cultura', '#d5ad3b']];
const TYPES = ['Artigo', 'Ensaio', 'Tradução', 'Resenha', 'Entrevista', 'Crônica'];
const slugify = s => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

try {
  for (const [i, [slug, name, color]] of THEMES.entries())
    await pool.query('insert into app_theme (slug,name,color,position) values ($1,$2,$3,$4) on conflict (slug) do nothing', [slug, name, color, i]);
  for (const [i, n] of TYPES.entries())
    await pool.query('insert into app_type (name,position) values ($1,$2) on conflict (name) do nothing', [n, i]);
  const defaults = {
    subscribe: { short: 200, long: 800, cut: 35, waReq: false },
    contact: { href: 'mailto:baruccello@gmail.com' },
    about: { team: '' },
    texts: {}
  };
  for (const [k, v] of Object.entries(defaults))
    await pool.query('insert into app_setting (key,value) values ($1,$2) on conflict (key) do nothing', [k, JSON.stringify(v)]);
  console.log('Dados essenciais prontos.');

  if (demo) {
    const data = JSON.parse(fs.readFileSync(new URL('./demo-data.json', import.meta.url), 'utf8'));
    const body = [
      '<p>Este é um texto de exemplo, criado para mostrar como o artigo aparece no site. Troque por um texto de verdade no admin ou apague este artigo.</p>',
      '<p>O Ponto de Contato reúne ensaios sobre filosofia, teologia, música, cinema e cultura. Cada texto é assinado, tem notas de rodapé e leituras sugeridas quando necessário.</p>',
      '<p>Quando o texto passa do limite de palavras definido nas configurações, a leitura é interrompida até o leitor deixar o e-mail. Para ver isso, publique um artigo longo.</p>'
    ].join('');
    await pool.query("delete from app_article where created_by = 'demo'");
    let n = 0;
    for (const [theme, t] of Object.entries(data.themes)) {
      for (const [i, [title, synopsis, , type]] of t.items.entries()) {
        n++;
        await pool.query(
          `insert into app_article (slug,theme,type,title,synopsis,body_html,cover_url,authors,status,published_at,created_by)
           values ($1,$2,$3,$4,$5,$6,$7,$8,'publicado', now() - ($9 || ' days')::interval,'demo') on conflict (slug) do nothing`,
          [slugify(title), theme, type || 'Artigo', title, synopsis, body, `/art/${t.key}${i + 1}.webp`,
            JSON.stringify([{ name: 'Nome do autor (exemplo)', role: 'autor', bio: 'Texto de exemplo para a apresentação do autor.' }]), String(n + 1)]);
      }
    }
    const qemant = [
      `<p>A partir do século 19, alguns antropólogos ingleses descobriram, na Etiópia, um povo chamado Qemant.<button type="button" class="fn" data-nid="n1">1</button> Possivelmente descendentes de judeus que se estabeleceram na região após o dilúvio e afirmavam ser descendentes de um dos netos de Noé.</p>`,
      `<p>Suas crenças religiosas foram descritas como proto-hebraicas. Eles seguem uma forma de leis alimentares, semelhante às do Antigo Testamento (<em>kashrut</em>), observam o sábado e cultuam um Deus em forma humana ao qual chamam de Yïdära.</p>`,
      `<p>Seus costumes são ainda mais interessantes: fazem suas preces voltados para o Oriente, em <mark class="grifo">bosques sagrados, que são para eles o encontro do céu e da terra</mark> (como em Gn 21:33).<button type="button" class="fn" data-nid="n2">2</button></p>`,
      `<p>Vale dizer que, após anos de assimilação cultural, não tiveram dificuldade em aceitar o cristianismo etíope, e hoje praticamente 99% se considera cristã.<button type="button" class="fn" data-nid="n3">3</button></p>`
    ].join('');
    await pool.query(
      `insert into app_article (slug,theme,type,title,synopsis,body_html,notes,refs,cover_url,cover_focus,color,authors,status,published_at,created_by)
       values ($1,'teologia','Artigo',$2,$3,$4,$5,$6,'/art/qemant.webp','66% 50%','#535e33','[]','publicado', now(),'demo') on conflict (slug) do nothing`,
      ['o-povo-qemant', 'O povo Qemant: proto-judaísmo no coração da África?', 'Sábado, leis alimentares e preces em bosques sagrados na Etiópia.', qemant,
        JSON.stringify({ n1: 'Sobre o grupo, ver Frederick C. Gamst, <em>The Qemant: A Pagan-Hebraic Peasantry of Ethiopia</em> (1969).', n2: 'Em Gênesis 21:33, Abraão planta uma árvore em Berseba e ali invoca o nome do Senhor.', n3: 'Estimativa de um levantamento sociolinguístico da SIL (Leyew, 2002).' }),
        JSON.stringify(['GAMST, Frederick C. <em>The Qemant: A Pagan-Hebraic Peasantry of Ethiopia</em>. Nova York: Holt, Rinehart and Winston, 1969.'])]);
    console.log('Artigos de exemplo criados (marcados como demonstração).');
  }
} finally { await pool.end(); }
