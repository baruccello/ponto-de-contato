import { cleanPaste, curly, fixElement, fixText, reviewElement } from './texto.js';
/* Admin do Ponto de Contato. Portado do protótipo aprovado: mesma tela e mesmo comportamento,
   com os dados vindo da API (/api/admin/*) e do login (/api/auth/*). */
export function mountAdmin(env0) {
  const env = Object.assign({ start: 'login', token: '' }, env0 || {});
  const cleanups = [];
  const $ = s => document.querySelector(s);
  const adminEl = document.createElement('div');
  adminEl.className = 'admin'; adminEl.id = 'admin';
  document.body.appendChild(adminEl); document.body.classList.add('in-admin');
  cleanups.push(() => { adminEl.remove(); document.body.classList.remove('in-admin'); });

  const THEMES = {}, TCOL = {}, TYPES = [], TXV = {}, ABOUT = { team: '' };
  const SUBCFG = { short: 200, long: 800, cut: 35, waReq: false };
  let CONTACT = '', AUDIO_DIRECT = false;
  const WPM = 200;
  const fold = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const wordsIn = html => (String(html).replace(/<figure[\s\S]*?<\/figure>/gi, ' ').replace(/<[^>]+>/g, ' ').match(/\S+/g) || []).length;
  const readMin = html => Math.max(1, Math.round(wordsIn(html) / WPM));
  const hexToRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const inkFor = rgb => ratio(rgb, [255, 255, 255]) >= ratio(rgb, [17, 17, 17]) ? '#ffffff' : '#111111';
  const initial = name => (String(name || '').match(/\p{L}/u) || ['?'])[0].toUpperCase();
  const RT = k => (TXV[k] != null ? TXV[k] : ((env.defsAll || []).find(d => d.id === k) || { def: '' }).def);
  const RTX = {};
  const fig = (o) => `<figure class="fig fig-${o.kind}${o.wide ? ' wide' : ''}${o.side === 'left' ? ' left' : ''}">
    <div class="fig-card"${o.min ? ` tabindex="0" role="group" aria-label="Imagem com rolagem lateral: ${o.alt}"` : ''}><div class="fig-scroll"><img src="${o.src}" alt="${o.alt}" loading="lazy"${o.min ? ` style="--min:${o.min}px"` : ''}></div></div>
    <figcaption>${o.caption ? `<span class="cap">${o.caption}</span> ` : ''}<span class="credit">${o.credit}</span></figcaption></figure>`;
  const figRow = items => `<div class="fig-row">${items.map(o => fig({ ...o, kind: 'cell' })).join('')}</div>`;

  /* ---------- rede ---------- */
  const api = async (path, opts = {}) => {
    const o = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
    if (opts.json !== undefined) { o.headers['content-type'] = 'application/json'; o.body = JSON.stringify(opts.json); }
    if (opts.form) o.body = opts.form;
    let res;
    try { res = await fetch(path, o); } catch (e) { const er = new Error('Sem conexão. Confira a internet e tente de novo.'); er.status = 0; throw er; }
    let data = {}; try { data = await res.json(); } catch (e) { /* sem corpo */ }
    if (res.status === 413) { const er = new Error('O arquivo é grande demais. Reduza e tente de novo.'); er.status = 413; throw er; }
    if (!res.ok) { const er = new Error(data.error || data.message || 'Algo deu errado. Tente de novo.'); er.status = res.status; er.data = data; throw er; }
    return data;
  };
  const aapi = (p, opts) => api('/api/admin/' + p, opts);
  /* A Vercel aceita no máximo 4,5 MB por envio: imagens grandes são reduzidas aqui antes de subir. */
  const shrink = file => new Promise(res => {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type) || file.size < 1.5 * 1024 * 1024) return res(file);
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => {
      const k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const png = file.type === 'image/png';
      c.toBlob(b => { URL.revokeObjectURL(u); res(b && b.size < file.size ? new File([b], file.name.replace(/\.\w+$/, png ? '.png' : '.webp'), { type: b.type }) : file); }, png ? 'image/png' : 'image/webp', 0.86);
    };
    im.onerror = () => { URL.revokeObjectURL(u); res(file); };
    im.src = u;
  });
  const uploadFile = async (file, kind) => {
    const small = await shrink(file);
    if (small.size > 4 * 1024 * 1024) throw new Error('A imagem passa de 4 MB. Reduza o tamanho e tente de novo.');
    const form = new FormData(); form.append('file', small); if (kind) form.append('kind', kind);
    return (await aapi('upload', { method: 'POST', form })).url;
  };
  /* ----- narração ----- */
  const CUT_NAMES = [['', 'Automático'], ['tl', 'Em cima, à esquerda'], ['tr', 'Em cima, à direita'], ['bl', 'Embaixo, à esquerda'], ['br', 'Embaixo, à direita']];
  const CUT_ICON = { '': 'none', tl: 'polygon(30% 0,100% 0,100% 100%,0 100%,0 42%)', tr: 'polygon(0 0,70% 0,100% 42%,100% 100%,0 100%)', bl: 'polygon(0 0,100% 0,100% 100%,30% 100%,0 58%)', br: 'polygon(0 0,100% 0,100% 58%,70% 100%,0 100%)' };
  const audioSeconds = file => new Promise(res => {
    const a = new Audio(), u = URL.createObjectURL(file), end = v => { URL.revokeObjectURL(u); res(v); };
    a.preload = 'metadata'; a.onloadedmetadata = () => end(isFinite(a.duration) ? Math.round(a.duration) : 0); a.onerror = () => end(0); a.src = u;
  });
  async function uploadAudio(file, onProgress) {
    const ext = /\.mp3$/i.test(file.name) ? 'mp3' : /\.m4a$/i.test(file.name) ? 'm4a' : '';
    if (!ext) throw new Error('Envie um arquivo MP3 ou M4A.');
    if (file.size > 100 * 1024 * 1024) throw new Error('O áudio passa de 100 MB. Exporte em MP3 com uma taxa menor (192 ou 128 kbps).');
    // o MP3 não passa de 320 kbps; o M4A pode passar (sem perdas), então é conferido pela duração
    if (ext === 'm4a') {
      const secs = await audioSeconds(file);
      if (!secs) throw new Error('Este navegador não consegue tocar o arquivo, e muitos leitores também não conseguiriam. Exporte em MP3.');
      if (secs > 30 && file.size * 8 / secs > 340000) throw new Error('O áudio está acima de 320 kbps. Exporte em MP3 de até 320 kbps.');
    }
    if (!AUDIO_DIRECT) { const form = new FormData(); form.append('file', file); return (await aapi('audio', { method: 'POST', form })).url; }
    const { uploadPresigned } = await import('@vercel/blob/client');
    const id = [...crypto.getRandomValues(new Uint8Array(8))].map(n => n.toString(16).padStart(2, '0')).join('');
    const blob = await uploadPresigned(`pdc/audio/${id}.${ext}`, file, { access: 'public', handleUploadUrl: '/api/admin/audio', contentType: ext === 'mp3' ? 'audio/mpeg' : 'audio/mp4', onUploadProgress: p => onProgress(Math.round(p.percentage)) });
    return blob.url;
  }
  function applyBoot(d) {
    A.user = { id: d.user.id, name: d.user.name, role: d.user.role };
    A.email = d.user.email; A.bio = d.user.bio || ''; A.photo = d.user.photo || ''; A.photoCredit = d.user.photoCredit || '';
    Object.keys(THEMES).forEach(k => { delete THEMES[k]; delete TCOL[k]; });
    d.themes.forEach(t => { THEMES[t.slug] = { name: t.name }; TCOL[t.slug] = t.color; });
    TYPES.length = 0; TYPES.push(...d.types);
    TX.length = 0; TX.push(...d.defs.map(x => ({ k: x.id, g: x.g, l: x.l, def: x.def, m: x.m })));
    Object.keys(TXV).forEach(k => delete TXV[k]); Object.assign(TXV, d.values);
    Object.assign(SUBCFG, d.sub); CONTACT = d.contact || ''; ABOUT.team = (d.about && d.about.team) || ''; AUDIO_DIRECT = !!d.audioDirect;
    env.defsAll = d.defs;
  }

  /* ---------- Admin (protótipo simulado, etapa 1: entrada) ---------- */

  const ADMIN_USERS = {};
  const A = { step: env.start || 'login', email: '', user: null, note: '', photo: '', bio: '', photoCredit: '', token: env.token || '' };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const maskMail = m => m.replace(/^(.).*?(@.*)$/, '$1•••$2');
  const logoSrc = () => '/brand/logo.svg';
  const field = (id, label, type, extra = '') => `<div class="a-field"><label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" ${extra}><p class="a-err" id="${id}-err" role="alert"></p></div>`;
  const pwField = (id, label, ac) => `<div class="a-field"><label for="${id}">${label}</label><div class="a-pw"><input id="${id}" name="${id}" type="password" autocomplete="${ac}" spellcheck="false"><button type="button" class="a-show" data-show="${id}" aria-pressed="false">Mostrar</button></div><p class="a-err" id="${id}-err" role="alert"></p></div>`;
  const screens = {
    login: () => `<h1>Entrar</h1><p class="a-sub">Acesso restrito à equipe da redação.</p>
      ${A.note ? `<p class="a-note" role="status">${A.note}</p>` : ''}
      <form data-form="login" novalidate>
        ${field('email', 'E-mail', 'email', 'autocomplete="username" inputmode="email" spellcheck="false"')}
        ${pwField('senha', 'Senha', 'current-password')}
        <p class="a-err a-form-err" id="form-err" role="alert"></p>
        <button class="a-btn" type="submit">Entrar</button>
      </form>
      <p class="a-links"><button type="button" class="a-link" data-go="esqueci">Esqueci minha senha</button></p>`,
    codigo: () => `<h1>Confirme que é você</h1><p class="a-sub">Enviamos um código de 6 dígitos para <strong>${esc(maskMail(A.email))}</strong>. Ele vale por 5 minutos.</p>
      <form data-form="codigo" novalidate>
        <div class="a-field"><label for="codigo">Código</label><input id="codigo" class="a-code" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" aria-describedby="codigo-err"><p class="a-err" id="codigo-err" role="alert"></p></div>
        <label class="a-check"><input type="checkbox" id="confiar"> Confiar neste dispositivo por 30 dias</label>
        <button class="a-btn" type="submit">Confirmar</button>
      </form>
      <p class="a-links"><button type="button" class="a-link" id="reenviar" data-resend>Reenviar código</button><button type="button" class="a-link" data-go="login">Voltar</button></p>`,
    esqueci: () => `<h1>Esqueci minha senha</h1><p class="a-sub">Informe o e-mail da sua conta. Se ele estiver cadastrado, enviamos um link para criar uma nova senha.</p>
      <form data-form="esqueci" novalidate>
        ${field('email', 'E-mail', 'email', 'autocomplete="username" inputmode="email" spellcheck="false"')}
        <button class="a-btn" type="submit">Enviar link</button>
      </form>
      <p class="a-links"><button type="button" class="a-link" data-go="login">Voltar para entrar</button></p>`,
    enviado: () => `<h1>Verifique seu e-mail</h1><p class="a-sub">Se o e-mail estiver cadastrado, enviamos um link para criar uma nova senha. O link vale por 1 hora.</p>
      <p class="a-links"><button type="button" class="a-link" data-go="login">Voltar para entrar</button></p>`,
    redefinir: () => `<h1>Criar nova senha</h1><p class="a-sub">Use pelo menos 10 caracteres.</p>
      <form data-form="redefinir" novalidate>
        ${pwField('nova', 'Nova senha', 'new-password')}
        ${pwField('conf', 'Repita a nova senha', 'new-password')}
        <button class="a-btn" type="submit">Salvar senha</button>
      </form>`,
    convite: () => `<h1>Bem-vindo à redação</h1><p class="a-sub">Crie sua senha e sua biografia. Essas informações aparecem nos artigos que você assinar, e você pode editá-las depois.</p>
      <form data-form="convite" novalidate>
        ${pwField('nova', 'Senha', 'new-password')}
        ${pwField('conf', 'Repita a senha', 'new-password')}
        ${field('nome', 'Nome como aparece nos artigos', 'text', 'autocomplete="name"')}
        <div class="a-field"><p class="a-hint">Você poderá enviar sua foto depois, em "Meu perfil".</p></div>
        <div class="a-field"><label for="bio">Crie sua biografia</label><textarea id="bio" rows="4" maxlength="400" aria-describedby="bio-n"></textarea><p class="a-hint" id="bio-n"><span id="bio-c">0</span>/400 caracteres. Duas ou três frases bastam.</p><p class="a-err" id="bio-err" role="alert"></p></div>
        <button class="a-btn" type="submit">Concluir e entrar</button>
      </form>`,
    vencido: () => `<h1>Este convite venceu</h1><p class="a-sub">Os convites valem por 7 dias. Peça um novo ao dono do site.</p><p class="a-links"><button type="button" class="a-link" data-go="login">Ir para entrar</button></p>`,
    bloqueado: () => `<h1>Acesso bloqueado por pouco tempo</h1><p class="a-sub">Houve muitas tentativas com senha incorreta. Por segurança, tente de novo em 15 minutos, ou use "Esqueci minha senha".</p><p class="a-links"><button type="button" class="a-link" data-go="esqueci">Esqueci minha senha</button></p>`,
    painel: () => `<h1>Painel</h1><p class="a-sub">Você entrou como <strong>${esc(A.user.role)}</strong> (${esc(A.user.name)}).</p>
      <p class="a-note">Próxima etapa do admin: lista de artigos e editor.</p>
      <p class="a-links"><button type="button" class="a-link" data-go="sair">Sair</button><a class="a-link" href="/">Ver o site</a></p>`
  };
  const wide = new Set(['convite']);
  function paintAdmin() {
    if (A.step === 'painel') { paintPanel(); return; }
    const demo = `<aside class="a-demo" aria-label="Ferramentas do protótipo"><strong>Protótipo</strong>
      <span>Contas de teste, senha <code>exemplo123</code>:</span>
      ${Object.entries(ADMIN_USERS).map(([m, u]) => `<button type="button" data-fill="${m}">${u.role}</button>`).join('')}
      <span class="a-sep"></span><span>Código: <code>123456</code></span>
      <span class="a-sep"></span><span>Ver:</span>
      <button type="button" data-go="convite">Primeiro acesso</button><button type="button" data-go="redefinir">Nova senha</button><button type="button" data-go="vencido">Convite vencido</button><button type="button" data-go="bloqueado">Bloqueio</button><button type="button" data-expired>Sessão expirada</button></aside>`;
    adminEl.innerHTML = `${A.step === 'painel' || !A.demo ? '' : demo}
      <div class="a-wrap"><div class="a-box${wide.has(A.step) ? ' wide' : ''}">
        <a class="a-logo" href="/" aria-label="Ponto de Contato, ver o site"><img src="${logoSrc()}" alt="" width="150"></a>
        <p class="a-tag">Redação</p>
        <div class="a-screen" id="a-screen" tabindex="-1">${screens[A.step]()}</div>
      </div><p class="a-foot">Acesso restrito à equipe. Se você não deveria estar aqui, <a href="/">volte ao site</a>.</p></div>`;
    A.note = '';
    const first = adminEl.querySelector('input:not([type=file]):not([type=checkbox]), textarea');
    if (first) first.focus({ preventScroll: true }); else $('#a-screen').focus({ preventScroll: true });
    adminEl.scrollTop = 0;
  }
  function adminGo(step, note) { A.step = step; if (note) A.note = note; paintAdmin(); const box = adminEl.querySelector('.a-box, .p-content'); if (box && box.animate) box.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' }); }
  const setErr = (id, msg) => { const e = adminEl.querySelector('#' + id); if (e) e.textContent = msg || ''; const inp = adminEl.querySelector('#' + id.replace(/-err$/, '')); if (inp && inp.tagName !== 'P') inp.setAttribute('aria-invalid', msg ? 'true' : 'false'); };
  const mailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  let busy = false;
  async function enterPanel() {
    const d = await aapi('me'); applyBoot(d);
    await Promise.all([loadList(), loadMembers()]);
    A.step = 'painel'; P.view = 'todos'; P.page = 'lista'; P.drawer = false; paintAdmin();
  }
  adminEl.addEventListener('submit', async e => {
    const kind = e.target.dataset.form; if (!kind) return;
    e.preventDefault(); if (busy) return;
    const v = id => (adminEl.querySelector('#' + id) || {}).value || '';
    const btn = e.target.querySelector('button[type=submit]');
    const lock = on => { busy = on; if (btn) btn.disabled = on; };
    if (kind === 'login') {
      const em = v('email').trim().toLowerCase(), pw = v('senha');
      setErr('email-err', mailOk(em) ? '' : 'Informe um e-mail válido.'); setErr('senha-err', pw ? '' : 'Informe a senha.'); setErr('form-err', '');
      if (!mailOk(em) || !pw) return;
      lock(true);
      try {
        const r = await api('/api/auth/sign-in/email', { method: 'POST', json: { email: em, password: pw } });
        A.email = em;
        if (r.twoFactorRedirect) { await api('/api/auth/two-factor/send-otp', { method: 'POST', json: {} }); lock(false); adminGo('codigo'); }
        else { await enterPanel(); lock(false); }
      } catch (err) { lock(false); if (err.status === 429) adminGo('bloqueado'); else setErr('form-err', 'E-mail ou senha incorretos.'); }
    } else if (kind === 'codigo') {
      const code = v('codigo').trim();
      if (!/^\d{6}$/.test(code)) { setErr('codigo-err', 'Digite os 6 números do código.'); return; }
      lock(true);
      try { await api('/api/auth/two-factor/verify-otp', { method: 'POST', json: { code, trustDevice: !!adminEl.querySelector('#confiar').checked } }); await enterPanel(); lock(false); }
      catch (err) { lock(false); setErr('codigo-err', err.status === 429 ? 'Muitas tentativas. Aguarde alguns minutos e entre de novo.' : 'Código incorreto ou vencido. Confira o e-mail e tente de novo.'); }
    } else if (kind === 'esqueci') {
      const em = v('email').trim().toLowerCase();
      if (!mailOk(em)) { setErr('email-err', 'Informe um e-mail válido.'); return; }
      lock(true);
      try { await api('/api/auth/request-password-reset', { method: 'POST', json: { email: em, redirectTo: location.origin + '/admin/redefinir' } }); } catch (err) { /* a resposta é sempre a mesma, para não revelar quem tem conta */ }
      lock(false); adminGo('enviado');
    } else if (kind === 'redefinir' || kind === 'convite') {
      const n = v('nova'), c = v('conf'); let ok = true;
      if (n.length < 10) { setErr('nova-err', 'Use pelo menos 10 caracteres.'); ok = false; } else setErr('nova-err', '');
      if (c !== n) { setErr('conf-err', 'As senhas não são iguais.'); ok = false; } else setErr('conf-err', '');
      if (kind === 'convite') { if (!v('nome').trim()) { setErr('nome-err', 'Informe seu nome.'); ok = false; } else setErr('nome-err', ''); if (!v('bio').trim()) { setErr('bio-err', 'Escreva sua biografia.'); ok = false; } else setErr('bio-err', ''); }
      if (!ok) return;
      lock(true);
      try {
        if (kind === 'redefinir') { await api('/api/auth/reset-password', { method: 'POST', json: { newPassword: n, token: A.token } }); lock(false); history.replaceState(null, '', '/admin'); adminGo('login', 'Senha atualizada. Entre com a nova senha.'); }
        else { await aapi('invite/' + encodeURIComponent(A.token) + '/accept', { method: 'POST', json: { password: n, name: v('nome').trim(), bio: v('bio').trim() } }); lock(false); history.replaceState(null, '', '/admin'); adminGo('login', 'Acesso criado. Entre com o seu e-mail e a senha que você escolheu.'); }
      } catch (err) {
        lock(false);
        if (err.status === 410) adminGo('vencido');
        else setErr(kind === 'convite' ? 'bio-err' : 'nova-err', kind === 'redefinir' ? 'Este link venceu ou já foi usado. Peça um novo em "Esqueci minha senha".' : err.message);
      }
    }
  });
  adminEl.addEventListener('click', e => {
    const b = e.target.closest('button, a'); if (!b) return;
    if (b.dataset.go) { if (b.dataset.go === 'sair') { api('/api/auth/sign-out', { method: 'POST', json: {} }).catch(() => {}).then(() => { A.user = null; P.view = 'todos'; P.page = 'lista'; P.drawer = false; P.pw = false; P.team = undefined; adminGo('login', 'Você saiu da sua conta.'); }); } else adminGo(b.dataset.go); }
    else if (b.dataset.fill) { /* sem contas de teste na versão real */ }
    else if (b.dataset.show) { const i = adminEl.querySelector('#' + b.dataset.show), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Ocultar' : 'Mostrar'; b.setAttribute('aria-pressed', on); }
    else if (b.dataset.expired !== undefined) { /* só no protótipo */ }
    else if (b.dataset.resend !== undefined) {
      let s = 30; b.disabled = true; b.textContent = `Código reenviado. Aguarde ${s}s`;
      api('/api/auth/two-factor/send-otp', { method: 'POST', json: {} }).catch(() => { setErr('codigo-err', 'Não foi possível reenviar agora. Aguarde um minuto.'); });
      const t = setInterval(() => { s--; if (!b.isConnected) return clearInterval(t); if (s <= 0) { clearInterval(t); b.disabled = false; b.textContent = 'Reenviar código'; } else b.textContent = `Código reenviado. Aguarde ${s}s`; }, 1000);
    }
  });
  adminEl.addEventListener('input', e => {
    if (e.target.id === 'bio') adminEl.querySelector('#bio-c').textContent = e.target.value.length;
    if (e.target.id === 'codigo') e.target.value = e.target.value.replace(/\D/g, '');
  });


  /* ---------- Admin: painel e lista de artigos (etapa 2, simulada) ---------- */


  const fmtDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '').replace(/ de /g, ' ') : 'Data a definir';
  let PA = [];
  const loadList = async () => { const d = await aapi('articles'); PA = d.items.map(x => Object.assign({}, x, { aslug: x.slug, slug: x.theme })); };
  let MEMBERS = [];
  const loadMembers = async () => { MEMBERS = (await aapi('members')).members; };
  const P = { view: 'todos', q: '', tipo: '', autor: '', sort: 'recentes', drawer: false, toast: null, confirm: null, page: 'lista' };
  const isOwner = () => A.user && A.user.role === 'Dono';
  const canConfig = () => !!A.user; // editor vê só os textos do artigo; dono e desenvolvedor veem tudo o que seu papel permite
  const fullConfig = () => A.user && A.user.role !== 'Editor';
  const authorNames = a => (a.authors || []).map(p => p.name);
  const viewTitle = () => ({ todos: 'Todos os artigos', rascunho: 'Rascunhos', publicado: 'Publicados', removido: 'Removidos' }[P.view] || (THEMES[P.view.replace('tema:', '')] || {}).name || '');
  const filtered = () => {
    const q = fold(P.q);
    let list = PA.filter(a => {
      if (a.status === 'removido') return P.view === 'removido' && isOwner();
      if (P.view === 'rascunho') return a.status === 'rascunho';
      if (P.view === 'publicado') return a.status === 'publicado';
      if (P.view.startsWith('tema:')) return a.slug === P.view.slice(5);
      return P.view === 'todos';
    });
    if (q) list = list.filter(a => fold(a.title + ' ' + a.synopsis).includes(q));
    if (P.tipo) list = list.filter(a => a.type === P.tipo);
    if (P.autor) list = list.filter(a => P.autor === '__none' ? !authorNames(a).length : authorNames(a).includes(P.autor));
    const key = a => a.home ? '9999' : (a.date || '0000');
    if (P.sort === 'titulo') list.sort((x, y) => x.title.localeCompare(y.title, 'pt-BR'));
    else list.sort((x, y) => (key(y) > key(x) ? 1 : -1) * (P.sort === 'antigos' ? -1 : 1));
    return list;
  };
  const navItem = (view, label, dot, count) => `<button type="button" class="p-nav${P.view === view && P.page === 'lista' ? ' on' : ''}" data-view="${view}">${dot ? `<i class="p-dot" style="background:${dot}"></i>` : ''}<span>${label}</span>${count !== undefined ? `<em>${count}</em>` : ''}</button>`;
  const rowHtml = a => {
    const by = authorNames(a)[0], th = THEMES[a.slug];
    const thumb = a.image ? `<img src="${a.image}" alt="" loading="lazy">` : `<span class="p-ph" style="background:${TCOL[a.slug]}"></span>`;
    const tag = a.status === 'rascunho' ? '<span class="p-state draft">Rascunho</span>' : a.status === 'removido' ? '<span class="p-state gone">Removido</span>' : '<span class="p-state">Publicado</span>';
    const acts = a.status === 'removido'
      ? `<button type="button" class="p-act" data-restore="${a.id}">Restaurar</button>`
      : `<button type="button" class="p-act" data-edit="${a.id}">Editar</button>${isOwner() ? `<button type="button" class="p-act danger" data-remove="${a.id}">Remover</button>` : ''}`;
    return `<li class="p-row"><div class="p-thumb">${thumb}</div>
      <div class="p-main"><h3>${esc(a.title)}</h3><p class="p-syn">${esc(a.synopsis)}</p>
        <p class="p-meta"><span class="pill">${a.type}</span><span class="pill"><i class="p-dot" style="background:${TCOL[a.slug]}"></i>${th.name}</span><span class="p-by">${by ? 'Por: ' + esc(by) : 'Autoria a definir'}</span></p></div>
      <div class="p-side">${tag}<span class="p-date">${fmtDate(a.date)}</span>${a.home ? '<span class="p-home">Na página inicial</span>' : ''}</div>
      <div class="p-acts">${acts}</div></li>`;
  };
  function placeholder(title, text) { return `<div class="p-empty"><h2>${title}</h2><p>${text}</p><button type="button" class="p-act" data-view="${P.view}">Voltar para os artigos</button></div>`; }
  function paintPanel() {
    if (P.page === 'editor' && E) { paintEditor(); return; }
    const counts = { todos: PA.filter(a => a.status !== 'removido').length, rascunho: PA.filter(a => a.status === 'rascunho').length, publicado: PA.filter(a => a.status === 'publicado').length, removido: PA.filter(a => a.status === 'removido').length };
    const authorMap = {}; PA.forEach(a => (a.authors || []).forEach(p => { if (!authorMap[p.name] || p.photo) authorMap[p.name] = p; })); MEMBERS.forEach(m => { if (!authorMap[m.name]) authorMap[m.name] = m; }); const authors = Object.values(authorMap);
    const list = filtered();
    let main;
    if (P.page === 'novo') main = placeholder('Novo artigo', 'O editor de artigos é a próxima etapa do admin.');
    else if (P.page === 'editar') main = placeholder('Editar artigo', 'O editor de artigos é a próxima etapa do admin.');
    else if (P.page === 'config') main = configHtml();
    else if (P.page === 'perfil') main = perfilHtml();
    else main = `<div class="p-head"><h2>${viewTitle()}</h2><span class="p-count">${list.length} ${list.length === 1 ? 'artigo' : 'artigos'}</span></div>
      <div class="p-filters">
        <label class="sr" for="f-tipo">Tipo</label><select id="f-tipo"><option value="">Todos os tipos</option>${TYPES.map(t => `<option${P.tipo === t ? ' selected' : ''}>${t}</option>`).join('')}</select><span class="f-newtype"><input id="f-newtype" type="text" placeholder="+ Novo tipo" maxlength="24" aria-label="Nome do novo tipo"><button type="button" id="f-addtype">Adicionar</button></span>
        <details class="f-authors"><summary>${P.autor && P.autor !== '__none' ? esc(P.autor) : 'Todos os autores'}</summary><div class="f-menu">
          <button type="button" data-author="">Todos os autores</button>
          ${authors.map(p => `<button type="button" data-author="${esc(p.name)}"><span class="ava sm"${p.photo ? ` style="background-image:url(${p.photo})"` : ''}>${p.photo ? '' : initial(p.name)}</span>${esc(p.name)}</button>`).join('')}
          <button type="button" data-author="__none">Sem autoria definida</button></div></details>
        <label class="sr" for="f-ord">Ordem</label><select id="f-ord"><option value="recentes"${P.sort === 'recentes' ? ' selected' : ''}>Mais recentes</option><option value="antigos"${P.sort === 'antigos' ? ' selected' : ''}>Mais antigos</option><option value="titulo"${P.sort === 'titulo' ? ' selected' : ''}>Título, de A a Z</option></select>
      </div>
      ${list.length ? `<ul class="p-list">${list.map(rowHtml).join('')}</ul>` : `<div class="p-empty"><h2>Nenhum artigo por aqui</h2><p>${P.q || P.tipo || P.autor ? 'Nenhum artigo combina com a busca e os filtros.' : 'Quando houver artigos nesta seção, eles aparecem aqui.'}</p>${P.q || P.tipo || P.autor ? '<button type="button" class="p-act" data-clear>Limpar busca e filtros</button>' : ''}</div>`}`;
    const u = A.user;
    adminEl.innerHTML = `<div class="p-app${P.drawer ? ' open' : ''}">
      <aside class="p-side-nav" id="p-nav" aria-label="Menu do admin">
        <a class="p-brand" href="/" aria-label="Ponto de Contato, ver o site"><img src="${logoSrc()}" alt="" width="132"></a>
        <nav>${navItem('todos', 'Todos os artigos', '', counts.todos)}${navItem('rascunho', 'Rascunhos', '', counts.rascunho)}${navItem('publicado', 'Publicados', '', counts.publicado)}${isOwner() ? navItem('removido', 'Removidos', '', counts.removido) : ''}
          <p class="p-sec">Temas</p>${Object.entries(THEMES).map(([s, t]) => navItem('tema:' + s, t.name, TCOL[s])).join('')}
          <p class="p-sec">Conta</p>${canConfig() ? `<button type="button" class="p-nav${P.page === 'config' ? ' on' : ''}" data-page="config"><span>${fullConfig() ? 'Configurações' : 'Textos do artigo'}</span></button>` : ''}<button type="button" class="p-nav${P.page === 'perfil' ? ' on' : ''}" data-page="perfil"><span>Meu perfil</span></button></nav>
        <div class="p-user"><span class="ava"${A.photo ? ` style="background-image:url(${A.photo})"` : ''}>${A.photo ? '' : initial(u.name)}</span><span><strong>${esc(u.name)}</strong><small>${u.role}</small></span></div>
        <p class="p-out"><a class="a-link" href="/">Ver o site</a><button type="button" class="a-link" data-go="sair">Sair</button></p>
      </aside>
      <div class="p-scrim" data-drawer></div>
      <section class="p-content" aria-label="${viewTitle()}">
        <div class="p-top"><button type="button" class="p-burger" data-drawer aria-label="Abrir menu" aria-controls="p-nav" aria-expanded="${P.drawer}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h16M4 15.5h16"/></svg></button>
          <div class="p-search"><label class="sr" for="p-q">Buscar por título</label><input id="p-q" type="search" placeholder="Buscar por título" value="${esc(P.q)}" autocomplete="off"></div>
          <button type="button" class="a-btn p-new" data-page="novo">Novo artigo</button></div>
        <div class="p-body" id="p-body" tabindex="-1">${main}</div>
      </section>
      ${P.confirm ? `<div class="p-modal" role="dialog" aria-modal="true" aria-labelledby="p-mt"><div class="p-card"><h2 id="p-mt">Remover este artigo?</h2><p><strong>${esc(P.confirm.title)}</strong></p><p>Ele sai do site, mas fica guardado com todo o histórico. Só o dono pode restaurá-lo.</p><div class="p-btns"><button type="button" class="p-act" data-cancel>Cancelar</button><button type="button" class="a-btn p-del" data-confirm-remove>Remover</button></div></div></div>` : ''}
      ${P.toast ? `<div class="p-toast" role="status"><span>${P.toast.text}</span>${P.toast.undo ? `<button type="button" data-undo>Desfazer</button>` : ''}</div>` : ''}
    </div>`;
    adminEl.scrollTop = 0;
  }
  const keepFocus = id => { const el = adminEl.querySelector(id); if (el) { el.focus(); const n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) {} } };
  let toastTimer = null;
  const fail = err => { toast(esc(err && err.message ? err.message : 'Não foi possível concluir.')); paintPanel(); };
  async function setStatus(id, action, text, undo) {
    try { await aapi('articles/' + id + '/status', { method: 'POST', json: { action } }); await loadList(); toast(text, undo); paintPanel(); } catch (err) { fail(err); }
  }
  async function openEdit(id) {
    try { E = await loadArticle(id); P.page = 'editor'; paintPanel(); } catch (err) { fail(err); }
  }
  const toast = (text, undo) => { P.toast = { text, undo }; clearTimeout(toastTimer); toastTimer = setTimeout(() => { P.toast = null; if (A.step === 'painel' && P.page !== 'editor' && !adminEl.hidden) paintPanel(); }, 7000); // no editor, redesenhar tiraria o cursor do lugar
  };
  adminEl.addEventListener('click', e => {
    if (A.step !== 'painel') return;
    const t = e.target.closest('[data-view],[data-page],[data-drawer],[data-edit],[data-remove],[data-restore],[data-cancel],[data-confirm-remove],[data-undo],[data-clear]');
    if (!t) return;
    const d = t.dataset, byId2 = id => PA.find(a => a.id === id);
    if (d.view !== undefined) { P.view = d.view; P.page = 'lista'; P.drawer = false; }
    else if (d.page) { if (d.page === 'novo') { E = newDraft(); P.page = 'editor'; } else P.page = d.page; P.drawer = false; if (d.page === 'config') loadCfg().then(() => { if (P.page === 'config') paintPanel(); }); }
    else if (d.drawer !== undefined) P.drawer = !P.drawer;
    else if (d.edit) { openEdit(d.edit); return; }
    else if (d.remove) P.confirm = byId2(d.remove);
    else if (d.cancel !== undefined) P.confirm = null;
    else if (d.confirmRemove !== undefined) { const a = P.confirm; P.confirm = null; P.undoId = a.id; setStatus(a.id, 'remove', 'Artigo removido do site.', true); return; }
    else if (d.undo !== undefined) { P.toast = null; setStatus(P.undoId, 'restore', 'Remoção desfeita.'); return; }
    else if (d.restore) { setStatus(d.restore, 'restore', 'Artigo restaurado.'); return; }
    else if (d.clear !== undefined) { P.q = ''; P.tipo = ''; P.autor = ''; }
    paintPanel();
    if (d.confirmRemove === undefined && d.view !== undefined) $('#p-body').focus({ preventScroll: true });
    if (P.confirm) adminEl.querySelector('[data-cancel]').focus();
  });
  adminEl.addEventListener('input', e => { if (A.step === 'painel' && e.target.id === 'p-q') { P.q = e.target.value; paintPanel(); keepFocus('#p-q'); } });
  adminEl.addEventListener('click', async e => { if (e.target.id === 'f-addtype') { const inp = $('#f-newtype'); const n = (inp.value || '').trim(); if (!n) { inp.focus(); return; } try { await aapi('types', { method: 'POST', json: { name: n } }); TYPES.push(n); P.tipo = n; paintPanel(); } catch (err) { inp.focus(); } return; } const b = e.target.closest('[data-author]'); if (b && A.step === 'painel') { P.autor = b.dataset.author; paintPanel(); } });
  adminEl.addEventListener('change', async e => {

    if (A.step !== 'painel') return;
    const m = { 'f-tipo': 'tipo', 'f-autor': 'autor', 'f-ord': 'sort' }[e.target.id]; if (!m) return;
    P[m] = e.target.value; paintPanel(); keepFocus('#' + e.target.id);
  });
  adminEl.addEventListener('keydown', e => { if (e.target.id === 'f-newtype' && e.key === 'Enter') { e.preventDefault(); $('#f-addtype').click(); return; } if (A.step === 'painel' && e.key === 'Escape') { if (P.confirm) { P.confirm = null; paintPanel(); } else if (P.drawer) { P.drawer = false; paintPanel(); } } });

  /* ---------- Admin: editor de artigos (etapa 3, simulado) ---------- */
  const todayIso = () => new Date().toISOString().slice(0, 10);
  const clock = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const ROLE_LABEL = { autor: 'Autor', original: 'Autor original', tradutor: 'Tradutor' };
  const hexOk = v => /^#[0-9a-f]{6}$/i.test(v);
  let E = null, savedRange = null, saveTimer = null, selFig = null, dragFig = null;

  const cleanClone = o => JSON.parse(JSON.stringify(o));
  function newDraft() {
    return { id: null, isNew: true, openingNote: '', noteAuthor: '', cut: '', audio: '', audioDur: 0, audioSize: 0, title: '', synopsis: '', slug: Object.keys(THEMES)[0], type: 'Artigo', cover: '', bg: '', focus: [50, 45], color: TCOL[Object.keys(THEMES)[0]] || '', palette: [],
      authors: [{ name: A.user.name, role: 'autor', bio: A.bio || '', photo: A.photo || '', credit: A.photoCredit || '', member: A.user.id }], date: '', access: 'publico', gate: 'auto', html: '', notes: {}, refs: [], versions: [], saved: '', status: 'rascunho' };
  }
  async function loadArticle(id) {
    const { article: a } = await aapi('articles/' + id);
    return { id: a.id, isNew: false, openingNote: a.openingNote || '', noteAuthor: a.noteAuthor || '', cut: a.cut || '', audio: a.audio || '', audioDur: a.audioDur || 0, audioSize: a.audioSize || 0, title: a.title, synopsis: a.synopsis, slug: a.theme, type: a.type, cover: a.cover || '', bg: a.bg || '', focus: a.focus || [50, 45], color: a.color || TCOL[a.theme] || '', colorTouched: !!a.color, palette: a.palette || [],
      authors: cleanClone(a.authors || []), date: a.date || '', access: a.access || 'publico', gate: a.gate || 'auto', html: a.html || '', notes: a.notes || {}, refs: (a.refs || []).slice(), versions: a.versions || [], saved: '', status: a.status };
  }
  const normalizeBody = el => {
    el.querySelectorAll('.fig, .fig-row').forEach(f => { f.setAttribute('contenteditable', 'false'); if (!f.closest('.fig-row') || f.classList.contains('fig-row')) f.setAttribute('draggable', 'true'); });
    el.querySelectorAll('.fn').forEach(b => { b.setAttribute('contenteditable', 'false'); if (!b.dataset.nid) b.dataset.nid = 'n' + Math.random().toString(36).slice(2, 8); });
    el.classList.toggle('empty', !el.textContent.trim() && !el.querySelector('.fig, .fig-row, blockquote'));
    if (!el.firstElementChild) el.innerHTML = '<p><br></p>';
  };
  const bodyEl = () => $('#e-body');
  const wordCount = () => (bodyEl().innerText.trim().match(/\S+/g) || []).length;
  function syncNotes() {
    const el = bodyEl(); if (!el) return;
    const fns = [...el.querySelectorAll('.fn')];
    fns.forEach((b, i) => { b.textContent = i + 1; b.dataset.note = i + 1; b.id = 'ref-' + (i + 1); b.setAttribute('aria-label', 'Nota ' + (i + 1)); });
    const sig = fns.map(b => b.dataset.nid).join(',');
    if (sig !== syncNotes.sig) { syncNotes.sig = sig; if (!adminEl.querySelector('#s-notes').contains(document.activeElement)) paintNotes(); }
  }
  /* Três níveis: histórico na tela, cópia neste aparelho e, nos rascunhos, o site.
     Artigo publicado nunca muda sozinho no site: só quando se clica em publicar. */
  const AUTO = 'Salvamento automático';
  let saving = null, siteTimer = null;
  const localKey = d => `pdc:editor:${A.user ? A.user.id : ''}:${d.id || 'novo'}`;
  const localRead = d => { try { return JSON.parse(localStorage.getItem(localKey(d)) || 'null'); } catch (e) { return null; } };
  const localDrop = d => { try { localStorage.removeItem(localKey(d)); } catch (e) {} };
  const localKeep = d => { try { const { versions, ...doc } = d; localStorage.setItem(localKey(d), JSON.stringify({ at: Date.now(), doc })); return true; } catch (e) { return false; } };
  const edStatus = (kind, text) => { const e = $('#e-status'); if (e) { e.dataset.k = kind; e.textContent = text; e.title = text; } };
  const idleStatus = () => E.status === 'publicado' ? ['ok', 'Publicado'] : E.saved ? ['ok', 'Rascunho salvo às ' + E.saved] : ['', E.id ? 'Rascunho' : 'Artigo novo'];
  /** Envia ao site. Uma gravação por vez, para não criar o mesmo artigo duas vezes. */
  async function sendArticle(status) {
    while (saving) await saving.catch(() => {});
    const d = E, rev = d.rev, body = editorPayload(status);
    saving = (async () => {
      const res = d.id ? await aapi('articles/' + d.id, { method: 'PUT', json: body }) : await aapi('articles', { method: 'POST', json: body });
      localDrop(d); if (!d.id) d.id = res.id;
      d.sent = true; d.saved = clock();
      if (d.rev === rev) d.dirty = false; else localKeep(d);
    })();
    try { await saving; } finally { saving = null; }
  }
  async function siteSave(manual) {
    clearTimeout(siteTimer);
    const d = E; if (!d || !d.dirty || d.status !== 'rascunho') return !!d && !d.dirty;
    if (!d.title.trim()) { edStatus('warn', 'Dê um título para salvar no site'); if (manual) $('#e-title').focus(); return false; }
    edStatus('busy', 'Salvando…');
    try { await sendArticle('rascunho'); } catch (err) {
      if (E === d) { edStatus('warn', 'Sem salvar no site. Há uma cópia neste aparelho'); if (manual) popError(err.message); }
      return false;
    }
    if (E !== d) return true;
    if (d.dirty) { siteTimer = setTimeout(siteSave, 2500); return false; }
    edStatus('ok', 'Rascunho salvo às ' + d.saved); return true;
  }
  const onUnload = ev => { if (E && E.dirty) { localKeep(E); ev.preventDefault(); ev.returnValue = ''; } };
  addEventListener('beforeunload', onUnload); cleanups.push(() => removeEventListener('beforeunload', onUnload));
  async function tryLeave() {
    if (!E.dirty || (E.status === 'rascunho' && await siteSave(false))) { leaveEditor(''); return; }
    if (!E) return;
    const kept = localKeep(E);
    eModal('Sair do artigo?', `<p>${E.status === 'publicado' ? 'As mudanças ainda não foram publicadas.' : 'O texto ainda não foi salvo no site.'}</p><p>${kept ? 'Uma cópia fica só neste aparelho. Ao abrir o artigo de novo, você pode recuperar.' : 'Se sair agora, o que mudou será perdido.'}</p>`, 'Sair', () => { setTimeout(() => leaveEditor(''), 0); return null; });
  }
  /** Cópia deste aparelho mais nova do que o site: oferece, nunca troca sozinha. */
  function offerLocal() {
    const c = localRead(E); if (!c || !c.doc || E.rev) return;
    if (c.doc.html === E.html && c.doc.title === E.title && c.doc.synopsis === E.synopsis && (c.doc.openingNote || '') === E.openingNote && (c.doc.noteAuthor || '') === E.noteAuthor) { localDrop(E); return; }
    const at = new Date(c.at).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', '');
    $('#e-note').innerHTML = `<div class="e-note" role="status"><p>Há mudanças de ${at} guardadas neste aparelho que não foram para o site.</p><button type="button" class="e-btn" data-e="local-use">Recuperar</button><button type="button" class="p-act" data-e="local-drop">Descartar</button></div>`;
  }

  function snapshot(reason) {
    const s = { t: clock(), reason, openingNote: E.openingNote, noteAuthor: E.noteAuthor, title: E.title, synopsis: E.synopsis, html: bodyEl().innerHTML, color: E.color, notes: cleanClone(E.notes), refs: E.refs.slice() };
    const last = E.versions[0];
    if (last && last.html === s.html && last.title === s.title && last.synopsis === s.synopsis && (last.openingNote || '') === s.openingNote && (last.noteAuthor || '') === s.noteAuthor) return;
    // pausas próximas atualizam a mesma versão: as 10 guardadas passam a cobrir o trabalho todo, não só o último minuto
    s.at = Date.now();
    if (last && reason === AUTO && last.reason === AUTO && last.from && s.at - last.from < 300000) { E.versions[0] = { ...s, from: last.from }; return; }
    s.from = s.at;
    E.versions.unshift(s); E.versions.length = Math.min(E.versions.length, 10);
  }
  function paintMin() {
    const b = bodyEl(); if (!b) return; const n = readMin(b.innerHTML), w = wordCount();
    const e = $('#e-min'); if (e) e.textContent = `${n} ${RT('min')} (${w} palavras)`;
    const c = $('#e-count'); if (c) c.textContent = w ? `${w} ${w === 1 ? 'palavra' : 'palavras'} · ${n} min` : '';
  }
  function touch() {
    paintMin(); paintCheck();
    E.html = bodyEl().innerHTML; E.dirty = true; E.rev = (E.rev || 0) + 1;
    const n = $('#e-note'); if (n) n.innerHTML = '';
    if (E.status === 'publicado') edStatus('warn', 'Mudanças ainda não publicadas');
    clearTimeout(saveTimer); clearTimeout(siteTimer);
    const d = E;
    saveTimer = setTimeout(() => { if (E !== d) return; snapshot(AUTO); localKeep(d); paintVersions(); if (d.status === 'rascunho' && !d.title.trim()) edStatus('warn', 'Dê um título para salvar no site'); }, 900);
    if (d.status === 'rascunho') siteTimer = setTimeout(() => { if (E === d) siteSave(false); }, 2500);
  }
  const CHECKS = () => [
    [!!E.title.trim(), 'Título', ''], [!!E.cover, 'Capa', 'imagem'], [hexOk(E.color), 'Cor do artigo', 'imagem'], [!!E.authors.length, 'Autoria', 'artigo']
  ];
  const pending = () => CHECKS().filter(c => !c[0]);
  function paintCheck() {
    const box = $('#s-check'), miss = pending();
    if (box) box.innerHTML = `<p class="a-lab">${miss.length ? 'Falta para publicar' : 'Pronto para publicar'}</p><ul class="e-check">${CHECKS().map(([ok, l, tab]) => `<li class="${ok ? 'ok' : ''}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ok ? '<path d="m5 12.500 4.500 4.500L19 7.500"/>' : '<circle cx="12" cy="12" r="7.500" stroke-dasharray="3 3"/>'}</svg><span>${l}</span>${ok ? '' : `<button type="button" class="p-act" data-e="${tab ? 'tab' : 'gotitle'}" data-tab="${tab}">Preencher</button>`}</li>`).join('')}</ul>`;
    adminEl.querySelectorAll('.e-tabs [data-tab]').forEach(b => b.classList.toggle('miss', miss.some(m => m[2] === b.dataset.tab)));
  }
  /* painel: fica ao lado do texto quando há espaço e abre por cima nas telas menores */
  const roomy = () => innerWidth >= 1200;
  function setPanel(on, remember) {
    $('#e-app').classList.toggle('fields', on);
    const b = adminEl.querySelector('.e-fields-btn'); if (b) b.setAttribute('aria-expanded', on);
    if (remember && roomy()) { try { localStorage.setItem('pdc:painel', on ? '1' : '0'); } catch (e) {} }
  }
  function openTab(id, show) {
    P.tab = id;
    adminEl.querySelectorAll('.e-tabs [data-tab]').forEach(b => { const on = b.dataset.tab === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    adminEl.querySelectorAll('[data-pane]').forEach(x => { x.hidden = x.dataset.pane !== id; });
    const side = $('#e-side .e-panes'); if (side) side.scrollTop = 0;
    if (show) setPanel(true);
  }
  /* ----- partes da barra lateral ----- */
  const TABS = [['artigo', 'Artigo'], ['imagem', 'Imagem'], ['audio', 'Áudio'], ['notas', 'Notas'], ['pub', 'Publicação']];
  const sideHtml = () => `
    <div class="e-side-top"><div class="e-tabs" role="tablist" aria-label="Campos do artigo">${TABS.map(([k, l]) => `<button type="button" role="tab" data-e="tab" data-tab="${k}">${l}</button>`).join('')}</div>
      <button type="button" class="e-ico e-side-x" data-e="fields" aria-label="Fechar o painel">${ICO.x}</button></div>
    <div class="e-panes">
    <section data-pane="artigo" role="tabpanel" aria-label="Artigo">
      <div class="a-field"><span class="a-lab">Tema</span><div class="e-themes">${Object.entries(THEMES).map(([s, t]) => `<button type="button" class="e-theme${E.slug === s ? ' on' : ''}" data-theme="${s}"><i style="background:${TCOL[s]}"></i>${t.name}</button>`).join('')}</div>
        <details class="e-more"><summary>Criar outro tema</summary><span class="f-newtype e-newtheme"><input id="e-newtheme" type="text" placeholder="+ Adicionar novo" maxlength="40" aria-label="Nome do novo tema"><input id="e-newtheme-color" type="color" value="#285d5c" aria-label="Cor do novo tema"><button type="button" data-e="addtheme">Adicionar</button></span></details></div>
      <div class="a-field"><label for="e-tipo">Tipo</label><select id="e-tipo" data-ef="type">${TYPES.map(t => `<option${E.type === t ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="a-field"><label for="e-opening-note">Nota de abertura (opcional)</label><textarea id="e-opening-note" maxlength="320" data-ef="openingNote">${esc(E.openingNote || '')}</textarea></div>
      <div class="a-field"><label for="e-note-author">Assinatura da nota</label><input id="e-note-author" maxlength="120" data-ef="noteAuthor" value="${esc(E.noteAuthor || '')}"></div>
      <div class="a-field"><span class="a-lab">Autoria</span><div id="s-authors"></div></div>
    </section>
    <section data-pane="imagem" role="tabpanel" aria-label="Imagem"><div id="s-cover"></div><hr class="e-hr"><p class="a-lab">Cor do artigo</p><div id="s-color"></div><hr class="e-hr"><p class="a-lab">Corte da foto</p><div id="s-cut"></div></section>
    <section data-pane="audio" role="tabpanel" aria-label="Áudio"><div id="s-audio"></div></section>
    <section data-pane="notas" role="tabpanel" aria-label="Notas"><div id="s-notes"></div></section>
    <section data-pane="pub" role="tabpanel" aria-label="Publicação">
      <div id="s-check"></div><hr class="e-hr">
      <div class="a-field"><label for="e-date">Data de publicação</label><input id="e-date" type="date" data-ef="date" value="${E.date}"><p class="a-hint">Se ficar em branco, vale o dia em que você publicar.</p></div>
      <div class="a-field"><label for="e-gate">Cadastro de leitores neste artigo</label><select id="e-gate" data-ef="gate"><option value="auto"${E.gate === 'auto' ? ' selected' : ''}>Automático, pelo tamanho do texto</option><option value="sempre"${E.gate === 'sempre' ? ' selected' : ''}>Sempre pedir para continuar</option><option value="nunca"${E.gate === 'nunca' ? ' selected' : ''}>Nunca cortar o texto</option></select><p class="a-hint">Automático corta o texto só nos artigos longos. "Nunca cortar" deixa só as caixas pequenas.</p></div>
      <div class="a-field"><span class="a-lab">Tempo de leitura</span><p class="c-ro" id="e-min"></p></div>
      <hr class="e-hr"><p class="a-lab">Versões</p><div id="s-versions"></div>
    </section></div>`;
  const ico = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO = {
    x: ico('<path d="m6 6 12 12M18 6 6 18"/>'), back: ico('<path d="M20 12H4m6-6-6 6 6 6"/>'), eye: ico('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.800"/>'),
    panel: ico('<rect x="3" y="4.500" width="18" height="15" rx="1.500"/><path d="M15 4.500v15"/>')
  };
  /* abertura do artigo no próprio editor: mesma cor, capa e corte do site */
  function paintHero() {
    const h = $('#e-hero'); if (!h) return;
    const color = hexOk(E.color) ? E.color : TCOL[E.slug] || '#111111', [x, y] = E.focus;
    h.style.setProperty('--theme', color); h.style.setProperty('--on', inkFor(hexToRgb(color)));
    $('#e-kick').textContent = [(THEMES[E.slug] || {}).name, E.type].filter(Boolean).join(' · ');
    $('#e-by').textContent = E.authors.length ? 'Por ' + E.authors.map(p => p.name).join(', ') : 'Definir autoria';
    $('#e-shot').innerHTML = E.cover
      ? `<div class="cut-img e-shot-img" data-cut="${E.cut || 'tr'}" data-crop-drag title="Arraste para reposicionar" style="background-image:url(${E.cover});background-position:${x}% ${y}%"></div><label class="e-shot-btn"><input type="file" accept="image/*" data-e-file="cover">Trocar capa</label>`
      : `<label class="e-shot-new"><input type="file" accept="image/*" data-e-file="cover"><span>Escolher a capa</span><small>De preferência, com 2160 px de largura ou mais</small></label>`;
  }
  const paintCover = () => {
    paintHero(); paintCheck();
    const [x, y] = E.focus;
    if (E.cover && E.coverAspectFor !== E.cover) { E.coverAspectFor = E.cover; const im = new Image(); im.onload = () => { E.coverAspect = im.naturalWidth / im.naturalHeight; }; im.src = E.cover; }
    const crop = (ratio, label, wide) => `<figure${wide ? ' style="grid-column:1/-1"' : ''}><div class="e-crop-drag" data-crop-drag title="Arraste para reposicionar a imagem" style="background-image:url(${E.cover});background-position:${x}% ${y}%;aspect-ratio:${ratio}"></div><figcaption>${label}</figcaption></figure>`;
    $('#s-cover').innerHTML = `<label class="a-file e-up"><input type="file" accept="image/*" data-e-file="cover">${E.cover ? 'Trocar capa' : 'Enviar capa'}</label>
      ${E.cover ? `<p class="a-hint"><strong>Clique no ponto principal da foto</strong>, como o rosto. Ele fica visível em todos os recortes.</p>
      <div class="e-cover" id="e-cover" role="button" tabindex="0" aria-label="Escolher o ponto de foco da capa" style="background-image:url(${E.cover})"><i style="left:${x}%;top:${y}%"></i></div>
      <div class="e-crops">${crop('1.18/1', 'Destaque da página inicial')}${crop('1.6/1', 'Últimos artigos')}</div>
      <p class="a-hint">Para ajustar com mais precisão, arraste a foto em qualquer prévia ou na abertura.</p>` : '<p class="a-hint">A capa aparece na abertura do artigo e na página inicial.</p>'}`;
  };
  const paintCut = () => {
    paintHero();
    $('#s-cut').innerHTML = `<p class="a-hint">O canto recortado da foto na página inicial e na abertura do artigo. Em "Automático", os quatro se revezam entre os artigos.</p>
      <div class="e-cuts" role="group" aria-label="Corte da foto">${CUT_NAMES.map(([v, l]) => `<button type="button" class="e-cut${E.cut === v ? ' on' : ''}" data-e="cut" data-c="${v}" aria-pressed="${E.cut === v}"><i style="clip-path:${CUT_ICON[v]}">${v ? '' : 'A'}</i><span>${l}</span></button>`).join('')}</div>`;
  };
  const paintAudio = () => {
    const m = E.audioDur ? `${Math.floor(E.audioDur / 60)}:${String(E.audioDur % 60).padStart(2, '0')}` : '';
    $('#s-audio').innerHTML = `<p class="a-hint">Opcional. Com um áudio, o artigo ganha o botão "Ouvir este artigo" e entra na página Ouvir depois de publicado. Envie MP3 ou M4A de até 320 kbps e 100 MB (cerca de 43 minutos em 320 kbps). O arquivo é publicado como você enviar, sem perder qualidade.</p>
      <label class="a-file e-up"><input type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4" data-e-file="audio">${E.audio ? 'Trocar áudio' : 'Enviar áudio'}</label>
      <p class="a-hint" id="e-audio-st" role="status"></p>
      ${E.audio ? `<audio controls preload="metadata" src="${esc(E.audio)}" style="width:100%"></audio><p class="a-hint">${m ? 'Duração: ' + m : ''}</p><button type="button" class="p-act danger" data-e="rmaudio">Remover áudio</button>` : ''}
      <div class="a-field" style="margin-top:14px"><label for="e-audio-url">Ou cole o endereço de um MP3 hospedado em outro lugar</label><input id="e-audio-url" type="url" placeholder="https://" value="${esc(/^https:/.test(E.audio) ? E.audio : '')}"></div>`;
  };
  const paintBg = () => {
    if (!$('#s-bg')) return; // o site atual não usa mais o fundo da leitura; o que já foi enviado continua guardado
    $('#s-bg').innerHTML = `<p class="a-hint">Opcional. Imagem-moldura que aparece dos dois lados da folha de leitura. Sem ela, fica a capa atrás do texto.</p>
      <img src="/brand/guia-fundo-leitura.png" alt="Guia: imagem 1920 por 1080, arte nas laterais de 530px e faixa central livre de 860px" style="width:100%;border:1px solid var(--gray);border-radius:6px;margin:8px 0">
      <p class="a-hint"><strong>1920 × 1080px (16:9).</strong> Arte só nas laterais (530px de cada lado) e faixa central de 860px livre, onde fica a folha de leitura. Em telas menores as laterais encolhem; no celular a moldura quase some.</p>
      <label class="a-file e-up"><input type="file" accept="image/*" data-e-file="bg">${E.bg ? 'Trocar fundo' : 'Enviar fundo da leitura'}</label>
      ${E.bg ? `<div class="e-cover" style="background-image:url(${E.bg});margin-top:10px"></div><button type="button" class="p-act danger" data-e="rmbg">Remover fundo</button>` : ''}`;
  };
  const paintColor = () => {
    paintHero(); paintCheck();
    const ok = hexOk(E.color), rgb = ok ? hexToRgb(E.color) : [111, 117, 90], rw = ratio(rgb, [255, 255, 255]), rb = ratio(rgb, [17, 17, 17]), best = Math.max(rw, rb), ink = inkFor(rgb);
    $('#s-color').innerHTML = `${E.palette.length ? `<p class="a-lab">Sugestões tiradas da capa</p><div class="e-sw">${E.palette.map(c => `<button type="button" class="e-swatch${E.color === c ? ' on' : ''}" data-e="color" data-c="${c}" style="background:${c}" aria-label="Usar ${c}"></button>`).join('')}</div>` : E.cover ? '' : '<p class="a-hint e-gap">Envie a capa para ver sugestões de cor.</p>'}
      <div class="e-colorrow"><input type="color" id="e-color" value="${ok ? E.color : '#6f755a'}" aria-label="Seletor de cor"><input id="e-hex" type="text" value="${ok ? E.color : ''}" placeholder="#000000" maxlength="7" spellcheck="false" aria-label="Código da cor"></div>
      ${ok ? `<div class="e-chip" style="background:${E.color};color:${ink}">Aa · título do artigo</div><p class="a-hint">Texto ${ink === '#ffffff' ? 'branco' : 'preto'} sobre esta cor: ${best.toFixed(1).replace('.', ',')}:1. ${best >= 4.5 ? 'Contraste bom.' : '<strong class="warn">Contraste baixo para texto pequeno. Escolha um tom mais escuro ou mais claro.</strong>'}</p>` : '<p class="a-hint warn">Escolha a cor do artigo.</p>'}`;
  };
  const paintAuthors = () => {
    paintHero(); paintCheck();
    const team = MEMBERS.map(m => m.name);
    $('#s-authors').innerHTML = `<ul class="e-chips">${E.authors.map((p, i) => `<li><span class="ava"${p.photo ? ` style="background-image:url(${p.photo})"` : ''}>${p.photo ? '' : initial(p.name)}</span><span>${esc(p.name)}<small>${ROLE_LABEL[p.role] || 'Autor'}</small></span><button type="button" class="p-act" data-e="rmauthor" data-i="${i}" aria-label="Remover ${esc(p.name)}">Remover</button></li>`).join('') || '<li class="a-hint">Nenhuma autoria definida.</li>'}</ul>
      <details class="e-more"${E.authors.length ? '' : ' open'}><summary>Adicionar alguém da equipe</summary><div class="e-more-in">
      <div class="a-field"><label for="e-au">Da equipe</label><select id="e-au">${team.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('')}</select></div>
      <div class="a-field"><label for="e-aur">Papel</label><select id="e-aur"><option value="autor">Autor</option><option value="original">Autor original</option><option value="tradutor">Tradutor</option></select></div>
      <button type="button" class="e-btn" data-e="addteam">Adicionar</button></div></details>
      <details class="e-more"><summary>Alguém de fora da equipe</summary><p class="a-hint">A autoria vale só para este artigo.</p><button type="button" class="e-btn" data-e="newauthor">Criar autoria</button></details>`;
  };
  function paintNotes() {
    const fns = [...bodyEl().querySelectorAll('.fn')];
    $('#s-notes').innerHTML = `<p class="a-lab">Notas de rodapé</p>${fns.length ? `<ol class="e-notes">${fns.map(b => `<li><div class="e-edit" contenteditable="true" data-nid="${b.dataset.nid}" role="textbox" aria-label="Nota ${b.textContent}">${E.notes[b.dataset.nid] || ''}</div></li>`).join('')}</ol>` : '<p class="a-hint">Para criar uma nota, ponha o cursor no texto e clique em Nota.</p>'}
      <p class="a-lab">Leituras sugeridas</p><ul class="e-refs">${E.refs.map((r, i) => `<li><div class="e-edit" contenteditable="true" data-ref="${i}" role="textbox" aria-label="Leitura ${i + 1}">${r}</div><button type="button" class="p-act" data-e="rmref" data-i="${i}">Remover</button></li>`).join('')}</ul>
      <button type="button" class="p-act" data-e="addref">Adicionar leitura</button>`;
  }
  function paintVersions() {
    const box = $('#s-versions'); if (!box) return;
    box.innerHTML = E.versions.length ? `<ul class="e-vers">${E.versions.map((v, i) => `<li><span>${v.t}<small>${v.reason}</small></span>${i ? `<button type="button" class="p-act" data-e="restore" data-i="${i}">Restaurar</button>` : '<em>Atual</em>'}</li>`).join('')}</ul>` : '<p class="a-hint">As versões aparecem aqui conforme você escreve. Guardamos as últimas 10.</p>';
  }
  function paintEditor() {
    const live = E.status === 'publicado';
    adminEl.innerHTML = `<div class="e-app" id="e-app">
      <header class="e-top"><button type="button" class="e-back" data-e="back">${ICO.back}<span>Artigos</span></button><span class="e-status" id="e-status" role="status"></span>
        <span class="e-sp"></span><button type="button" class="e-txt" data-e="preview" aria-label="Visualizar">${ICO.eye}<span>Visualizar</span></button>${live ? '' : '<button type="button" class="e-txt e-draft" data-e="draft" title="Ctrl + S">Salvar</button>'}<button type="button" class="a-btn e-pub" data-e="publish">${live ? 'Publicar<span class="e-wide"> mudanças</span>' : 'Publicar'}</button><button type="button" class="e-ico e-fields-btn" data-e="fields" aria-label="Campos do artigo" aria-controls="e-side" title="Campos do artigo">${ICO.panel}</button></header>
      <div class="e-layout"><main class="e-main">
        <div id="e-note"></div>
        <div class="e-hero" id="e-hero"><div class="e-hero-text">
          <button type="button" class="e-kick" id="e-kick" data-e="tab" data-tab="artigo" title="Mudar tema e tipo"></button>
          <label class="sr" for="e-title">Título</label><textarea id="e-title" rows="1" placeholder="Título do artigo" maxlength="200" data-ef="title">${esc(E.title)}</textarea>
          <label class="sr" for="e-sub">Subtítulo</label><textarea id="e-sub" rows="1" placeholder="Subtítulo (opcional)" maxlength="180" data-ef="synopsis" aria-describedby="e-syn-n">${esc(E.synopsis)}</textarea>
          <p class="e-hero-foot"><button type="button" id="e-by" data-e="tab" data-tab="artigo" title="Mudar autoria"></button><span id="e-syn-n"><span id="e-syn-c">${E.synopsis.length}</span>/180</span></p>
        </div><div class="e-shot" id="e-shot"></div></div>
        <div class="e-tools" id="e-tools" role="toolbar" aria-label="Formatação do texto"><div class="e-tools-in">
          ${[['bold', '<b>N</b>', 'Negrito (Ctrl + B)'], ['italic', '<i>I</i>', 'Itálico (Ctrl + I)']].map(([a, l, t]) => `<button type="button" class="sq" data-ea="${a}" title="${t}" aria-label="${t}">${l}</button>`).join('')}<button type="button" data-ea="h2" title="Divide o texto em partes">Intertítulo</button><button type="button" data-ea="quote" title="Citação em bloco">Citação</button><button type="button" data-ea="grifo" data-need title="Selecione um trecho para grifar">Grifo</button><i class="sep"></i>
          <button type="button" data-ea="link" data-need title="Selecione um trecho para criar o link">Link</button><button type="button" data-e="footnote" title="Nota de rodapé">Nota</button><button type="button" data-e="img">Imagem</button><i class="sep"></i><button type="button" data-e="review" title="Aspas, traços e parágrafos longos">Revisar</button><span class="e-count" id="e-count"></span></div></div>
        <div class="e-page"><div class="prose empty" id="e-body" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Texto do artigo" spellcheck="true">${E.html || '<p><br></p>'}</div></div>
      </main>
      <aside class="e-side" id="e-side" aria-label="Campos do artigo">${sideHtml()}</aside></div>
      <div id="e-host"></div></div>`;
    let wide = true; try { wide = localStorage.getItem('pdc:painel') !== '0'; } catch (e) {}
    openTab(P.tab || 'artigo'); setPanel(roomy() && wide); edStatus(...idleStatus()); savedRange = null; document.execCommand('defaultParagraphSeparator', false, 'p');
    normalizeBody(bodyEl());
    paintCover(); paintCut(); paintAudio(); paintBg(); paintColor(); paintAuthors(); paintMin(); syncNotes.sig = null; syncNotes(); paintNotes(); paintVersions();
    const t = $('#e-title'); const fit = el => () => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }; fit(t)(); t.addEventListener('input', fit(t)); const sub = $('#e-sub'); fit(sub)(); sub.addEventListener('input', fit(sub)); requestAnimationFrame(() => { fit(t)(); fit(sub)(); }); if (document.fonts) document.fonts.ready.then(() => { if (t.isConnected) { fit(t)(); fit(sub)(); } }); let lastW = 0; const ro = new ResizeObserver(() => { if (!t.isConnected) { ro.disconnect(); return; } if (t.offsetWidth !== lastW) { lastW = t.offsetWidth; fit(t)(); fit(sub)(); } }); ro.observe(t);
    (E.title ? bodyEl() : t).focus({ preventScroll: true });
    adminEl.scrollTop = 0; paintCheck(); offerLocal(); markTools();
  }
  /* ----- modais e inserções ----- */
  function eModal(title, inner, ok, onOk) {
    const host = $('#e-host');
    host.insertAdjacentHTML('beforeend', `<div class="p-modal e-modal" role="dialog" aria-modal="true" aria-label="${title}"><form class="p-card" novalidate><h2>${title}</h2>${inner}<p class="a-err" data-merr role="alert"></p><div class="p-btns"><button type="button" class="p-act" data-e="mcancel">Cancelar</button><button class="a-btn" type="submit" style="width:auto;padding:0 22px;height:44px">${ok}</button></div></form></div>`);
    const m = host.lastElementChild, f = m.querySelector('form');
    f.addEventListener('submit', ev => { ev.preventDefault(); const err = onOk(f); if (err) m.querySelector('[data-merr]').textContent = err; else m.remove(); });
    const first = m.querySelector('input:not([type=file]),textarea,select'); if (first) first.focus();
    return m;
  }
  const keepRange = () => { const s = getSelection(); if (s.rangeCount && bodyEl().contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange(); };
  const restoreRange = () => { bodyEl().focus(); if (savedRange) { const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); } };
  const topBlock = () => { const s = getSelection(); let n = s.anchorNode; const b = bodyEl(); if (!n || !b.contains(n)) return null; while (n && n.parentNode !== b) n = n.parentNode; return n; };
  const insertBlock = html => {
    const el = bodyEl(); const blk = topBlock();
    const tmp = document.createElement('div'); tmp.innerHTML = html; const node = tmp.firstElementChild;
    if (blk) blk.after(node); else el.append(node);
    if (!node.nextElementSibling) node.after(Object.assign(document.createElement('p'), { innerHTML: '<br>' }));
    normalizeBody(el); syncNotes(); touch(); return node;
  };
  const SIZES = { p: 'Pequena', m: 'Média', g: 'Grande', l: 'Larga' };
  function buildFigure(meta) {
    const imgs = meta.images; let html;
    if (meta.kind === 'row') html = figRow(imgs.map(im => ({ src: im.src, alt: im.alt, caption: im.caption, credit: im.credit })));
    else html = fig({ kind: meta.kind, src: imgs[0].src, alt: imgs[0].alt, caption: imgs[0].caption, credit: imgs[0].credit, wide: meta.kind === 'text' && meta.size === 'l', side: meta.side, min: meta.kind === 'text' ? 560 : 0 });
    const tmp = document.createElement('div'); tmp.innerHTML = html; const el = tmp.firstElementChild;
    if (meta.kind !== 'row') el.classList.add('sz-' + (meta.size === 'l' ? 'g' : meta.size));
    el.dataset.fig = JSON.stringify(meta);
    el.setAttribute('contenteditable', 'false'); el.setAttribute('draggable', 'true');
    return el;
  }
  const escAttr = v => esc(v || '');
  function imageModal(existing) {
    const meta = existing ? JSON.parse(existing.dataset.fig) : { kind: 'text', size: 'g', side: '', images: [] };
    let images = meta.images.slice();
    const m = eModal(existing ? 'Editar imagem' : 'Inserir imagem', `
      <div class="a-field"><span class="a-lab">Formato</span><div class="e-radios">
        ${[['text', 'Largura do texto'], ['side', 'Ao lado do texto'], ['row', 'Sequência']].map(([k, l]) => `<label><input type="radio" name="kind" value="${k}"${meta.kind === k ? ' checked' : ''}> ${l}</label>`).join('')}</div></div>
      <div class="e-two"><div class="a-field"><label for="m-size">Tamanho</label><select id="m-size" name="size">${Object.entries(SIZES).map(([k, l]) => `<option value="${k}"${meta.size === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="a-field" id="m-sidebox"><label for="m-side">Lado</label><select id="m-side" name="side"><option value="">Direita</option><option value="left"${meta.side === 'left' ? ' selected' : ''}>Esquerda</option></select></div></div>
      <div class="a-field"><label class="a-file e-up"><input type="file" id="m-file" accept="image/*" multiple>Escolher imagem</label><p class="a-hint" id="m-hint">PNG com fundo transparente funciona bem. Na sequência, escolha de 2 a 3 imagens.</p></div>
      <div id="m-items"></div>`, existing ? 'Salvar' : 'Inserir', f => {
        const kind = f.kind.value, size = f.size.value, side = f.side.value;
        const n = kind === 'row' ? images.length : Math.min(1, images.length);
        if (!images.length) return 'Escolha uma imagem.';
        if (kind === 'row' && (images.length < 2 || images.length > 3)) return 'A sequência precisa de 2 ou 3 imagens.';
        const items = [...f.querySelectorAll('[data-im]')].map((box, i) => ({ src: images[i].src, caption: box.querySelector('[name=caption]').value.trim(), credit: box.querySelector('[name=credit]').value.trim(), alt: box.querySelector('[name=alt]').value.trim() })).slice(0, kind === 'row' ? 3 : 1);
        if (items.length < n) return 'Escolha uma imagem.';
        if (items.some(i => !i.credit)) return 'Informe o crédito e a fonte de cada imagem.';
        if (items.some(i => !i.alt)) return 'Descreva cada imagem no texto alternativo.';
        const node = buildFigure({ kind, size: kind === 'row' ? 'g' : (kind === 'side' && size === 'l' ? 'g' : size), side: kind === 'side' ? side : '', images: items });
        if (existing) { existing.replaceWith(node); normalizeBody(bodyEl()); touch(); } else { restoreRange(); const blk = topBlock(); const el = bodyEl(); if (blk) blk.after(node); else el.append(node); if (!node.nextElementSibling) node.after(Object.assign(document.createElement('p'), { innerHTML: '<br>' })); normalizeBody(el); touch(); }
        return null;
      });
    const f = m.querySelector('form');
    const items = () => {
      const kind = f.kind.value;
      f.querySelector('#m-sidebox').style.display = kind === 'side' ? '' : 'none';
      const sz = f.size; [...sz.options].forEach(o => { o.hidden = o.value === 'l' && kind !== 'text'; if (o.hidden && sz.value === 'l') sz.value = 'g'; });
      sz.disabled = kind === 'row'; const shown = kind === 'row' ? images : images.slice(0, 1);
      $('#m-items').innerHTML = shown.map((im, i) => `<fieldset data-im="${i}" class="e-imfs"><legend>${kind === 'row' ? 'Imagem ' + (i + 1) : 'Dados da imagem'}</legend><img class="e-imthumb" src="${im.src}" alt="">
        <div class="a-field"><label>Legenda (opcional)</label><input name="caption" type="text" value="${escAttr(im.caption)}"></div>
        <div class="a-field"><label>Crédito e fonte (obrigatório)</label><input name="credit" type="text" value="${escAttr(im.credit)}" placeholder="Ex.: Capa do álbum, gravadora, ano"></div>
        <div class="a-field"><label>Texto alternativo (obrigatório)</label><input name="alt" type="text" value="${escAttr(im.alt)}" placeholder="Descreva o que a imagem mostra"><p class="a-hint">Numa partitura, diga a obra e os compassos.</p></div></fieldset>`).join('');
    };
    f.addEventListener('change', async ev => {
      if (ev.target.id === 'm-file') {
        const files = [...ev.target.files].slice(0, 3);
        const srcs = await Promise.all(files.map(file => uploadFile(file)));
        const old = images; images = srcs.map((src, i) => ({ src, caption: (old[i] || {}).caption || '', credit: (old[i] || {}).credit || '', alt: (old[i] || {}).alt || '' }));
        if (images.length > 1 && f.kind.value !== 'row') f.kind.value = 'row';
      }
      if (ev.target.name === 'kind' || ev.target.id === 'm-file') items();
    });
    items();
  }
  function quoteModal(fromSelection) {
    keepRange();
    const sel = savedRange ? savedRange.toString().trim() : '';
    eModal('Citação em bloco', `<div class="a-field"><label for="q-t">Texto da citação</label><textarea id="q-t" name="t" rows="4">${esc(sel)}</textarea></div><div class="a-field"><label for="q-s">Fonte (autor, obra)</label><input id="q-s" name="s" type="text" placeholder="Ex.: Agostinho, Confissões"></div>`, 'Inserir citação', f => {
      const t = f.t.value.trim(), s = f.s.value.trim();
      if (!t) return 'Escreva o texto da citação.'; if (!s) return 'Informe a fonte da citação.';
      restoreRange(); const blk = topBlock();
      const bq = `<blockquote><p>${esc(t)}</p><cite>${esc(s)}</cite></blockquote>`;
      if (blk && sel && blk.tagName === 'P' && blk.textContent.trim() === sel) { blk.outerHTML = bq; } else insertBlock(bq);
      normalizeBody(bodyEl()); touch(); return null;
    });
  }
  /** Aspas e traços se corrigem com um clique; o resto vira uma lista para quem escreve decidir. */
  function reviewModal() {
    const trial = bodyEl().cloneNode(true), n = fixElement(trial), list = reviewElement(bodyEl());
    const m = eModal('Revisar texto', `<p class="e-rev-sum">${n ? `${n} ${n === 1 ? 'sinal' : 'sinais'} para corrigir: aspas retas ou hífen no lugar de traço.` : 'Aspas e traços estão certos.'}</p>
      ${list.length ? `<p class="a-lab">Para você decidir</p><ul class="e-rev">${list.map((x, i) => `<li><div><strong>${esc(x.title)}</strong><span>${esc(x.text)}</span></div>${x.el ? `<button type="button" class="p-act" data-rev="${i}">Ver no texto</button>` : ''}</li>`).join('')}</ul>` : '<p class="a-hint">Nada mais para rever.</p>'}`,
      n ? 'Corrigir aspas e traços' : 'Fechar', () => {
        if (!n) return null;
        snapshot('Antes da revisão'); fixElement(bodyEl());
        [['title', '#e-title'], ['synopsis', '#e-sub']].forEach(([k, id]) => { const v = fixText(E[k] || ''); if (v !== E[k]) { E[k] = v; $(id).value = v; const side = k === 'synopsis' && $('#e-syn'); if (side) side.value = v; } });
        Object.keys(E.notes).forEach(k => { const d = document.createElement('div'); d.innerHTML = E.notes[k]; fixElement(d); E.notes[k] = d.innerHTML; });
        E.refs = E.refs.map(x => { const d = document.createElement('div'); d.innerHTML = x; fixElement(d); return d.innerHTML; });
        normalizeBody(bodyEl()); syncNotes(); paintNotes(); touch(); return null;
      });
    m.addEventListener('click', ev => {
      const b = ev.target.closest('[data-rev]'); if (!b) return;
      const el = list[+b.dataset.rev].el; m.remove(); el.scrollIntoView({ block: 'center' });
      const g = getSelection(), q = document.createRange(); q.selectNodeContents(el); g.removeAllRanges(); g.addRange(q);
    });
  }
  function noteModal() {
    keepRange();
    eModal('Nota de rodapé', `<div class="a-field"><label for="n-t">Texto da nota</label><textarea id="n-t" name="t" rows="4"></textarea><p class="a-hint">O número é automático e se ajusta se você mover ou apagar notas.</p></div>`, 'Inserir nota', f => {
      const t = f.t.value.trim(); if (!t) return 'Escreva o texto da nota.';
      restoreRange(); const s = getSelection(); const r = s.getRangeAt(0); r.collapse(false);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'fn'; b.dataset.nid = 'n' + Date.now(); b.setAttribute('contenteditable', 'false'); b.textContent = '0';
      r.insertNode(b); r.setStartAfter(b); r.collapse(true); s.removeAllRanges(); s.addRange(r);
      E.notes[b.dataset.nid] = esc(t); syncNotes(); touch(); return null;
    });
  }
  function linkModal() {
    keepRange();
    eModal('Link', `<div class="a-field"><label for="l-u">Endereço</label><input id="l-u" name="u" type="url" placeholder="https://"></div>`, 'Aplicar', f => {
      const u = f.u.value.trim(); if (!/^https?:\/\//i.test(u)) return 'Informe um endereço que comece com https://';
      restoreRange(); document.execCommand('createLink', false, u); touch(); return null;
    });
  }
  function grifo() {
    const s = getSelection(); if (!s.rangeCount || s.isCollapsed) return;
    const r = s.getRangeAt(0); const inside = (s.anchorNode.parentElement || {}).closest && s.anchorNode.parentElement.closest('mark.grifo');
    if (inside) { const p = inside.parentNode; while (inside.firstChild) p.insertBefore(inside.firstChild, inside); inside.remove(); }
    else { const mk = document.createElement('mark'); mk.className = 'grifo'; try { r.surroundContents(mk); } catch (e) { mk.appendChild(r.extractContents()); r.insertNode(mk); } }
    touch();
  }
  function toolbarAction(a) {
    const el = bodyEl(); toBody();
    if (a === 'bold' || a === 'italic') document.execCommand(a);
    else if (a === 'h2') { const b = topBlock(); document.execCommand('formatBlock', false, b && b.tagName === 'H2' ? 'P' : 'H2'); }
    else if (a === 'grifo') grifo();
    else if (a === 'quote') { quoteModal(true); return; }
    else if (a === 'note') { noteModal(); return; }
    else if (a === 'link') { linkModal(); return; }
    normalizeBody(el); syncNotes(); touch(); markTools();
  }
  /** Volta ao ponto em que se escrevia; sem ponto nenhum, vai para o fim do texto. */
  function toBody() {
    const el = bodyEl(), g = getSelection();
    if (g.rangeCount && el.contains(g.anchorNode)) { el.focus(); return; }
    if (!savedRange || !el.contains(savedRange.startContainer)) { savedRange = document.createRange(); savedRange.selectNodeContents(el.lastElementChild || el); savedRange.collapse(false); }
    restoreRange();
  }
  function markTools() {
    const bar = $('#e-tools'), el = bodyEl(), g = getSelection(); if (!bar || !el) return;
    const inside = g.rangeCount && el.contains(g.anchorNode); if (inside) savedRange = g.getRangeAt(0).cloneRange();
    const at = inside ? (g.anchorNode.nodeType === 1 ? g.anchorNode : g.anchorNode.parentElement) : null;
    const on = { bold: inside && document.queryCommandState('bold') && !at.closest('h2'), italic: inside && document.queryCommandState('italic') && !at.closest('blockquote'), h2: at && at.closest('h2'), quote: at && at.closest('blockquote'), grifo: at && at.closest('mark.grifo'), link: at && at.closest('a') };
    bar.querySelectorAll('[data-ea]').forEach(b => { b.classList.toggle('on', !!on[b.dataset.ea]); if ('need' in b.dataset) b.disabled = !(inside && !g.isCollapsed); });
  }
  const onSel = () => { if (A.step === 'painel' && P.page === 'editor' && E) markTools(); }; document.addEventListener('selectionchange', onSel); cleanups.push(() => document.removeEventListener('selectionchange', onSel));
  /* barra da imagem selecionada */
  function figBar() {
    let bar = $('#e-figbar'); if (bar) bar.remove();
    document.querySelectorAll('.fig.sel,.fig-row.sel').forEach(f => f.classList.remove('sel'));
    if (!selFig || !bodyEl().contains(selFig)) { selFig = null; return; }
    selFig.classList.add('sel');
    const meta = selFig.dataset.fig ? JSON.parse(selFig.dataset.fig) : null;
    const btn = (k, l, t) => `<button type="button" data-fb="${k}" title="${t || l}" aria-label="${t || l}">${l}</button>`;
    $('#e-host').insertAdjacentHTML('beforeend', `<div class="e-float e-figbar" id="e-figbar" role="toolbar" aria-label="Imagem">
      ${meta ? btn('edit', 'Editar') : ''}${meta && meta.kind !== 'row' ? ['p', 'm', 'g'].concat(meta.kind === 'text' ? ['l'] : []).map(k => btn(k, SIZES[k][0], 'Tamanho ' + SIZES[k].toLowerCase()).replace('<button', `<button class="${(meta.size === k || (k === 'g' && meta.size === 'l' && meta.kind !== 'text')) ? 'on' : ''}"`)).join('') : ''}
      ${meta && meta.kind === 'side' ? btn('side', meta.side === 'left' ? 'Para a direita' : 'Para a esquerda') : ''}${btn('up', 'Subir')}${btn('down', 'Descer')}${btn('del', 'Remover')}</div>`);
    const bar2 = $('#e-figbar'), r = selFig.getBoundingClientRect(), w = bar2.offsetWidth;
    bar2.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    bar2.style.top = Math.max(60, r.top - 46) + 'px';
  }
  function figAction(k) {
    const el = selFig; if (!el) return;
    if (k === 'del') { el.remove(); selFig = null; normalizeBody(bodyEl()); }
    else if (k === 'up' || k === 'down') { const sib = k === 'up' ? el.previousElementSibling : el.nextElementSibling; if (sib) k === 'up' ? sib.before(el) : sib.after(el); }
    else if (k === 'edit') { imageModal(el); return; }
    else { const meta = JSON.parse(el.dataset.fig);
      if (k === 'side') meta.side = meta.side === 'left' ? '' : 'left'; else meta.size = k;
      const n = buildFigure(meta); el.replaceWith(n); selFig = n; }
    syncNotes(); touch(); figBar();
  }
  /* ----- capa e cor ----- */
  function extractPalette(src, cb) {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 48, 48);
      const d = x.getImageData(0, 0, 48, 48).data, bins = {};
      for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4); const b = bins[k] || (bins[k] = { n: 0, r: 0, g: 0, b: 0 }); b.n++; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2]; }
      const cand = Object.values(bins).sort((p, q) => q.n - p.n).map(b => [b.r / b.n, b.g / b.n, b.b / b.n]).filter(c => lum(c.map(Math.round)) < 0.8);
      const out = [];
      for (const c of cand) { if (out.every(o => Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]) > 64)) out.push(c); if (out.length === 6) break; }
      cb(out.map(c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')));
    };
    im.src = src;
  }
  function openPreview() {
    const words = wordCount(), body = bodyEl().cloneNode(true);
    body.querySelectorAll('[contenteditable],[draggable]').forEach(n => { n.removeAttribute('contenteditable'); n.removeAttribute('draggable'); });
    body.querySelectorAll('.sel').forEach(n => n.classList.remove('sel'));
    const host0 = $('#e-host');
    aapi('preview', { method: 'POST', json: editorPayload('rascunho') }).then(() => { const fr = $('#e-frame'); if (fr) fr.src = '/previa?t=' + Date.now(); }).catch(er => { const fr = $('#e-frame'); if (fr) fr.srcdoc = '<p style="font:15px sans-serif;padding:24px">' + esc(er.message) + '</p>'; });
    const host = host0;
    host.insertAdjacentHTML('beforeend', `<div class="e-prev" role="dialog" aria-modal="true" aria-label="Visualização"><div class="e-prev-top"><button type="button" class="p-act" data-e="closeprev">← Voltar ao editor</button><span class="e-sp"></span><div class="e-seg" role="group" aria-label="Tamanho da tela"><button type="button" class="on" data-e="dev" data-w="100%">Computador</button><button type="button" data-e="dev" data-w="390px">Celular</button></div></div><div class="e-prev-stage"><iframe id="e-frame" title="Visualização do artigo"></iframe></div></div>`);
  }
  const cleanHtml = () => {
    const c = bodyEl().cloneNode(true);
    c.querySelectorAll('[contenteditable],[draggable]').forEach(n => { n.removeAttribute('contenteditable'); n.removeAttribute('draggable'); });
    c.querySelectorAll('.sel').forEach(n => n.classList.remove('sel'));
    // o navegador às vezes cria <div> em vez de parágrafo
    [...c.children].forEach(n => { if (n.tagName === 'DIV' && !n.className) { const q = document.createElement('p'); q.append(...n.childNodes); n.replaceWith(q); } });
    c.querySelectorAll('.fn').forEach(n => { n.textContent = '0'; n.removeAttribute('id'); });
    return c.innerHTML;
  };
  function editorPayload(status) {
    const html = cleanHtml(), nids = [...bodyEl().querySelectorAll('.fn')].map(b => b.dataset.nid), notes = {};
    nids.forEach(n => { notes[n] = E.notes[n] || ''; });
    return { status, title: E.title, synopsis: E.synopsis, theme: E.slug, type: E.type, cover: E.cover, bg: E.bg, openingNote: E.openingNote, noteAuthor: E.noteAuthor, cut: E.cut, audio: E.audio, audioDur: E.audioDur, audioSize: E.audioSize, focus: E.focus, color: E.color, palette: E.palette, authors: E.authors, date: E.date, gate: E.gate, access: E.access,
      html, notes, refs: E.refs.filter(r => String(r).replace(/<[^>]+>/g, '').trim()), versions: E.versions };
  }
  const popError = msg => { const old = $('#e-pop'); if (old) old.remove(); $('#e-host').insertAdjacentHTML('beforeend', `<div class="e-pop" id="e-pop" role="alert"><strong>Não foi possível salvar</strong><p>${esc(msg)}</p><button type="button" class="p-act" data-e="closepop">Entendi</button></div>`); };
  async function saveNow(status, okText) {
    const btns = [...adminEl.querySelectorAll('.e-top button')]; btns.forEach(b => { b.disabled = true; });
    try {
      clearTimeout(saveTimer); clearTimeout(siteTimer); snapshot('Salvo');
      E.rev = E.rev || 0; edStatus('busy', 'Publicando…');
      await sendArticle(status);
      leaveEditor(okText);
    } catch (err) { btns.forEach(b => { b.disabled = false; }); localKeep(E); edStatus('warn', 'Não foi publicado'); popError(err.message); }
  }
  const leaveEditor = text => {
    clearTimeout(saveTimer); clearTimeout(siteTimer);
    const sent = E && E.sent; P.page = 'lista'; P.view = 'todos'; if (text) toast(text); E = null; paintPanel();
    if (sent) loadList().then(() => { if (P.page === 'lista') paintPanel(); }).catch(() => {});
  };

  /* arrastar a capa nas prévias para reposicionar (destaque e card da página principal) */
  adminEl.addEventListener('pointerdown', ev => {
    const box = ev.target.closest && ev.target.closest('[data-crop-drag]');
    if (!box || !E) return;
    ev.preventDefault();
    const r = box.getBoundingClientRect(), aspect = E.coverAspect || 0.9;
    const imgW = Math.max(r.width, r.height * aspect), imgH = Math.max(r.height, r.width / aspect);
    const startX = ev.clientX, startY = ev.clientY, [fx, fy] = E.focus;
    box.setPointerCapture(ev.pointerId); box.classList.add('dragging');
    const move = e2 => {
      const nx = imgW > r.width ? fx - (e2.clientX - startX) / (imgW - r.width) * 100 : fx;
      const ny = imgH > r.height ? fy - (e2.clientY - startY) / (imgH - r.height) * 100 : fy;
      E.focus = [Math.max(0, Math.min(100, Math.round(nx))), Math.max(0, Math.min(100, Math.round(ny)))];
      adminEl.querySelectorAll('[data-crop-drag]').forEach(d => { d.style.backgroundPosition = `${E.focus[0]}% ${E.focus[1]}%`; });
      const dot = adminEl.querySelector('#e-cover i'); if (dot) { dot.style.left = E.focus[0] + '%'; dot.style.top = E.focus[1] + '%'; }
    };
    const up = () => { box.classList.remove('dragging'); box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up); touch(); };
    box.addEventListener('pointermove', move); box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  });
  /* eventos do editor */
  adminEl.addEventListener('mousedown', ev => { if (ev.target.closest('.e-float, .e-tools')) ev.preventDefault(); });
  adminEl.addEventListener('click', ev => {
    if (A.step !== 'painel' || P.page !== 'editor') return;
    const t = ev.target;
    const fb = t.closest('[data-fb]'); if (fb) { figAction(fb.dataset.fb); return; }
    const ea = t.closest('[data-ea]'); if (ea) { toolbarAction(ea.dataset.ea); return; }
    const b = t.closest('[data-e], [data-theme]');
    if (!b) {
      const f = t.closest('#e-body .fig, #e-body .fig-row'); const top = f && (f.closest('.fig-row') || f);
      if (top) { selFig = top; figBar(); } else if (selFig) { selFig = null; figBar(); }
      if (t.closest('#e-cover')) { const r = $('#e-cover').getBoundingClientRect(); E.focus = [Math.round((ev.clientX - r.left) / r.width * 100), Math.round((ev.clientY - r.top) / r.height * 100)]; paintCover(); touch(); }
      return;
    }
    if (b.dataset.theme) { E.slug = b.dataset.theme; if (!E.colorTouched) E.color = TCOL[E.slug]; adminEl.querySelectorAll('.e-theme').forEach(x => x.classList.toggle('on', x === b)); paintColor(); touch(); return; }
    const k = b.dataset.e;
    if (k === 'back') tryLeave();
    else if (k === 'local-use') { const c = localRead(E); if (c) { const { id, status, saved, sent, ...doc } = c.doc, versions = E.versions; Object.assign(E, doc, { versions }); paintEditor(); touch(); } }
    else if (k === 'local-drop') { localDrop(E); $('#e-note').innerHTML = ''; }
    else if (k === 'gotitle') { if (!roomy()) setPanel(false); $('#e-title').focus(); }
    else if (k === 'tab') openTab(b.dataset.tab, !b.closest('.e-tabs'));
    else if (k === 'mcancel') b.closest('.e-modal').remove();
    else if (k === 'fields') setPanel(!$('#e-app').classList.contains('fields'), true);
    else if (k === 'rmbg') { E.bg = ''; paintBg(); touch(); }
    else if (k === 'cut') { E.cut = b.dataset.c; paintCut(); touch(); }
    else if (k === 'rmaudio') { E.audio = ''; E.audioDur = 0; E.audioSize = 0; paintAudio(); touch(); }
    else if (k === 'addtheme') { const inp = $('#e-newtheme'); const n = (inp.value || '').trim(); if (!n) { inp.focus(); return; } aapi('themes', { method: 'POST', json: { name: n, color: $('#e-newtheme-color').value } }).then(r => { THEMES[r.theme.slug] = { name: r.theme.name }; TCOL[r.theme.slug] = r.theme.color; E.slug = r.theme.slug; if (!E.colorTouched) E.color = r.theme.color; paintEditor(); touch(); openTab('artigo', true); }).catch(() => inp.focus()); }
    else if (k === 'img') { toBody(); keepRange(); imageModal(null); }
    else if (k === 'quoteblock') quoteModal(false);
    else if (k === 'review') reviewModal();
    else if (k === 'footnote') { toBody(); keepRange(); noteModal(); }
    else if (k === 'preview') openPreview();
    else if (k === 'closeprev') { b.closest('.e-prev').remove(); }
    else if (k === 'dev') { b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('#e-frame').style.width = b.dataset.w; $('#e-frame').classList.toggle('phone', b.dataset.w !== '100%'); }
    else if (k === 'draft') { if (E.dirty) siteSave(true); else edStatus(...idleStatus()); }
    else if (k === 'publish') {
      const p = pending();
      if (p.length) { openTab('pub', true); const c = $('#s-check'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); return; }
      saveNow('publicado', E.status === 'publicado' ? 'Mudanças publicadas.' : 'Artigo publicado. A página inicial já mostra o mais recente.');
    }
    else if (k === 'closepop') $('#e-pop').remove();
    else if (k === 'color') { E.colorTouched = true; E.color = b.dataset.c; paintColor(); touch(); }
    else if (k === 'addteam') { const m = MEMBERS[+$('#e-au').value], role = $('#e-aur').value; if (m && !E.authors.some(p => p.name === m.name && p.role === role)) E.authors.push({ name: m.name, role, bio: m.bio, photo: m.photo, credit: m.photoCredit, member: m.id }); paintAuthors(); touch(); }
    else if (k === 'rmauthor') { E.authors.splice(+b.dataset.i, 1); paintAuthors(); touch(); }
    else if (k === 'newauthor') {
      let photo = '';
      const m = eModal('Autoria só para este artigo', `<div class="a-field"><label for="au-n">Nome</label><input id="au-n" name="n" type="text"></div>
        <div class="a-field"><label for="au-r">Papel</label><select id="au-r" name="r"><option value="autor">Autor</option><option value="original">Autor original</option><option value="tradutor">Tradutor</option></select></div>
        <div class="a-field"><label class="a-file e-up"><input type="file" id="au-f" accept="image/*">Foto (opcional)</label></div>
        <div class="a-field"><label for="au-b">Biografia</label><textarea id="au-b" name="b" rows="3" maxlength="400"></textarea></div>
        <div class="a-field"><label for="au-c">Crédito da foto</label><input id="au-c" name="c" type="text"></div>`, 'Adicionar', f => {
          if (!f.n.value.trim()) return 'Informe o nome.'; if (!f.b.value.trim()) return 'Escreva a biografia.';
          E.authors.push({ name: f.n.value.trim(), role: f.r.value, bio: f.b.value.trim(), photo, credit: f.c.value.trim() }); paintAuthors(); touch(); return null; });
      m.querySelector('#au-f').addEventListener('change', e2 => { if (e2.target.files[0]) uploadFile(e2.target.files[0], 'photo').then(u => { photo = u; }).catch(er => { m.querySelector('[data-merr]').textContent = er.message; }); });
    }
    else if (k === 'addref') { E.refs.push(''); paintNotes(); const l = adminEl.querySelectorAll('[data-ref]'); l[l.length - 1].focus(); touch(); }
    else if (k === 'rmref') { E.refs.splice(+b.dataset.i, 1); paintNotes(); touch(); }
    else if (k === 'restore') { const v = E.versions[+b.dataset.i]; E.openingNote = v.openingNote || ''; E.noteAuthor = v.noteAuthor || ''; E.title = v.title; E.synopsis = v.synopsis; E.html = v.html; E.color = v.color; E.notes = cleanClone(v.notes); E.refs = v.refs.slice(); const keep = E.versions; paintEditor(); E.versions = keep; touch(); }
  });
  adminEl.addEventListener('input', ev => {
    if (A.step !== 'painel' || P.page !== 'editor') return;
    const t = ev.target;
    if (t.dataset && t.dataset.ef) {
      const k = t.dataset.ef; E[k] = t.value; if (k === 'synopsis') { const c = $('#e-syn-c'); if (c) c.textContent = t.value.length; const other = t.id === 'e-sub' ? $('#e-syn') : $('#e-sub'); if (other) other.value = t.value; } touch();
    } else if (t.id === 'e-color') { E.colorTouched = true; E.color = t.value; paintColor(); touch(); }
    else if (t.id === 'e-hex') { let v = t.value.trim(); if (v && v[0] !== '#') v = '#' + v; if (hexOk(v)) { E.colorTouched = true; E.color = v.toLowerCase(); const s = $('#s-color'); const keep = t.selectionStart; paintColor(); const h = $('#e-hex'); h.focus(); h.setSelectionRange(keep, keep); touch(); } }
    else if (t.id === 'e-body') { normalizeBody(t); syncNotes(); touch(); }
    else if (t.dataset && t.dataset.nid && t.classList.contains('e-edit')) { E.notes[t.dataset.nid] = t.innerHTML; touch(); }
    else if (t.dataset && t.dataset.ref !== undefined) { E.refs[+t.dataset.ref] = t.innerHTML; touch(); }
  });
  adminEl.addEventListener('change', ev => {
    if (A.step !== 'painel' || P.page !== 'editor') return;
    const t = ev.target;
    if (t.dataset && t.dataset.ef && t.tagName === 'SELECT') { E[t.dataset.ef] = t.value; paintHero(); touch(); }
    if (t.dataset && t.dataset.eFile === 'bg' && t.files[0]) {
      const st = $('#e-status'); if (st) st.textContent = 'Enviando o fundo…';
      uploadFile(t.files[0]).then(url => { E.bg = url; paintBg(); touch(); }).catch(er => { if (st) st.textContent = er.message; });
    }
    if (t.dataset && t.dataset.eFile === 'audio' && t.files[0]) {
      const file = t.files[0], doc = E, say = text => { const s = $('#e-audio-st'); if (s && E === doc) s.textContent = text; };
      const lock = on => adminEl.querySelectorAll('.e-top [data-e="publish"]').forEach(x => { x.disabled = on; });
      // enquanto envia, publicar fica parado, para o artigo não ir sem o áudio
      lock(true); say('Enviando o áudio…');
      let sent = false;
      Promise.all([uploadAudio(file, p => { if (!sent) say(`Enviando o áudio… ${p}%`); }), audioSeconds(file)]).then(([url, secs]) => {
        sent = true; if (E !== doc) return;
        E.audio = url; E.audioDur = secs; E.audioSize = file.size; paintAudio(); touch();
      }).catch(er => say('Não foi possível enviar: ' + er.message)).finally(() => { if (E === doc) lock(false); });
    }
    if (t.id === 'e-audio-url') {
      const url = t.value.trim(), doc = E;
      if (url && !/^https:\/\//.test(url)) { const s = $('#e-audio-st'); if (s) s.textContent = 'O endereço precisa começar com https://'; return; }
      E.audio = url; E.audioDur = 0; E.audioSize = 0; paintAudio(); touch();
      if (url) { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => { if (E === doc && E.audio === url && isFinite(a.duration)) { E.audioDur = Math.round(a.duration); paintAudio(); touch(); } }; a.onerror = () => { const s = $('#e-audio-st'); if (s && E === doc) s.textContent = 'Não consegui abrir este áudio. Confira o endereço.'; }; a.src = url; }
    }
    if (t.dataset && t.dataset.eFile === 'cover' && t.files[0]) {
      const file = t.files[0], local = URL.createObjectURL(file); const st = $('#e-status'); if (st) st.textContent = 'Enviando a capa…';
      uploadFile(file).then(url => {
        E.cover = url; E.focus = [50, 45];
        extractPalette(local, p => { E.palette = p; if (!hexOk(E.color) || !E.palette.includes(E.color)) { const good = p.find(c => ratio(hexToRgb(c), [255, 255, 255]) >= 4.5) || p[0]; if (good && (!E.colorTouched)) E.color = good; } paintCover(); paintBg(); paintColor(); touch(); });
      }).catch(er => { if (st) st.textContent = er.message; });
    }
  });
  // colar mantém itálico, negrito, títulos, listas, citações e links; o resto da formatação sai
  adminEl.addEventListener('paste', ev => {
    if (!ev.target.closest || !ev.target.closest('#e-body')) return;
    ev.preventDefault();
    const html = ev.clipboardData.getData('text/html'), clean = html ? cleanPaste(html) : '';
    if (clean) document.execCommand('insertHTML', false, clean); else document.execCommand('insertText', false, ev.clipboardData.getData('text/plain'));
    bodyEl().querySelectorAll('span[style],font').forEach(n => n.replaceWith(...n.childNodes));
    normalizeBody(bodyEl()); syncNotes(); touch();
  });
  // aspas curvas enquanto se escreve
  adminEl.addEventListener('beforeinput', ev => {
    if (ev.inputType !== 'insertText' || (ev.data !== '"' && ev.data !== "'") || !ev.target.closest || !ev.target.closest('#e-body')) return;
    const g = getSelection(), b = topBlock(); if (!g.rangeCount || !b) return;
    const at = g.getRangeAt(0), before = document.createRange(); before.selectNodeContents(b); before.setEnd(at.startContainer, at.startOffset);
    ev.preventDefault(); document.execCommand('insertText', false, curly(ev.data, before.toString().slice(-1)));
  });
  adminEl.addEventListener('keydown', ev => {
    if (A.step !== 'painel' || P.page !== 'editor') return;
    if (ev.key === 'Escape') { const m = adminEl.querySelector('.e-modal:last-of-type'); const pv = adminEl.querySelector('.e-prev'); if (m) m.remove(); else if (pv) { pv.remove(); } else if (!roomy()) setPanel(false); return; }
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && ev.key.toLowerCase() === 's') { ev.preventDefault(); if (E.status === 'rascunho') siteSave(true); return; }
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && ev.key.toLowerCase() === 'k' && ev.target.id === 'e-body' && !getSelection().isCollapsed) { ev.preventDefault(); linkModal(); return; }
    if (ev.target.id === 'e-title' && ev.key === 'Enter') { ev.preventDefault(); $('#e-sub').focus(); }
    if (ev.target.id === 'e-sub' && ev.key === 'Enter') { ev.preventDefault(); bodyEl().focus(); }
    if (ev.target.dataset && ev.target.dataset.tab && ev.target.closest('.e-tabs') && /^Arrow(Left|Right)$/.test(ev.key)) { const l = TABS.map(x => x[0]), i = (l.indexOf(P.tab) + (ev.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length; ev.preventDefault(); openTab(l[i]); adminEl.querySelector(`.e-tabs [data-tab="${l[i]}"]`).focus(); }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.id === 'e-cover') { ev.preventDefault(); }
  });
  adminEl.addEventListener('dragstart', ev => { const f = ev.target.closest && ev.target.closest('#e-body > .fig, #e-body > .fig-row'); if (f) { dragFig = f; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', 'figura'); } });
  adminEl.addEventListener('dragover', ev => { if (dragFig && ev.target.closest && ev.target.closest('#e-body')) ev.preventDefault(); });
  adminEl.addEventListener('drop', ev => {
    if (!dragFig) return; const body = bodyEl(); if (!ev.target.closest('#e-body')) return;
    ev.preventDefault(); let tgt = ev.target; while (tgt && tgt.parentNode !== body) tgt = tgt.parentNode;
    if (tgt && tgt !== dragFig) { const r = tgt.getBoundingClientRect(); ev.clientY < r.top + r.height / 2 ? tgt.before(dragFig) : tgt.after(dragFig); }
    selFig = dragFig; dragFig = null; normalizeBody(body); syncNotes(); touch(); figBar();
  });
  adminEl.addEventListener('scroll', () => { if (selFig) figBar(); }, true);

  /* ---------- Admin: configurações e meu perfil (etapa 4, simulada) ---------- */
  const TEAM = { users: [], invites: [] };
  const teamList = () => [...TEAM.users, ...TEAM.invites];
  const SUBS = { rows: [], total: 0, pending: 0, sheet: false };
  async function loadCfg() {
    if (!isOwner()) return;
    try { const [t, s] = await Promise.all([aapi('team'), aapi('subscribers')]); TEAM.users = t.users; TEAM.invites = t.invites; Object.assign(SUBS, s); } catch (err) { /* a lista fica vazia */ }
  }
  Object.assign(P, { cfg: '', team: undefined, pw: false });
  const CFG_TABS = () => isOwner() ? [['textos', 'Textos do site'], ['leitores', 'Cadastro de leitores'], ['sobre', 'Imagem da equipe'], ['contato', 'Contato'], ['tipos', 'Tipos de artigo'], ['equipe', 'Equipe']] : fullConfig() ? [['textos', 'Textos do artigo'], ['sobre', 'Imagem da equipe'], ['contato', 'Contato'], ['tipos', 'Tipos de artigo']] : [['textos', 'Textos do artigo']];

  /* Textos do site: todos editáveis, só pelo dono */
  const FIRST = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.nodeValue.trim()) return n; return null; };
  const nodeText = el => { const n = FIRST(el); return n ? n.nodeValue.trim() : ''; };
  const setNodeText = (el, s) => { const n = FIRST(el); if (!n) { el.textContent = s; return; } const lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0]; n.nodeValue = lead + s + trail; };
  const TX = [];
  const txGet = x => (TXV[x.k] != null ? TXV[x.k] : x.def);
  const ART_G = 'Leitura do artigo', txAllowed = x => isOwner() || x.g === ART_G;
  const txForm = () => {
    const list = TX.filter(txAllowed), groups = [...new Set(list.map(x => x.g))];
    return `<p class="a-sub c-sub">${isOwner() ? 'Todos os textos fixos do site ficam aqui. Só o dono vê todos os grupos; dono, desenvolvedor e editores editam os textos da página de artigo.' : 'Os textos fixos da página de artigo ficam aqui, como "Por:", "Continue lendo" e os links de voltar.'} Edite, salve e o site já mostra a mudança. "Restaurar" volta ao texto original.</p>
    <form data-cform="textos" novalidate>${groups.map(g => `<fieldset class="c-grp"><legend>${g}</legend>${g === 'Política de privacidade' ? `<p class="a-hint">${privPending() ? `Ainda há ${privPending()} trecho(s) com [PREENCHER] na página. Troque cada um pelo dado real antes de o site ir ao ar.` : 'Nenhum [PREENCHER] restante.'}</p>` : ''}${list.filter(x => x.g === g).map(x => { const v = txGet(x), long = x.m || v.length > 70;
      return `<div class="a-field"><label for="tx-${x.k}">${esc(x.l)}</label>${long ? `<textarea id="tx-${x.k}" name="${x.k}" rows="${x.k === 's-writers' || x.k === 'plede' || /^p\dx$/.test(x.k) ? 4 : 2}" maxlength="2000">${esc(v)}</textarea>` : `<input id="tx-${x.k}" name="${x.k}" type="text" value="${esc(v)}" maxlength="120">`}
        <button type="button" class="p-act c-rest" data-cact="rest" data-k="${x.k}">Restaurar</button></div>`; }).join('')}</fieldset>`).join('')}
      <div class="c-stick">${cfgSave('Salvar textos')}</div></form>`;
  };
  const cfgField = (id, label, inner, hint) => `<div class="a-field"><label for="${id}">${label}</label>${inner}${hint ? `<p class="a-hint">${hint}</p>` : ''}<p class="a-err" id="${id}-err" role="alert"></p></div>`;
  const cfgSave = (label = 'Salvar alterações') => `<button class="a-btn c-save" type="submit">${label}</button>`;
  function configHtml() {
    if (!CFG_TABS().some(([k]) => k === P.cfg)) P.cfg = CFG_TABS()[0][0];
    const tabs = `<div class="c-tabs" role="tablist">${CFG_TABS().map(([k, l]) => `<button type="button" role="tab" aria-selected="${P.cfg === k}" class="${P.cfg === k ? 'on' : ''}" data-ctab="${k}">${l}</button>`).join('')}</div>`;
    const siteLink = '<a class="a-link" href="#sobre">Ver a página Sobre</a>';
    let body = '';
    if (P.cfg === 'textos') {
      body = txForm();
    } else if (P.cfg === 'leitores' && isOwner()) {
      const cols = ['Data e hora', 'E-mail', 'WhatsApp', 'Tema', 'Artigo', 'Origem', 'Consentimento'];
      body = `<p class="a-sub c-sub">Regras do formulário que pede e-mail e WhatsApp aos leitores. Texto curto mostra uma caixa no fim, texto médio mostra uma no meio e outra no fim, e texto longo corta a leitura até o cadastro. Quem já se cadastrou neste aparelho não vê mais nada disso.</p>
        <form data-cform="leitores" novalidate>
        ${cfgField('lt-short', 'Texto curto: até quantas palavras', `<input id="lt-short" name="short" type="number" min="50" max="2000" value="${SUBCFG.short}">`, 'Abaixo disso, só a caixa do fim do texto.')}
        ${cfgField('lt-long', 'Texto longo: a partir de quantas palavras', `<input id="lt-long" name="long" type="number" min="100" max="10000" value="${SUBCFG.long}">`, `Hoje equivale a cerca de ${Math.max(1, Math.round(SUBCFG.long / WPM))} ${Math.round(SUBCFG.long / WPM) <= 1 ? 'minuto' : 'minutos'} de leitura. A partir daqui o cadastro é exigido para continuar.`)}
        ${cfgField('lt-cut', 'Onde o texto é cortado (% do artigo)', `<input id="lt-cut" name="cut" type="number" min="10" max="80" value="${SUBCFG.cut}">`)}
        <div class="a-field"><label class="e-chk"><input type="checkbox" name="wareq"${SUBCFG.waReq ? ' checked' : ''}> WhatsApp obrigatório</label><p class="a-hint">Desligado, só o e-mail é obrigatório e o WhatsApp é opcional.</p></div>
        ${cfgSave()}</form>
        <hr class="e-hr"><h3 class="c-h3">Planilha do Google</h3>
        <p class="a-sub c-sub">${SUBS.sheet ? 'Cada novo cadastro é enviado para a planilha do Google configurada. Abaixo estão os cadastros mais recentes guardados no site.' : 'A planilha do Google ainda não está configurada (faltam as variáveis GOOGLE_* na Vercel). Os cadastros ficam guardados no site e são enviados quando ela for configurada.'}</p>
        <p class="a-hint">${SUBS.total} ${SUBS.total === 1 ? 'cadastro' : 'cadastros'} no total${SUBS.pending ? `, ${SUBS.pending} ainda não enviado${SUBS.pending === 1 ? '' : 's'} à planilha` : ''}.</p>
        <div class="c-sheet" role="region" aria-label="Cadastros de leitores" tabindex="0"><table><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${SUBS.rows.length ? SUBS.rows.map(r => `<tr><td>${esc(r.t)}</td><td>${esc(r.email)}</td><td>${esc(r.wa || '')}</td><td>${esc(r.tema)}</td><td>${esc(r.artigo)}</td><td>${esc(r.origem)}</td><td>${esc(r.consent)}</td></tr>`).join('') : `<tr><td colspan="7" class="c-empty">Nenhum cadastro ainda.</td></tr>`}</tbody></table></div>
        <div class="c-row"><button type="button" class="e-btn" data-cact="syncsheet"${SUBS.sheet && SUBS.pending ? '' : ' disabled'}>Enviar pendentes para a planilha</button></div>`;
    } else if (P.cfg === 'sobre') {
      const team = P.team !== undefined ? P.team : ABOUT.team;
      body = `<form data-cform="sobre" novalidate>
        <div class="a-field"><span class="a-lab">Imagem da equipe</span>
          <div class="c-team">${team ? `<img src="${team}" alt="Imagem da equipe">` : '<span>Nenhuma imagem enviada. A página mostra um espaço reservado.</span>'}</div>
          <label class="a-file e-up"><input type="file" id="c-team" accept="image/png,image/webp,image/jpeg">${team ? 'Trocar imagem' : 'Enviar imagem'}</label>${team ? '<button type="button" class="p-act" data-cact="rmteam">Remover imagem</button>' : ''}
          <p class="a-hint">PNG com fundo transparente, com pelo menos 1600 px de largura, para ficar nítida em telas grandes. Aparece na página Sobre.</p><p class="a-err" id="c-team-err" role="alert"></p></div>
        ${cfgSave()}<p class="a-links c-sitelink">${siteLink}</p></form>`;
    } else if (P.cfg === 'contato') {
      const mail = CONTACT.replace(/^mailto:/, '');
      body = `<form data-cform="contato" novalidate>
        ${cfgField('c-mail', 'E-mail de contato', `<input id="c-mail" name="mail" type="email" value="${esc(mail)}" placeholder="contato@seudominio.com.br" spellcheck="false">`, 'Usado no rodapé e na página Sobre. Deixe em branco para esconder. O texto que acompanha o e-mail fica em Textos do site.')}
        ${cfgSave()}<p class="a-links c-sitelink">${siteLink}</p></form>`;
    } else if (P.cfg === 'tipos') {
      body = `<p class="a-sub c-sub">Os tipos aparecem nos cards, na abertura do artigo e na lista "Ver todos". O primeiro, "Artigo", é o padrão e não pode ser removido.</p>
        <ul class="c-types">${TYPES.map((t, i) => { const n = PA.filter(a => a.type === t).length; return `<li><form data-cform="tipo" data-i="${i}" novalidate><label class="sr" for="tp-${i}">Nome do tipo</label><input id="tp-${i}" name="n" type="text" value="${esc(t)}" ${i ? '' : 'readonly'} maxlength="24"><span class="c-n">${n} ${n === 1 ? 'artigo' : 'artigos'}</span>${i ? `<button class="p-act" type="submit">Renomear</button><button type="button" class="p-act danger" data-cact="rmtipo" data-i="${i}">Remover</button>` : '<span class="c-lock">Padrão</span>'}</form></li>`; }).join('')}</ul>
        <p class="a-err" id="tp-err" role="alert"></p>
        <form data-cform="tipo-add" class="c-add" novalidate><label class="sr" for="tp-new">Novo tipo</label><input id="tp-new" name="n" type="text" placeholder="Novo tipo, por exemplo Crítica" maxlength="24"><button class="e-btn" type="submit">Adicionar tipo</button></form>`;
    } else if (P.cfg === 'equipe' && isOwner()) {
      body = `<p class="a-sub c-sub">Só o dono convida e remove acessos. Não existe cadastro aberto: cada pessoa entra por convite, que vale 7 dias.</p>
        <ul class="c-members">${teamList().map((m, i) => `<li><span class="ava">${initial(m.name)}</span><span class="c-who">${esc(m.name)}<small>${esc(m.email)}</small></span><span class="p-state${m.state === 'convite' ? ' draft' : ''}">${m.role}${m.state === 'convite' ? ' · convite enviado' : ''}</span>
          ${m.role === 'Dono' ? '' : m.state === 'convite' ? `<button type="button" class="p-act" data-cact="resend" data-i="${i}">Reenviar</button><button type="button" class="p-act danger" data-cact="cancel" data-i="${i}">Cancelar convite</button>` : `<button type="button" class="p-act danger" data-cact="rmmember" data-i="${i}">Remover acesso</button>`}</li>`).join('')}</ul>
        <form data-cform="convite-add" class="c-invite" novalidate><h3>Convidar alguém</h3>
          ${cfgField('iv-mail', 'E-mail', '<input id="iv-mail" name="mail" type="email" spellcheck="false">')}
          ${cfgField('iv-role', 'Papel', '<select id="iv-role" name="role"><option>Editor</option><option>Desenvolvedor</option></select>', 'O editor escreve e publica. O desenvolvedor também acessa as Configurações. O dono é único.')}
          ${cfgSave('Enviar convite')}</form>`;
    }
    return `<div class="p-head"><h2>${fullConfig() ? 'Configurações' : 'Textos do artigo'}</h2></div>${CFG_TABS().length > 1 ? tabs : ''}<div class="c-panel" role="tabpanel">${body}</div>`;
  }
  function perfilHtml() {
    const u = A.user, photo = A.photo;
    return `<div class="p-head"><h2>Meu perfil</h2></div>
      <div class="c-panel">
      <form data-cform="perfil" novalidate>
        <div class="a-field"><span class="a-lab">Foto</span><div class="a-photo"><span class="ava a-prev" id="pf-prev"${photo ? ` style="background-image:url(${photo})"` : ''}>${photo ? '' : initial(u.name)}</span>
          <label class="a-file"><input type="file" id="pf-foto" accept="image/*">${photo ? 'Trocar foto' : 'Escolher foto'}</label>${photo ? '<button type="button" class="p-act" data-cact="rmfoto">Remover foto</button>' : ''}</div><p class="a-hint">Uma imagem quadrada, com o rosto centralizado, funciona melhor.</p></div>
        ${cfgField('pf-nome', 'Nome como aparece nos artigos', `<input id="pf-nome" name="nome" type="text" value="${esc(u.name)}" autocomplete="name">`)}
        ${cfgField('pf-bio', 'Crie sua biografia', `<textarea id="pf-bio" name="bio" rows="4" maxlength="400">${esc(A.bio || '')}</textarea>`, `<span id="pf-c">${(A.bio || '').length}</span>/400 caracteres.`)}
        ${cfgField('pf-cred', 'Crédito da foto (opcional)', `<input id="pf-cred" name="cred" type="text" value="${esc(A.photoCredit || '')}">`)}
        <div class="a-field"><span class="a-lab">Assim aparece nos artigos</span><div class="c-card"><span class="ava"${photo ? ` style="background-image:url(${photo})"` : ''}>${photo ? '' : initial(u.name)}</span><div><strong>${esc(u.name)}</strong><small>Autoria</small><p>${esc(A.bio || 'Sua biografia aparece aqui.')}</p>${A.photoCredit ? `<small>Foto: ${esc(A.photoCredit)}</small>` : ''}</div></div></div>
        <div class="a-field"><span class="a-lab">E-mail de acesso</span><p class="c-ro">${esc(A.email || '')} · ${esc(u.role)}</p><p class="a-hint">Para trocar o e-mail ou o papel, fale com o dono.</p></div>
        ${cfgSave('Salvar perfil')}</form>
      <hr class="e-hr">
      <h3 class="c-h3">Senha e segurança</h3>
      ${P.pw ? `<form data-cform="senha" novalidate>${pwField('pw-a', 'Senha atual', 'current-password')}${pwField('pw-n', 'Nova senha', 'new-password')}${pwField('pw-c', 'Repita a nova senha', 'new-password')}<div class="c-row">${cfgSave('Salvar nova senha')}<button type="button" class="p-act" data-cact="pwclose">Cancelar</button></div></form>`
        : '<p class="a-sub c-sub">Use pelo menos 10 caracteres.</p><button type="button" class="e-btn" data-cact="pwopen">Alterar senha</button>'}
      <p class="a-sub c-sub c-dev">Ao marcar “Confiar neste dispositivo” na entrada, o código por e-mail não é pedido por 30 dias neste aparelho.</p>
      <div class="c-row"><button type="button" class="e-btn" data-cact="signall">Sair de todos os dispositivos</button></div>
      </div>`;
  }
  const privPending = () => [...Array(8)].map((_, i) => RT('p' + (i + 1) + 'x') + ' ' + RT('p' + (i + 1) + 't')).join(' ').concat(' ', RT('plede'), ' ', RT('pnote')).match(/\[PREENCHER/g)?.length || 0;
  const paintAbout = () => {};
  const paintFeature = () => {};
  const cfgToast = t => { toast(t); paintPanel(); };
  const setCErr = (id, m) => { const e = $('#' + id); if (e) e.textContent = m || ''; };
  adminEl.addEventListener('submit', async ev => {
    const f = ev.target, kind = f.dataset && f.dataset.cform; if (!kind) return;
    ev.preventDefault(); const v = n => (f.elements[n] ? f.elements[n].value : '').trim();
    const go = async (fn, okText) => { try { await fn(); cfgToast(okText); } catch (err) { toast(esc(err.message)); paintPanel(); } };
    if (kind === 'sobre') {
      const team = P.team !== undefined ? P.team : ABOUT.team;
      await go(async () => { await aapi('settings/about', { method: 'PUT', json: { team } }); ABOUT.team = team || ''; P.team = undefined; }, 'Imagem da equipe salva. Já aparece no site.');
    } else if (kind === 'leitores') {
      if (!isOwner()) return;
      const s = +f.elements.short.value, l = +f.elements.long.value, c = +f.elements.cut.value;
      if (!(s >= 50 && s <= 2000)) { setCErr('lt-short-err', 'Use um valor entre 50 e 2000.'); return; } setCErr('lt-short-err', '');
      if (!(l > s && l <= 10000)) { setCErr('lt-long-err', 'O limite de texto longo precisa ser maior que o de texto curto.'); return; } setCErr('lt-long-err', '');
      if (!(c >= 10 && c <= 80)) { setCErr('lt-cut-err', 'Use um valor entre 10 e 80.'); return; } setCErr('lt-cut-err', '');
      const cfg = { short: s, long: l, cut: c, waReq: f.elements.wareq.checked };
      await go(async () => { await aapi('settings/subscribe', { method: 'PUT', json: cfg }); Object.assign(SUBCFG, cfg); }, 'Regras do cadastro salvas. Valem já na próxima abertura de um artigo.');
    } else if (kind === 'contato') {
      const m = v('mail'); if (m && !mailOk(m)) { setCErr('c-mail-err', 'Informe um e-mail válido.'); return; }
      await go(async () => { await aapi('settings/contact', { method: 'PUT', json: { mail: m } }); CONTACT = m ? 'mailto:' + m : ''; }, 'Contato atualizado. Já aparece no site.');
    } else if (kind === 'textos') {
      const values = {}; TX.forEach(x => { if (txAllowed(x) && f.elements[x.k]) values[x.k] = f.elements[x.k].value.trim(); });
      await go(async () => { await aapi('texts', { method: 'PUT', json: { values } }); Object.assign(TXV, values); }, 'Textos salvos. O site já mostra as mudanças.');
    } else if (kind === 'tipo') {
      const i = +f.dataset.i, n = v('n');
      if (!n) { setCErr('tp-err', 'O nome do tipo não pode ficar vazio.'); return; }
      await go(async () => { await aapi('types/' + i, { method: 'PUT', json: { name: n } }); TYPES[i] = n; await loadList(); }, 'Tipo renomeado.');
    } else if (kind === 'tipo-add') {
      const n = v('n'); if (!n) { setCErr('tp-err', 'Escreva o nome do novo tipo.'); return; }
      await go(async () => { await aapi('types', { method: 'POST', json: { name: n } }); TYPES.push(n); }, 'Tipo adicionado.');
    } else if (kind === 'convite-add') {
      const m = v('mail').toLowerCase(); if (!mailOk(m)) { setCErr('iv-mail-err', 'Informe um e-mail válido.'); return; }
      await go(async () => { await aapi('team/invite', { method: 'POST', json: { mail: m, role: v('role') } }); await loadCfg(); }, 'Convite enviado. Vale por 7 dias.');
    } else if (kind === 'perfil') {
      if (!v('nome')) { setCErr('pf-nome-err', 'Informe seu nome.'); return; }
      if (!v('bio')) { setCErr('pf-bio-err', 'Escreva sua biografia.'); return; }
      await go(async () => { await aapi('profile', { method: 'PUT', json: { name: v('nome'), bio: v('bio'), photo: A.photo, photoCredit: v('cred') } }); A.user = Object.assign({}, A.user, { name: v('nome') }); A.bio = v('bio'); A.photoCredit = v('cred'); await loadMembers(); }, 'Perfil salvo. Vale para os próximos artigos que você assinar.');
    } else if (kind === 'senha') {
      const a = f.elements['pw-a'].value, n = f.elements['pw-n'].value, c = f.elements['pw-c'].value; let ok = true;
      if (!a) { setCErr('pw-a-err', 'Informe a senha atual.'); ok = false; } else setCErr('pw-a-err', '');
      if (n.length < 10) { setCErr('pw-n-err', 'Use pelo menos 10 caracteres.'); ok = false; } else setCErr('pw-n-err', '');
      if (c !== n) { setCErr('pw-c-err', 'As senhas não são iguais.'); ok = false; } else setCErr('pw-c-err', '');
      if (!ok) return;
      try { await api('/api/auth/change-password', { method: 'POST', json: { currentPassword: a, newPassword: n, revokeOtherSessions: true } }); P.pw = false; cfgToast('Senha alterada. Os outros dispositivos foram desconectados.'); }
      catch (err) { setCErr('pw-a-err', 'A senha atual não confere.'); }
    }
  });
  adminEl.addEventListener('click', ev => {
    if (A.step !== 'painel' || (P.page !== 'config' && P.page !== 'perfil')) return;
    const t = ev.target.closest('[data-ctab],[data-cact]'); if (!t) return;
    if (t.dataset.ctab) { P.cfg = t.dataset.ctab; P.team = undefined; paintPanel(); const b = $('#p-body'); if (b) b.focus({ preventScroll: true }); return; }
    const k = t.dataset.cact, i = +t.dataset.i;
    const go = async (fn, okText) => { try { await fn(); cfgToast(okText); } catch (err) { toast(esc(err.message)); paintPanel(); } };
    if (k === 'rest') { const x = TX.find(z => z.k === t.dataset.k), el = $('#tx-' + x.k); if (x && el) el.value = x.def; return; }
    if (k === 'syncsheet') { go(async () => { const r = await aapi('subscribers/sync', { method: 'POST', json: {} }); await loadCfg(); if (!r.configured) throw new Error('A planilha do Google ainda não está configurada.'); }, 'Cadastros pendentes enviados à planilha.'); return; }
    if (k === 'rmteam') { P.team = ''; paintPanel(); }
    else if (k === 'rmtipo') { go(async () => { await aapi('types/' + i, { method: 'DELETE' }); TYPES.splice(i, 1); }, 'Tipo removido.'); }
    else if (k === 'resend') { const m = teamList()[i]; go(() => aapi('team/invite/' + m.id + '/resend', { method: 'POST', json: {} }), 'Convite reenviado. Vale por mais 7 dias.'); }
    else if (k === 'cancel') { const m = teamList()[i]; go(async () => { await aapi('team/invite/' + m.id, { method: 'DELETE' }); await loadCfg(); }, 'Convite cancelado.'); }
    else if (k === 'rmmember') { const m = teamList()[i]; P.confirm = null; eConfirm(`Remover o acesso de ${m.name}?`, 'Essa pessoa deixa de entrar no admin. Os artigos que ela escreveu continuam no site com a autoria dela.', 'Remover acesso', () => { go(async () => { await aapi('team/user/' + m.id, { method: 'DELETE' }); await loadCfg(); }, 'Acesso removido.'); }); }
    else if (k === 'rmfoto') { A.photo = ''; paintPanel(); }
    else if (k === 'pwopen') { P.pw = true; paintPanel(); const f = $('#pw-a'); if (f) f.focus(); }
    else if (k === 'pwclose') { P.pw = false; paintPanel(); }
    else if (k === 'signall') { api('/api/auth/revoke-sessions', { method: 'POST', json: {} }).catch(() => {}).then(() => api('/api/auth/sign-out', { method: 'POST', json: {} }).catch(() => {})).then(() => { A.user = null; P.page = 'lista'; adminGo('login', 'Você saiu de todos os dispositivos.'); }); }
  });
  function eConfirm(title, text, ok, fn) {
    adminEl.insertAdjacentHTML('beforeend', `<div class="p-modal" role="dialog" aria-modal="true" aria-labelledby="cf-t"><div class="p-card"><h2 id="cf-t">${esc(title)}</h2><p>${esc(text)}</p><div class="p-btns"><button type="button" class="p-act" data-cfno>Cancelar</button><button type="button" class="a-btn p-del" data-cfyes>${ok}</button></div></div></div>`);
    const m = adminEl.lastElementChild; m.querySelector('[data-cfno]').focus();
    m.addEventListener('click', e => { if (e.target.closest('[data-cfno]')) m.remove(); else if (e.target.closest('[data-cfyes]')) { m.remove(); fn(); } });
  }
  adminEl.addEventListener('change', async ev => {
    const t = ev.target; if (A.step !== 'painel') return;
    const read = file => uploadFile(file, t.id === 'pf-foto' ? 'photo' : '').catch(err => { setCErr(t.id === 'c-team' ? 'c-team-err' : 'pf-nome-err', err.message); throw err; });
    if (t.id === 'c-team' && t.files[0]) {
      const src = await read(t.files[0]); const im = new Image();
      im.onload = () => { P.team = src; paintPanel(); const warn = []; if (im.naturalWidth < 1600) warn.push(`A imagem tem ${im.naturalWidth} px de largura. Para ficar nítida, use pelo menos 1600 px.`); if (!/png/i.test(t.files[0].type)) warn.push('Prefira PNG com fundo transparente.'); setCErr('c-team-err', warn.join(' ')); };
      im.src = src;
    } else if (t.id === 'pf-foto' && t.files[0]) { A.photo = await read(t.files[0]); const keep = { n: $('#pf-nome').value, b: $('#pf-bio').value, c: $('#pf-cred').value }; paintPanel(); $('#pf-nome').value = keep.n; $('#pf-bio').value = keep.b; $('#pf-cred').value = keep.c; }
  });
  adminEl.addEventListener('input', ev => { if (ev.target.id === 'pf-bio') $('#pf-c').textContent = ev.target.value.length; });

  /* ---------- início ---------- */
  (async () => {
    if (A.step === 'convite') { try { await aapi('invite/' + encodeURIComponent(A.token)); } catch (e) { A.step = 'vencido'; } paintAdmin(); return; }
    if (A.step === 'redefinir') { if (!A.token) { A.step = 'esqueci'; A.note = 'Este link não é válido. Peça um novo.'; } paintAdmin(); return; }
    try { await enterPanel(); } catch (e) { A.step = 'login'; paintAdmin(); }
  })();
  return () => cleanups.forEach(f => f());
}
