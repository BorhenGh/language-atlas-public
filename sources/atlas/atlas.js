/* ==========================================================================
   Language Atlas — composants communs et moteurs, JavaScript natif.
   Données (script#donnees) → configuration (CONFIG) → état (state) → rendu (composants).
   Les moteurs de quiz et d'exercices reprennent la logique des pages d'origine.
   ========================================================================== */
(() => {
'use strict';
const DATA = JSON.parse(document.getElementById('donnees').textContent);
// Page réelle : une langue et un module par fichier (DATA.page). Sinon : prototype, tout dans une seule page.
const MULTI = !!DATA.page;

/* ---------- Configuration générique : langue × module ---------- */
const CONFIG = {
  langs: {
    en: { label: 'Anglais', short: 'EN', dossier: 'Anglais', suffix: 'EN', name: 'anglais', adj: 'anglaise', other: 'fr', voice: 'Sonia', re: /^en/i, pref: /GB/ },
    fr: { label: 'Français', short: 'FR', dossier: 'Francais', suffix: 'FR', name: 'français', adj: 'française', other: 'en', voice: 'Denise', re: /^fr/i, pref: /FR/ },
  },
  modules: {
    vocabulaire: { label: 'Vocabulaire', file: 'Vocabulaire', icon: 'book', nav: 'Collections et thèmes', search: 'Chercher un mot, aussi en arabe' },
    grammaire: { label: 'Grammaire', file: 'Grammaire', icon: 'rule', nav: 'Chapitres et règles', search: 'Chercher une règle ou un exemple' },
    conjugaison: { label: 'Conjugaison', file: 'Conjugaison', icon: 'clock', nav: 'Temps et structures', search: 'Chercher un temps ou un verbe' },
  },
};
const MODS = Object.keys(CONFIG.modules);

/* ---------- Icônes ---------- */
const I = {
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>',
  rule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h13"/><circle cx="19" cy="12" r="2"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  spk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
};

/* ---------- Outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// recherche : sans accents, sans voyelles arabes (tashkil), alef et ya unifiés
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim();
const text = (html, ar) => { const d = document.createElement('div'); d.innerHTML = html; d.querySelectorAll(ar ? 'input,button' : '.ar,input,button').forEach(x => x.remove()); d.querySelectorAll('td,th,li,p,h3,div').forEach(x => x.append(' ')); return d.textContent.replace(/\s+/g, ' ').trim(); };

/* ---------- Stockage local ----------
   Pages réelles : mêmes clés que les anciennes pages (vocab-connus-, vocab-melange-, vocab-voix-, cours-compris-),
   donc la progression déjà faite est reprise. Clés nouvelles : atlas-etat (thème), atlas-vitesse (vitesse de la voix), atlas-traductions (masquees ou visibles, pour les 6 pages).
   Prototype : préfixe à part, il ne touche pas la progression des vraies pages. */
const Store = {
  p: MULTI ? '' : 'atlas-proto:', ok: true,
  raw(k, d = '') { try { const v = localStorage.getItem(this.p + k); return v == null ? d : v; } catch (e) { this.ok = false; return d; } },
  setRaw(k, v) { try { localStorage.setItem(this.p + k, v); } catch (e) { this.ok = false; } },
  get(k, d) { try { const v = localStorage.getItem(this.p + k); return v == null ? d : JSON.parse(v); } catch (e) { this.ok = false; return d; } },
  set(k, v) { try { localStorage.setItem(this.p + k, JSON.stringify(v)); } catch (e) { this.ok = false; } },
};

/* ---------- État ---------- */
const saved = Store.get(MULTI ? 'atlas-etat' : 'etat', {}) || {};
const state = {
  lang: MULTI ? DATA.page.lang : CONFIG.langs[saved.lang] ? saved.lang : 'en',
  module: MULTI ? DATA.page.module : CONFIG.modules[saved.module] ? saved.module : 'vocabulaire',
  theme: saved.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  vocab: { th: null, i: 0, mode: 'learn', hide: Store.raw('atlas-traductions') === 'masquees', shown: '' },
  cours: { vue: 'accueil' },
  search: '', sheet: false, open: {},
};
const fromHash = () => { const [l, m] = location.hash.slice(1).split('/'); if (CONFIG.langs[l]) state.lang = l; if (CONFIG.modules[m]) state.module = m; };
if (!MULTI) fromHash();
const saveState = () => MULTI ? Store.set('atlas-etat', { theme: state.theme }) : Store.set('etat', { lang: state.lang, module: state.module, theme: state.theme });
const L = () => CONFIG.langs[state.lang];
const OTHER = () => L().other;

/* ---------- Audio : Web Speech, jamais une voix d'une autre langue ---------- */
const Voice = {
  can: 'speechSynthesis' in window, all: [], ready: false,
  load() { try { this.all = window.speechSynthesis.getVoices(); } catch (e) { this.all = []; } if (this.all.length) this.ready = true; AudioSettings.fill(); },
  rank(v, lg) { const c = CONFIG.langs[lg]; return (new RegExp(c.voice, 'i').test(v.name) ? -3 : 0) + (/natural|online|neural/i.test(v.name) ? 0 : /google/i.test(v.name) ? 2 : 4) + (c.pref.test(v.lang) ? 0 : 1); },
  list(lg = state.lang) { const c = CONFIG.langs[lg]; return this.all.filter(v => c.re.test(v.lang)).sort((a, b) => this.rank(a, lg) - this.rank(b, lg)); },
  pick(lg = state.lang) { const l = this.list(lg), n = Store.raw('vocab-voix-' + lg); return l.find(v => v.name === n) || l[0] || null; },
  speak(t, slow) {
    if (!this.can || !t) return;
    if (!this.all.length) this.load();
    const v = this.pick();
    if (!v) { AudioSettings.open(true); return; }
    try {
      const s = window.speechSynthesis; s.cancel();
      const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang;
      const r = Store.get('atlas-vitesse', 0.95); u.rate = slow ? Math.max(0.5, r * 0.65) : r; s.speak(u);
    } catch (e) { /* rien */ }
  },
};
const AudioSettings = {
  open(force) { const p = $('#pop-audio'), b = $('#btn-audio'); const on = force || p.hidden; p.hidden = !on; b.setAttribute('aria-expanded', on); if (on) this.fill(); },
  close() { $('#pop-audio').hidden = true; $('#btn-audio').setAttribute('aria-expanded', 'false'); },
  fill() {
    const s = $('#voice'), w = $('#novoice'), r = $('#rate'); if (!s) return;
    const l = Voice.list(), cur = Voice.pick();
    $('#pop-lang').textContent = L().name;
    if (!Voice.can) { s.innerHTML = '<option>synthèse vocale absente</option>'; s.disabled = true; w.hidden = false; w.innerHTML = '<b>Pas de son dans ce navigateur.</b> Ouvre la page dans Edge ou Chrome.'; return; }
    if (!l.length) { s.innerHTML = `<option>${Voice.ready ? 'aucune voix ' + L().adj : 'recherche…'}</option>`; s.disabled = true; w.hidden = !Voice.ready;
      w.innerHTML = `<b>Pas de voix ${L().adj} ici.</b> Ouvre la page dans Edge (voix ${L().voice}) ou Chrome, ou ajoute une voix à Windows : Paramètres → Heure et langue → Voix.`; return; }
    s.disabled = false; w.hidden = true;
    s.innerHTML = l.map(v => `<option value="${esc(v.name)}"${cur && v.name === cur.name ? ' selected' : ''}>${esc(v.name.replace(/^(Microsoft|Google) /, '').replace(/ - .*$/, ''))} · ${esc(v.lang)}</option>`).join('');
    r.value = Store.get('atlas-vitesse', 0.95); $('#rate-v').textContent = '× ' + (+r.value).toFixed(2);
  },
};

/* ---------- Composants communs ---------- */
const AudioButton = (t, { slow = false, sm = false, label } = {}) => Voice.can && t
  ? `<button class="audio-btn${sm ? ' sm' : ''}" data-act="say" data-t="${esc(t)}"${slow ? ' data-slow="1"' : ''} aria-label="${esc(label || 'Écouter : ' + t)}">${I.spk}</button>` : '';
const ProgressBar = (n, total, ok) => `<div class="bar${ok ? ' ok' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${n}"><i style="width:${total ? (100 * n / total) : 0}%"></i></div>`;
const Callout = (kind, title, html) => `<div class="callout ${kind}"><b class="t">${esc(title)}</b>${html}</div>`;
const ExampleBlock = (main, tr, ar, hlHtml) => `<div class="example">${AudioButton(main, { label: 'Écouter la phrase' }) || '<span></span>'}<div><p class="main">${hlHtml || esc(main)}</p>${tr ? `<p class="tr">${esc(tr)}</p>` : ''}${ar ? `<p class="tr-ar" lang="ar" dir="rtl">${esc(ar)}</p>` : ''}</div></div>`;
const TranslationBlock = (otherLabel, other, ar) => `<div class="translations"><div><span class="eyebrow">En ${esc(otherLabel)}</span><p class="val">${esc(other)}</p></div><div><span class="eyebrow">بالعربية</span><p class="val ar" lang="ar" dir="rtl">${esc(ar)}</p></div></div>`;
// Traductions masquées (bouton A ع de l'en-tête, gardé pour les 6 pages) : seul le mot reste ;
// « Afficher la traduction » montre d'un coup l'autre langue, l'arabe, la famille et la traduction de l'exemple.
const Masked = (id, html) => state.vocab.hide && state.vocab.shown !== id.replace(/:(fam|sens)$/, '')
  ? `<div class="masque">${html}<button class="reveal" data-act="reveal" data-id="${esc(id)}">Afficher la traduction</button></div>` : html;
const setHide = v => { state.vocab.hide = v; state.vocab.shown = ''; Store.setRaw('atlas-traductions', v ? 'masquees' : 'visibles'); render(); };
// Cours : un texte flou se montre d'un appui (toute la ligne du tableau : autre langue et arabe ensemble)
const revealTrad = e => {
  const x = e.target.closest && e.target.closest('.sans-trad .trad:not(.vu)'); if (!x) return false;
  const tr = x.closest('tr'); (tr ? [...tr.querySelectorAll('.trad')] : [x]).forEach(y => { y.classList.add('vu'); ['role', 'title', 'tabindex'].forEach(a => y.removeAttribute(a)); });
  e.preventDefault(); e.stopPropagation(); return true;
};

/* ---------- Vocabulaire : données ---------- */
const VD = () => DATA.vocab[state.lang];
const vCols = () => VD().cols;
const TH = {};
const vThemes = () => TH[state.lang] ||= vCols().flatMap(c => c.themes.map(t => Object.assign(t, { col: c.id, colName: c.name })));
const vTotal = () => vThemes().reduce((n, t) => n + t.w.length, 0);
const tw = e => e[state.lang], ow = e => e[OTHER()];
const vkey = (t, e) => e.id || t.id + ':' + e.en;
const KN = {};
const known = () => (KN[state.lang] ||= new Set(Store.get('vocab-connus-' + state.lang, [])));
const saveKnown = () => Store.set('vocab-connus-' + state.lang, [...known()]);
const curTheme = () => { const T = vThemes(); return T.find(t => t.id === state.vocab.th) || T[0]; };
const pic = p => String(p).startsWith('svg:') ? (VD().svg[p.slice(4)] || '') : `<span class="emoji">${esc(p)}</span>`;
const strip = w => state.lang === 'en' ? w.replace(/^(a|an|the) /i, '') : w.replace(/^(le |la |les |l'|l’|un |une |des |du )/i, '').split(',')[0];
function hl(ex, w) { const k = esc(strip(w)), e = esc(ex), i = e.toLowerCase().indexOf(k.toLowerCase()); return i < 0 || !k ? e : e.slice(0, i) + '<b>' + e.slice(i, i + k.length) + '</b>' + e.slice(i + k.length); }
// Familles de mots (comme la page d'origine)
const FT = ['Nom', 'Adjectif', 'Adverbe', 'Contraire'], FQ = ['le nom', 'l’adjectif', 'l’adverbe', 'le contraire'];
const FL = () => state.lang === 'en' ? 0 : 1;
const fw = (e, i) => strip(e.fm[i][FL()]);
function hlFam(ex, e) {
  const s = esc(ex), ws = [tw(e), ...e.fm.map(f => f[FL()])].map(strip).filter(Boolean).sort((a, b) => b.length - a.length).map(w => esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  try { return s.replace(new RegExp('(?<!\\p{L})(?:' + ws.join('|') + ')\\p{L}*', 'giu'), '<b>$&</b>'); } catch (err) { return s; }
}

/* ---------- Moteur de quiz (QuizEngine) : mêmes types de questions que les pages d'origine ---------- */
const CONCRET = /^(Couleurs et formes|Corps humain|Maison|Salle de bain|Cuisine|Nourriture|Vêtements et accessoires|Ville et transport|Nature et météo|Animaux|Sport et forme)$/;
let quiz = null;
const QuizEngine = {
  fam(e, ar, pool) {
    const i = Math.floor(Math.random() * 4), ans = fw(e, i), skip = !ar && i === 3 ? fw(e, 1) : null, opts = [];
    for (let j = 0; j < 4; j++) { const v = fw(e, j); if (v && v !== skip && !opts.includes(v)) opts.push(v); }
    for (const o of shuffle(pool.filter(x => x.k === 'f' && x !== e))) { if (opts.length >= 4) break; const v = fw(o, i); if (v && v !== skip && !opts.includes(v)) opts.push(v); }
    return { k: ar ? 'fa' : 'f', e, fi: i, opts: shuffle(opts), ans, why: i === 3 ? fw(e, 1) + ' ↔ ' + ans : tw(e) + ' → ' + FT[i].toLowerCase() + ' : ' + ans };
  },
  autres(t, e, f, ans) { return shuffle(t.w.filter(x => x !== e).map(f)).filter((v, i, a) => v && v !== ans && a.indexOf(v) === i).slice(0, 3); },
  vocab(t, ar) {
    let qs;
    if (t.fam) qs = shuffle(t.w.slice()).slice(0, 10).map(e => this.fam(e, ar, t.w));
    else if (ar) qs = shuffle(t.w.filter(e => e.ar)).slice(0, 10).map(e => { const ans = tw(e); return { k: 4, e, opts: shuffle([ans, ...this.autres(t, e, tw, ans)]), ans, why: e.ar + ' = ' + ans }; });
    else qs = shuffle(t.w.slice()).slice(0, 10).map((e, n) => {
      // sons proches : une question sur deux à l'écoute, avec les mots du même groupe parmi les choix
      if (t.son && Voice.can && n % 2 === 0) { const i = t.w.indexOf(e), z = t.taille || 2, g = t.w.slice(i - i % z, i - i % z + z).map(tw), au = shuffle(t.w.map(tw).filter(v => !g.includes(v))); return { k: 3, e, dit: t.homo ? e.ex : tw(e), homo: t.homo, opts: shuffle([...g, ...au].slice(0, 4)), ans: tw(e), why: tw(e) + ' ' + (e.pr || '') + ' = ' + ow(e) }; }
      const k = e.k === 'q' ? 1 + n % 2 : n % 3, f = k === 2 ? ow : tw, ans = f(e);
      return { k, e, ind: k === 0 && !CONCRET.test(t.name) ? ow(e) : '', opts: shuffle([ans, ...this.autres(t, e, f, ans)]), ans, why: tw(e) + ' = ' + ow(e) };
    });
    return { scope: 'vocab', id: t.id + (ar ? ':ar' : ''), qs, n: 0, log: [] };
  },
  mix(cfg) {
    const seen = new Set(), P = [];
    for (const t of vThemes()) { if (!cfg.cols.includes(t.col) || !cfg.th.includes(t.id)) continue;
      for (const e of t.w) { const w = tw(e); if (!w || (cfg.type === 'quizar' && !e.ar)) continue; const s = w.toLowerCase(); if (seen.has(s)) continue; seen.add(s); P.push({ e, t }); } }
    const pool = shuffle(P), N = Math.min(Math.max(1, cfg.n), pool.length), PE = pool.map(x => x.e);
    const fill = (e, t, f, ans) => { const a = this.autres(t, e, f, ans); for (let g = 0; a.length < 3 && g < 60; g++) { const v = f(pool[Math.floor(Math.random() * pool.length)].e); if (v && v !== ans && !a.includes(v)) a.push(v); } return a; };
    const qs = pool.slice(0, N).map(({ e, t }, n) => {
      if (e.k === 'f') return this.fam(e, cfg.type === 'quizar', PE);
      if (cfg.type === 'quizar') { const ans = tw(e); return { k: 4, e, opts: shuffle([ans, ...fill(e, t, tw, ans)]), ans, why: e.ar + ' = ' + ans }; }
      const k = e.k === 'q' ? 1 + n % 2 : n % 3, f = k === 2 ? ow : tw, ans = f(e);
      return { k, e, ind: k === 0 && !CONCRET.test(t.name) ? ow(e) : '', opts: shuffle([ans, ...fill(e, t, f, ans)]), ans, why: tw(e) + ' = ' + ow(e) };
    });
    return { scope: 'mix', id: 'mix', qs, n: 0, log: [], mix: true };
  },
  gq(GQ) { return { scope: 'gq', id: 'gq', qs: shuffle(GQ.slice()).slice(0, 10).map(q => ({ k: 'g', q: q[0], opts: shuffle(q[1].slice()), ans: q[1][0], why: q[2] })), n: 0, log: [] }; },
  prompt(q) {
    const LG = L().name;
    if (q.k === 'g') return `<p class="qq">${esc(q.q)}</p>`;
    if (q.k === 'f') return q.fi === 3 ? `<p class="qq">Quel est <b>le contraire</b> de l’adjectif <b>${esc(fw(q.e, 1))}</b>&nbsp;?</p>` : `<p class="qq">Quel est <b>${FQ[q.fi]}</b> de <b>${esc(tw(q.e))}</b>&nbsp;?</p><p class="qhint">${esc(ow(q.e))} · <span lang="ar">${esc(q.e.ar)}</span></p>`;
    if (q.k === 'fa') return `<p class="qq">Comment dit-on en ${LG}&nbsp;?</p><p class="qar" lang="ar">${esc(q.e.fm[q.fi][2])}</p><p class="qhint">Famille de « ${esc(tw(q.e))} »</p>`;
    if (q.k === 0) return `<div class="d-art">${pic(q.e.p)}</div><p class="qq">Comment dit-on en ${LG}&nbsp;?</p>${q.e.ar ? `<p class="qar" lang="ar" style="font-size:24px">${esc(q.e.ar)}</p>` : ''}${q.ind ? `<p class="qhint">« ${esc(q.ind)} »</p>` : ''}`;
    if (q.k === 4) return `<p class="qq">Comment dit-on en ${LG}&nbsp;?</p><p class="qar" lang="ar">${esc(q.e.ar)}</p>`;
    if (q.k === 1) return `<p class="qq">Comment dit-on « ${esc(ow(q.e))} » en ${LG}&nbsp;?</p>`;
    if (q.k === 3) return `<p class="qq">${q.homo ? 'Écoute la phrase&nbsp;: quel mot as-tu entendu&nbsp;? Le contexte te le dit.' : 'Écoute&nbsp;: quel mot entends-tu&nbsp;?'}</p><div class="acts">${`<button class="btn primary" data-act="say" data-t="${esc(q.dit)}">${I.spk}Réécouter</button><button class="btn" data-act="say" data-slow="1" data-t="${esc(q.dit)}">Lentement</button>`}</div>`;
    return `<p class="qq">Que veut dire <b>${esc(tw(q.e))}</b>&nbsp;?</p>${AudioButton(tw(q.e))}`;
  },
  view() {
    const N = quiz.qs.length, q = quiz.qs[quiz.n], ok = quiz.log.filter(l => l.ok).length;
    if (!N) return `<div class="panel quiz"><p class="empty">Aucune question possible avec ces réglages.</p></div>`;
    if (!q) return `<div class="panel quiz"><p class="score">${ok} / ${N}</p><p class="score-msg">${ok === N ? 'Parfait !' : ok >= N * 0.7 ? 'Très bien, continue !' : 'On revoit les fiches, puis on recommence.'}</p>
      <div class="scroll"><table class="stack results"><thead><tr><th>N°</th><th>Ta réponse</th><th>Correction</th><th>À retenir</th></tr></thead><tbody>${quiz.log.map((l, i) => `<tr><td data-l="N°">${i + 1}</td><td data-l="Ta réponse" class="${l.ok ? 'good' : 'bad'}">${esc(l.you)}</td><td data-l="Correction">${esc(l.ans)}</td><td data-l="À retenir">${esc(l.why)}</td></tr>`).join('')}</tbody></table></div>
      <div class="acts" style="justify-content:center"><button class="btn primary" data-act="again">Rejouer</button>${quiz.mix ? '<button class="btn" data-act="mixset">Changer les réglages</button>' : `<button class="btn" data-act="${quiz.scope === 'gq' ? 'vue" data-id="lecons' : 'mode" data-m="learn'}">Revoir</button>`}</div></div>`;
    return `<div class="panel quiz" id="quiz"><div class="q-top"><span>Question ${quiz.n + 1} / ${N}</span><span>${ok} juste${ok > 1 ? 's' : ''}</span></div>${ProgressBar(quiz.n, N)}
      <div class="q-prompt">${this.prompt(q)}</div><div class="opts">${q.opts.map((o, i) => `<button class="opt" data-act="opt" data-o="${i}">${esc(o)}</button>`).join('')}</div>
      <p class="fb" id="fb" aria-live="polite"></p><div class="acts" style="justify-content:center"><button class="btn primary" id="qn" data-act="qnext" hidden>${quiz.n + 1 < N ? 'Question suivante →' : 'Voir le résultat →'}</button>${quiz.mix ? '<button class="btn" data-act="mixstop">Arrêter et voir le résultat</button>' : ''}</div></div>`;
  },
  answer(i) {
    const q = quiz.qs[quiz.n]; if (!q || q.picked != null) return; q.picked = i;
    const you = q.opts[i], ok = you === q.ans;
    $$('.opt').forEach((b, j) => { b.disabled = true; if (q.opts[j] === q.ans) b.classList.add('ok'); else if (j === i) b.classList.add('no'); });
    quiz.log.push({ you, ans: q.ans, ok, why: q.why });
    let ex = esc(q.why);
    if (q.e) { const a = state.lang === 'en' ? q.e.ex : q.e.xf, b = state.lang === 'en' ? q.e.xf : q.e.ex; if (a) ex = (q.e.k === 'f' ? hlFam(a, q.e) : hl(a, tw(q.e))) + (b ? ' · ' + esc(b) : ''); }
    const fb = $('#fb'); fb.className = 'fb ' + (ok ? 'good' : 'bad');
    fb.innerHTML = `<b class="r">${ok ? 'Bravo !' : 'La bonne réponse : ' + esc(q.ans) + '.'}</b><span class="exs">${ex}</span>`;
    const n = $('#qn'); n.hidden = false; n.focus({ preventScroll: true });
  },
};

/* ---------- Exercices à trous (ExerciseRenderer) : correction tirée du corrigé du cours ---------- */
const FRX = /[àâçéèêëîïôûùüœ]|\b(le|la|les|un|une|des|du|est|et|pour|avec|sans|ou|je|tu|il|elle|nous|vous|ils|elles|ce|qui|que|pas|mais|dans|sur|au|aux|ne|toi|moi|son|sa|ses)\b/i;
const parle = t => state.lang === 'en' ? !FRX.test(t) : FRX.test(t) && !/^(I|you|we|they|it|the)\b/.test(t);
const COLS_PARLE = () => state.lang === 'en' ? /^(anglais|exemple|english|phrase)/i : /^(français|exemple|phrase)/i;
const C = () => DATA.cours[state.lang + '-' + state.module];
const norm = s => String(s).toLowerCase().replace(/[’`´]/g, "'").replace(/won't/g, 'will not').replace(/can't/g, 'cannot').replace(/n't/g, ' not').replace(/[.!?;:,«»"()]/g, ' ').replace(/\s+/g, ' ').trim();
const ExerciseRenderer = {
  rep(inp) { const it = C().exos[+inp.dataset.b].items[+inp.dataset.i]; return it.rep[+inp.dataset.j] || ''; },
  decorate(root) {
    root.querySelectorAll('input.trou').forEach(inp => { inp.style.width = Math.max(6, this.rep(inp).length + 3) + 'ch'; });
    root.querySelectorAll('.corr').forEach(c => { const b = +c.dataset.b; c.innerHTML = `<div class="acts"><button class="btn primary" data-act="corriger" data-b="${b}">Corriger</button><button class="btn" data-act="effacer" data-b="${b}">Effacer</button><span class="cscore" aria-live="polite"></span></div><div class="cres"></div>`; });
    // téléphone : un tableau large et bavard se lit en cartes (une ligne = une carte, chaque cellule garde le nom de sa colonne) ; le CSS ne l'applique que sous 720 px
    root.querySelectorAll('table:not(.stack)').forEach(tb => { const rows = [...tb.rows]; if (rows.length < 2 || !rows[0].querySelector('th')) return; const n = rows[0].cells.length; if (n < 3) return;
      const net = c => c.textContent.replace(/\s+/g, ' ').trim(), tetes = [...rows[0].cells].map(net), corps = rows.slice(1).filter(r => r.cells.length === n);
      if (!corps.length || n * corps.reduce((a, r) => a + [...r.cells].reduce((b, c) => b + net(c).length, 0), 0) / (corps.length * n) < 70) return;
      tb.classList.add('pile'); rows[0].classList.add('pile-t'); corps.forEach(r => [...r.cells].forEach((c, j) => { if (j && tetes[j]) c.dataset.l = tetes[j]; })); });
    // Traductions : colonnes dans l'autre langue ou en arabe, et textes arabes. Le contenu passe dans un <span class="trad">
    // (le nom de colonne des tableaux en cartes reste lisible) ; flou quand l'élève masque les traductions.
    const autre = state.lang === 'en' ? /^(en )?français\b/i : /^(en )?(english|anglais)\b/i;
    root.querySelectorAll('table').forEach(tb => { const rows = [...tb.rows]; if (!rows.length || !rows[0].querySelector('th')) return; const n = rows[0].cells.length;
      const js = [...rows[0].cells].map((c, j) => c.classList.contains('ar') || autre.test(c.textContent.replace(/\s+/g, ' ').trim()) ? j : -1).filter(j => j >= 0); if (!js.length) return;
      rows.slice(1).forEach(r => { if (r.cells.length !== n) return; js.forEach(j => { const c = r.cells[j]; if (c.tagName === 'TD') c.classList.add('trad-td'); }); }); });
    root.querySelectorAll('td.ar').forEach(c => c.classList.add('trad-td'));
    root.querySelectorAll('td.trad-td').forEach(c => { if (c.querySelector('input') || !c.textContent.trim()) return; const s = document.createElement('span'); s.className = 'trad'; s.append(...c.childNodes); c.append(s); });
    root.querySelectorAll('.ar:not(td):not(th)').forEach(x => { if (!x.closest('.trad') && !x.querySelector('input')) x.classList.add('trad'); });
    if (state.vocab.hide) root.querySelectorAll('.trad').forEach(x => { x.tabIndex = 0; x.setAttribute('role', 'button'); x.title = 'Afficher la traduction'; });
    if (!Voice.can) return;
    const clone = c => { const x = c.cloneNode(true); x.querySelectorAll('.ar,button,.sol').forEach(e => e.remove()); return x.textContent.replace(/\s+/g, ' ').trim(); };
    root.querySelectorAll('table').forEach(tb => { const rows = [...tb.rows]; if (!rows.length || !rows[0].querySelector('th')) return; const n = rows[0].cells.length;
      const js = [...rows[0].cells].map((c, j) => COLS_PARLE().test(c.textContent.trim()) ? j : -1).filter(j => j >= 0);
      rows.slice(1).forEach(r => { if (r.cells.length !== n) return; js.forEach(j => { const c = r.cells[j]; if (!c || c.querySelector('input') || c.classList.contains('ar')) return; const t = clone(c); if (t.length < 2 || !parle(t)) return; c.insertAdjacentHTML('afterbegin', AudioButton(t, { sm: true })); }); }); });
    root.querySelectorAll('i').forEach(i => { if (i.closest('.ar,.corr,.sol,td')) return; const t = i.textContent.replace(/\s+/g, ' ').trim(); if (t.length < 2 || !parle(t)) return; i.classList.add('dit'); i.dataset.t = t; i.dataset.act = 'say'; i.tabIndex = 0; i.setAttribute('role', 'button'); i.setAttribute('aria-label', 'Écouter : ' + t); });
  },
  check(b) {
    const ex = C().exos[b]; let ok = 0;
    const lignes = ex.items.map((it, i) => {
      const ins = $$(`input.trou[data-b="${b}"][data-i="${i}"]`).sort((x, y) => x.dataset.j - y.dataset.j); let tout = ins.length > 0;
      ins.forEach((x, j) => { const v = norm(x.value), bon = !!v && (v === norm(it.rep[j] || '') || (it.rep.length === 1 && it.alts.some(a => norm(a) === v))); if (!bon) tout = false;
        x.classList.toggle('ok', bon); x.classList.toggle('no', !bon); const s = x.nextElementSibling; if (s && s.classList.contains('sol')) s.remove(); if (!bon) x.insertAdjacentHTML('afterend', `<span class="sol">${esc(it.rep[j] || '')}</span>`); });
      if (tout) ok++; const vals = ins.map(x => x.value.trim()).filter(Boolean);
      return `<tr><td data-l="N°">${i + 1}</td><td data-l="Ta réponse" class="${tout ? 'good' : 'bad'}">${esc(vals.join(' / ') || '—')}</td><td data-l="Correction">${esc(it.rep.join(' / '))}${it.alts.length ? ' <small>(ou ' + esc(it.alts.join(', ')) + ')</small>' : ''}</td><td data-l="À retenir">${it.note || ''}</td></tr>`;
    });
    const c = $(`.corr[data-b="${b}"]`); if (!c) return;
    c.querySelector('.cscore').textContent = `${ok} / ${ex.items.length}`; c.classList.toggle('bravo', ok === ex.items.length);
    c.querySelector('.cres').innerHTML = `${ok === ex.items.length ? '<p class="done-banner">Tout est juste, bravo !</p>' : ''}<div class="scroll"><table class="stack results"><thead><tr><th>N°</th><th>Ta réponse</th><th>Correction</th><th>À retenir</th></tr></thead><tbody>${lignes.join('')}</tbody></table></div>`;
  },
  clear(b) { $$(`input.trou[data-b="${b}"]`).forEach(x => { x.value = ''; x.classList.remove('ok', 'no'); const s = x.nextElementSibling; if (s && s.classList.contains('sol')) s.remove(); });
    const c = $(`.corr[data-b="${b}"]`); if (c) { c.classList.remove('bravo'); c.querySelector('.cscore').textContent = ''; c.querySelector('.cres').innerHTML = ''; } },
};

/* ---------- Cours (grammaire, conjugaison) : progression et vues ---------- */
const COMP = {};
const compris = () => (COMP[state.lang + state.module] ||= new Set(Store.get(`cours-compris-${state.lang}-${C().page}`, [])));
const saveCompris = () => Store.set(`cours-compris-${state.lang}-${C().page}`, [...compris()]);
const cTotal = c => c['total'] || c.secs.length;
const cPlan = c => c.plan || c.secs.map(s => ({ n: s.n, court: s.court, emoji: s.emoji }));
const courseViews = () => { const c = C(); return [{ id: 'accueil', tab: 'L’essentiel', emoji: c.emoji }, ...c.secs.map(s => ({ id: s.id, tab: s.court, emoji: s.emoji, n: s.n })), ...(c.G ? [{ id: 'lecons', tab: 'Mes leçons', emoji: '📚' }, { id: 'quiz', tab: 'Quiz des leçons', emoji: '🎯' }] : []), { id: 'retenir', tab: 'Les règles d’or', emoji: '⭐' }]; };
// Frises temporelles : seulement là où la règle d'origine parle d'une durée ou d'un moment
const FRISES = {
  'en-conjugaison': { 5: { type: 'span', a: 'have / has + participe', cap: 'Du passé jusqu’à maintenant : commencé avant, encore vrai aujourd’hui.' } },
  'fr-conjugaison': { 4: { type: 'point', a: 'passé composé', cap: 'Une action terminée, à un moment du passé.' }, 5: { type: 'decor', a: 'imparfait : le décor', b: 'passé composé : l’action', cap: 'L’imparfait pose le décor du passé ; le passé composé raconte l’action qui arrive dedans.' } },
};
function Timeline(f) {
  if (!f) return '';
  const P = 'style="fill:var(--primary)"', S = 'style="fill:var(--select);stroke:var(--primary)"', T = 'style="fill:var(--text)" font-size="14" font-weight="600" font-family="Inter,Segoe UI,sans-serif"';
  let marks = '';
  if (f.type === 'span') marks = `<rect x="150" y="52" width="270" height="16" rx="8" ${S} stroke-width="1.5"/><circle cx="150" cy="60" r="7" ${P}/><text x="285" y="40" text-anchor="middle" ${T}>${esc(f.a)}</text>`;
  if (f.type === 'point') marks = `<circle cx="250" cy="60" r="9" ${P}/><text x="250" y="38" text-anchor="middle" ${T}>${esc(f.a)}</text>`;
  if (f.type === 'decor') marks = `<rect x="110" y="52" width="260" height="16" rx="8" ${S} stroke-width="1.5" stroke-dasharray="5 4"/><text x="150" y="40" ${T}>${esc(f.a)}</text><circle cx="290" cy="60" r="9" ${P}/><text x="290" y="96" text-anchor="middle" ${T}>${esc(f.b)}</text>`;
  return `<figure class="panel timeline"><span class="eyebrow">Frise</span><svg viewBox="0 0 640 110" role="img" aria-label="${esc(f.cap)}"><line x1="20" y1="60" x2="610" y2="60" stroke="currentColor" stroke-width="2"/><path d="M610 54l12 6-12 6z" fill="currentColor"/>
    <line x1="420" y1="48" x2="420" y2="72" stroke="currentColor" stroke-width="2"/><text x="420" y="92" text-anchor="middle" fill="currentColor" font-size="13" font-family="Inter,Segoe UI,sans-serif">maintenant</text>
    <text x="24" y="92" fill="currentColor" font-size="13" font-family="Inter,Segoe UI,sans-serif">passé</text><text x="606" y="92" text-anchor="end" fill="currentColor" font-size="13" font-family="Inter,Segoe UI,sans-serif">futur</text>${marks}</svg><figcaption class="cap">${esc(f.cap)}</figcaption></figure>`;
}
// Schémas des leçons courtes (repris de la page Vocabulaire d'origine)
const PICS = {
  time: '<div class="nest"><p><b>in</b>les mois, les années, les saisons, les moments du jour</p><p class="eg">in June · in 2026 · in summer · in the morning</p><div class="nest"><p><b>on</b>les jours et les dates</p><p class="eg">on Monday · on 4th December · on my birthday</p><div class="nest"><p><b>at</b>l\'heure exacte</p><p class="eg">at 9 o\'clock · at noon · at night</p></div></div></div>',
  freq: '<div class="fqs">' + [['always', 'toujours', 100], ['usually', "d'habitude", 90], ['often', 'souvent', 70], ['sometimes', 'parfois', 50], ['rarely', 'rarement', 10], ['never', 'jamais', 0]].map(([w, f, p]) => `<div class="fq"><span><b>${w}</b> <small>${esc(f)}</small></span><span class="tr"><i style="width:${p}%"></i></span><span>${p} %</span></div>`).join('') + '</div>',
  ed: '<div class="ed">' + [['« t »', 'worked fixed pushed stopped'], ['« d »', 'played called opened deployed'], ['« id »', 'started needed tested updated']].map(([s, ws]) => `<div><b>${s}</b>${ws.split(' ').map(x => `<button class="chipb" data-act="say" data-t="${x}">${x}</button>`).join('')}</div>`).join('') + '</div>',
};
const chip = s => { let c = ''; if (s[0] === '*') { c = ' class="s"'; s = s.slice(1); } const [a, b] = s.split('|'); return `<span${c}>${esc(a)}${b ? ' → <b>' + esc(b) + '</b>' : ''}</span>`; };

/* ---------- Rendu : App Shell ---------- */
// Pages réelles : chaque module et chaque langue est un fichier ; les dossiers Anglais et Francais restent côte à côte.
const pageUrl = (lg, m) => `../${CONFIG.langs[lg].dossier}/${CONFIG.modules[m].file}-${CONFIG.langs[lg].suffix}.html`;
function LanguageSwitcher() {
  return Object.entries(CONFIG.langs).map(([k, c]) => `<button role="radio" aria-checked="${k === state.lang}" data-act="lang" data-l="${k}"${MULTI ? ` title="${esc(c.dossier + '/' + CONFIG.modules[state.module].file + '-' + c.suffix + '.html')}"` : ''}><span class="long">${c.label}</span><span class="short">${c.short}</span></button>`).join('');
}
function ModuleNavigation() {
  return MODS.map(m => { const c = CONFIG.modules[m]; return `<a href="${MULTI ? pageUrl(state.lang, m) : '#' + state.lang + '/' + m}"${MULTI ? '' : ' data-act="module"'} data-m="${m}"${m === state.module ? ' aria-current="page"' : ''} title="${esc(L().dossier + '/' + c.file + '-' + L().suffix + '.html')}">${I[c.icon]}<span>${c.label}</span></a>`; }).join('');
}
function HeaderProgress() {
  if (state.module === 'vocabulaire') { const n = vThemes().reduce((s, t) => s + t.w.filter(e => known().has(vkey(t, e))).length, 0), T = vTotal();
    return `<div class="lbl"><span>${CONFIG.modules[state.module].label} ${L().name}</span><span><b>${n}</b> / ${T} mots connus</span></div>${ProgressBar(n, T, n === T)}`; }
  const c = C(), n = c.secs.filter(s => compris().has(s.id)).length;
  return `<div class="lbl"><span>${CONFIG.modules[state.module].label} ${L().adj}</span><span><b>${n}</b> / ${cTotal(c)} parties</span></div>${ProgressBar(n, cTotal(c), n === cTotal(c))}`;
}

/* ---------- Rendu : navigation secondaire (ThemeNavigation) ---------- */
function ThemeNavigation() {
  const M = CONFIG.modules[state.module];
  if (state.module === 'vocabulaire') {
    const t = curTheme(), mixOn = state.vocab.mode === 'mix';
    return `<p class="side-title">${M.nav}</p><ul class="tree">${vCols().map(c => { const on = !mixOn && c.id === t.col, open = state.open[c.id] ?? on;
      return `<li class="tree-group"><button class="${on ? 'on' : ''}" data-act="toggle-col" data-id="${c.id}" aria-expanded="${open}">${esc(c.name)}<span class="chev">${I.chev}</span></button>
      <ul class="tree-sub"${open ? '' : ' hidden'}>${c.themes.map(x => `<li><button class="tree-item" data-act="theme" data-id="${x.id}" aria-current="${!mixOn && x.id === t.id}">${esc(x.name)}<span class="count">${x.w.length}</span></button></li>`).join('')}</ul></li>`; }).join('')}</ul>
      <button class="side-cta" data-act="mix" aria-pressed="${mixOn}">🎲 Quiz mélangé</button>`;
  }
  const c = C(), V = state.cours.vue, done = compris();
  const item = (id, emoji, label, dis, ok) => `<li><button class="tree-item" data-act="vue" data-id="${id}" aria-current="${id === V}"${dis ? ' disabled title="Dans la version complète"' : ''}><span class="emoji">${emoji}</span>${label}${ok ? '<span class="ok-dot" aria-label="compris"></span>' : ''}</button></li>`;
  return `<p class="side-title">${M.nav}</p><ul class="tree">${item('accueil', c.emoji, 'L’essentiel')}</ul>
    <p class="side-title">Les ${cTotal(c)} parties</p><ul class="tree">${cPlan(c).map(p => { const s = c.secs.find(x => x.n === p.n); return item(s ? s.id : 'x' + p.n, p.emoji, `${p.n}. ${esc(p.court)}`, !s, s && done.has(s.id)); }).join('')}</ul>
    <ul class="tree">${c.G ? item('lecons', '📚', 'Mes leçons') + item('quiz', '🎯', 'Quiz des leçons') : ''}${item('retenir', '⭐', 'Les règles d’or')}</ul>`;
}
function ChipsNavigation() {
  if (state.module === 'vocabulaire') {
    const t = curTheme(), mixOn = state.vocab.mode === 'mix', col = vCols().find(c => c.id === t.col);
    return `<div class="chips-row" role="tablist" aria-label="Collections">${vCols().map(c => `<button class="chip" data-act="col" data-id="${c.id}" aria-pressed="${!mixOn && c.id === t.col}">${esc(c.name)}</button>`).join('')}<button class="chip" data-act="mix" aria-pressed="${mixOn}">🎲 Quiz mélangé</button></div>
      ${mixOn ? '' : `<div class="chips-row" aria-label="Thèmes">${col.themes.map(x => `<button class="chip" data-act="theme" data-id="${x.id}" aria-pressed="${x.id === t.id}">${esc(x.name)}<small>${x.w.length}</small></button>`).join('')}</div>`}`;
  }
  return `<div class="chips-row" aria-label="Parties">${courseViews().map(v => `<button class="chip" data-act="vue" data-id="${v.id}" aria-pressed="${v.id === state.cours.vue}">${v.n ? v.n + '. ' : ''}${esc(v.tab)}${compris().has(v.id) ? ' ✓' : ''}</button>`).join('')}</div>`;
}

/* ---------- Rendu : vocabulaire ---------- */
function LearningCard(t, e, i, { tag = '', act = 'pick' } = {}) {
  const w = tw(e), sel = act === 'pick' && t.id === curTheme().id && i === state.vocab.i;
  return `<button class="card${e.k === 'q' ? ' q' : ''}" data-act="${act}" data-th="${t.id}" data-i="${i}" aria-current="${sel}">${tag ? `<span class="tag">${esc(tag)}</span>` : ''}${known().has(vkey(t, e)) ? '<span class="known" aria-label="connu">✓</span>' : ''}<span class="art">${pic(e.p)}</span><span class="w">${esc(w)}</span>${e.k === 'q' ? '' : `<span class="tr">${esc(ow(e))}</span>`}</button>`;
}
function VocabMain() {
  const t = curTheme(), m = state.vocab.mode;
  if (state.search) return SearchResultsVocab();
  if (m === 'mix') return quiz && quiz.mix ? QuizEngine.view() : MixSettings();
  const n = t.w.filter(e => known().has(vkey(t, e))).length;
  const head = `<div class="page-head"><div><span class="eyebrow">${esc(t.colName)}</span><h1>${esc(t.name)}</h1><p class="sub">${t.w.length} ${t.fam ? 'familles' : 'fiches'}${t.total ? ` dans le prototype (${t.total} dans la page)` : ''} · ${n} connue${n > 1 ? 's' : ''}${t.src && MULTI ? ' · ' + esc(t.src) : ''}</p></div>
    <div class="seg" role="group" aria-label="Mode">${[['learn', 'Apprendre'], ['quiz', 'Quiz'], ['quizar', 'Quiz arabe']].map(([k, l]) => `<button data-act="mode" data-m="${k}" aria-pressed="${m === k}">${l}</button>`).join('')}</div></div>`;
  if (m !== 'learn') { if (!quiz || quiz.id !== t.id + (m === 'quizar' ? ':ar' : '')) quiz = QuizEngine.vocab(t, m === 'quizar'); return head + QuizEngine.view(); }
  return head + (t.note ? `<div class="theme-note">${Callout('', 'Le savais-tu ?', ' ' + t.note)}</div>` : '') + `<div class="gallery">${t.w.map((e, i) => LearningCard(t, e, i)).join('')}</div>`;
}
// Index de recherche calculé une fois (plus de 5 000 fiches dans les pages réelles)
const SIDX = {}, SMAX = 120;
const searchIndex = () => SIDX[state.lang] ||= vThemes().flatMap(t => t.w.map((e, i) => ({ t, e, i, s: [e.en, e.fr, e.ar, e.d, ...(e.fm || []).flat()].map(fold).join(' | '), m: [e.en, e.fr, e.ar].map(fold) })));
function SearchResultsVocab() {
  const q = fold(state.search);
  // les mots qui commencent par la recherche d'abord, puis les autres
  const R = searchIndex().filter(x => x.s.includes(q)).sort((a, b) => (a.m.some(w => w.startsWith(q)) ? 0 : 1) - (b.m.some(w => w.startsWith(q)) ? 0 : 1)), shown = R.slice(0, SMAX);
  return `<div class="page-head"><div><span class="eyebrow">Recherche</span><h1>« ${esc(state.search)} »</h1><p class="sub">${R.length} résultat${R.length > 1 ? 's' : ''}${R.length > SMAX ? ` · les ${SMAX} premiers sont affichés` : ''}${MULTI ? '' : ' dans les exemples du prototype'}</p></div></div>
    ${R.length ? `<div class="gallery">${shown.map(({ t, e, i }) => LearningCard(t, e, i, { tag: t.name })).join('')}</div>` : '<p class="empty">Aucun mot trouvé. Essaie en anglais, en français ou en arabe.</p>'}`;
}
// Quiz mélangé : mêmes réglages que la page d'origine (clé vocab-melange-<langue>, format { cols, th, type, n })
let mixCfg = null;
const AVEC = t => t.w && t.w.length;
const MCOLS = () => vCols().filter(c => c.themes.some(AVEC)).map(c => c.id);
const mixSave = () => Store.set('vocab-melange-' + state.lang, mixCfg);
const colThemes = id => vThemes().filter(t => t.col === id && AVEC(t)).map(t => t.id);
function mixDefaults() { const d = { cols: MCOLS(), th: vThemes().filter(AVEC).map(t => t.id), type: 'quiz', n: 20 }, m = Store.get('vocab-melange-' + state.lang, null);
  return m && typeof m === 'object' && Array.isArray(m.cols) && Array.isArray(m.th) ? { ...d, ...m } : d; }
function mixPoolSize(cfg) { const seen = new Set(); for (const t of vThemes()) { if (!cfg.cols.includes(t.col) || !cfg.th.includes(t.id)) continue; for (const e of t.w) { const w = tw(e); if (w && !(cfg.type === 'quizar' && !e.ar)) seen.add(w.toLowerCase()); } } return seen.size; }
function MixSettings() {
  mixCfg ||= mixDefaults(); const cfg = mixCfg, P = mixPoolSize(cfg), n = Math.max(1, Math.min(cfg.n, P || 1));
  const lv = vCols().filter(c => MCOLS().includes(c.id)), tous = lv.every(c => cfg.cols.includes(c.id));
  const grp = lv.filter(c => cfg.cols.includes(c.id)).map(c => { const T = c.themes.filter(AVEC), on = T.filter(t => cfg.th.includes(t.id)).length;
    return `<div class="mgrp"><p class="mgrp-h"><b>${esc(c.name)}</b><small>${on} / ${T.length} thèmes</small><button class="lk" data-act="mixall" data-c="${c.id}">tout</button><button class="lk" data-act="mixnone" data-c="${c.id}">aucun</button></p><div class="chips">${T.map(t => `<button class="chip" data-act="mixth" data-id="${t.id}" aria-pressed="${cfg.th.includes(t.id)}">${esc(t.name)}<small>${t.w.length}</small></button>`).join('')}</div></div>`; }).join('');
  return `<div class="page-head"><div><span class="eyebrow">Vocabulaire</span><h1>Quiz mélangé</h1><p class="sub">Choisis un ou plusieurs niveaux, puis les thèmes : les mots sont tirés au hasard et mélangés.</p></div></div>
  <div class="panel mix"><h3>1. Niveaux</h3><div class="chips"><button class="chip" data-act="mixcol" data-id="*" aria-pressed="${tous}">Tous les niveaux</button>${lv.map(c => `<button class="chip" data-act="mixcol" data-id="${c.id}" aria-pressed="${cfg.cols.includes(c.id)}">${esc(c.name)}</button>`).join('')}</div>
  <h3>2. Thèmes</h3>${grp || '<p class="muted">Choisis au moins un niveau.</p>'}
  <h3>3. Type de questions</h3><div class="chips"><button class="chip" data-act="mixtype" data-t="quiz" aria-pressed="${cfg.type === 'quiz'}">Quiz : image, traduction, sens</button><button class="chip" data-act="mixtype" data-t="quizar" aria-pressed="${cfg.type === 'quizar'}">Quiz arabe : le mot à partir de l’arabe</button></div>
  <h3>4. Nombre de questions · <span id="mixp">${P}</span> mot${P > 1 ? 's' : ''} trouvé${P > 1 ? 's' : ''}</h3>${P ? `<div class="acts mix-nb"><input type="range" id="mixr" min="1" max="${P}" value="${n}" aria-label="Nombre de questions"><input type="number" id="mixn" min="1" max="${P}" value="${n}" aria-label="Nombre de questions"></div>
  <div class="chips">${[10, 20, 50, 100].filter(x => x < P).map(x => `<button class="chip" data-act="mixnb" data-n="${x}">${x}</button>`).join('')}<button class="chip" data-act="mixnb" data-n="${P}">Tous les mots (${P})</button></div>` : '<p class="muted">Aucun mot : coche au moins un thème.</p>'}
  <div class="acts"><button class="btn primary" id="mixgo" data-act="mixgo"${P ? '' : ' disabled'}>Commencer : ${n} question${n > 1 ? 's' : ''}</button></div></div>`;
}
function FamilyBlock(e) {
  const O = 1 - FL();
  return `<div class="family">${e.fm.map((f, i) => `<button class="fam-row${i === 3 ? ' c' : ''}" data-act="say" data-t="${esc(f[FL()])}" aria-label="${FT[i]} : ${esc(f[FL()])}, écouter"><span class="k">${i === 3 ? 'Contraire<small>de l’adjectif</small>' : FT[i]}</span><span class="m"><b>${esc(f[FL()])}</b><small>${esc(f[O])}</small></span><span class="ar" lang="ar">${esc(f[2])}</span></button>`).join('')}</div>`;
}
function DetailPanel() {
  if (state.module !== 'vocabulaire' || state.vocab.mode !== 'learn') return '';
  const t = curTheme(); if (state.vocab.i >= t.w.length) state.vocab.i = 0;
  const e = t.w[state.vocab.i], k = vkey(t, e), w = tw(e), isK = known().has(k), en = state.lang === 'en';
  const ex = en ? e.ex : e.xf, tr = en ? e.xf : e.ex;
  const all = e.k === 'f' ? [w, ...e.fm.map(f => f[FL()])].join(', ') : w;
  return `<div class="panel"><button class="btn ghost sheet-back" data-act="close-sheet">← Retour à la galerie</button>
    <div class="d-head"><div class="d-art">${pic(e.p)}</div><div><span class="eyebrow">${esc(t.name)}${e.k === 'f' ? ' · verbe' : ''}</span><h2 class="d-word${w.length > 26 ? ' long' : ''}">${esc(w)}</h2>${en && e.pr ? `<p class="d-pron">${esc(e.pr)}</p>` : ''}
    <div class="d-actions">${Voice.can ? `<button class="btn primary" data-act="say" data-t="${esc(all)}">${I.spk}${e.k === 'f' ? 'Écouter la famille' : 'Écouter'}</button><button class="btn" data-act="say" data-slow="1" data-t="${esc(all)}">Lentement</button>` : ''}<button class="btn toggle" data-act="know" aria-pressed="${isK}">${isK ? 'Je le connais ✓' : 'Je le connais'}</button></div></div></div>
    <label class="switch"><input type="checkbox" data-act="hide"${state.vocab.hide ? ' checked' : ''}> Masquer les traductions (révision)</label>
    ${e.k === 'f' ? `<div class="d-sec"><span class="eyebrow">La famille</span>${Masked(k + ':fam', FamilyBlock(e))}</div>` : ''}
    <div class="d-sec">${Masked(k, TranslationBlock(CONFIG.langs[OTHER()].name, ow(e), e.ar))}</div>
    ${e.d ? `<div class="d-sec"><span class="eyebrow">${e.k === 's' ? 'Le son' : 'Le sens'}</span>${en || e.k === 's' ? `<p class="d-def">${esc(e.d)}</p>` : Masked(k + ':sens', `<p class="d-def">${esc(e.d)}</p>`)}</div>` : ''}
    ${en && e.f ? `<div class="d-sec"><span class="eyebrow">Conjugaison : base · passé · participe</span><p class="forms">${esc(e.f)}</p></div>` : ''}
    ${en && e.r ? `<div class="d-sec"><span class="eyebrow">La même famille</span><p class="d-def">${esc(e.r)}</p></div>` : ''}
    ${ex ? `<div class="d-sec"><span class="eyebrow">${e.k === 'q' ? 'Dialogue' : 'Exemple'}</span>${ExampleBlock(ex, state.vocab.hide && state.vocab.shown !== k ? '' : tr, state.vocab.hide && state.vocab.shown !== k ? '' : e.xa, e.k === 'f' ? hlFam(ex, e) : hl(ex, w))}</div>` : ''}
    ${e.t ? Callout('tip', 'Astuce', ' ' + e.t) : ''}
    <div class="d-nav"><button class="btn" data-act="prev">← Avant</button><span class="count">${state.vocab.i + 1} / ${t.w.length}</span><button class="btn" data-act="next">Après →</button></div></div>`;
}

/* ---------- Rendu : grammaire et conjugaison ---------- */
// Le HTML d'une partie est inséré à part dans #lesson : une balise en trop dans les données (bloc coupé entre
// deux parties) est alors ignorée par le navigateur au lieu de fermer la zone de lecture.
let lessonHTML = '';
function CourseMain() {
  if (state.search) return SearchResultsCourse();
  const c = C(), V = state.cours.vue, LG = L(), M = CONFIG.modules[state.module].label;
  if (V === 'accueil') return `<div class="page-head"><div><span class="eyebrow">${LG.label} · ${M}</span><h1>${M} ${LG.adj}</h1><p class="sub">${cTotal(c)} parties${c.plan ? ` dans la page · ${c.secs.length} dans le prototype` : ''}</p></div></div>
    <section class="panel hero"><div class="d-art"><span class="emoji">${c.emoji}</span></div><div><span class="eyebrow">L’essentiel</span><p class="ess">${c.essentiel}</p>${c.chiffres.length ? `<div class="figures">${c.chiffres.map(x => `<span>${x}</span>`).join('')}</div>` : ''}<div class="acts" style="margin-top:16px"><button class="btn primary" data-act="vue" data-id="${c.secs[0].id}">Commencer : partie ${c.secs[0].n} →</button></div></div></section>
    <h2 style="font-size:var(--fs-xl);margin-bottom:12px">Les ${cTotal(c)} parties</h2><div class="gallery">${cPlan(c).map(p => { const s = c.secs.find(x => x.n === p.n), ok = s && compris().has(s.id);
      return `<button class="card rule" data-act="vue" data-id="${s ? s.id : ''}"${s ? '' : ' disabled'}>${ok ? '<span class="known" aria-label="compris">✓</span>' : ''}<span class="art"><span class="emoji">${p.emoji}</span></span><span class="eyebrow">Partie ${p.n}</span><span class="w">${esc(p.court)}</span>${s ? '' : '<span class="soon">Dans la version complète</span>'}</button>`; }).join('')}</div>`;
  if (V === 'retenir') { const tout = c.secs.every(s => compris().has(s.id));
    return `<div class="page-head"><div><span class="eyebrow">À retenir</span><h1>Les règles d’or</h1></div></div>${tout ? `<p class="done-banner" style="margin-bottom:16px">Toutes les parties${MULTI ? '' : ' du prototype'} sont comprises.</p>` : ''}<ol class="rules-list">${c.retenir.map(r => `<li class="panel"><div>${r}</div></li>`).join('')}</ol>`; }
  if (V === 'lecons' && c.G) return `<div class="page-head"><div><span class="eyebrow">Mes leçons</span><h1>La grammaire de mes leçons</h1></div></div><div class="gram">${c.G.map(g => `<article class="panel"><h3>${esc(g.t)}</h3><p class="muted" style="font-size:var(--fs-s)">Leçon : ${esc(g.src)}</p>${g.pic ? PICS[g.pic] || '' : ''}${g.f ? `<div class="f">${g.f.map(chip).join('')}</div>` : ''}<ul>${g.ex.map(([e, f]) => `<li>${AudioButton(e, { sm: true })}<span class="en">${esc(e)}</span><span class="frx">${esc(f)}</span></li>`).join('')}</ul>${Callout('tip', 'À retenir', ' ' + g.tip)}</article>`).join('')}</div><div class="acts" style="margin-top:20px"><button class="btn primary" data-act="vue" data-id="quiz">Faire le quiz des leçons →</button></div>`;
  if (V === 'quiz' && c.GQ) { if (!quiz || quiz.scope !== 'gq') quiz = QuizEngine.gq(c.GQ); return `<div class="page-head"><div><span class="eyebrow">Mes leçons</span><h1>Quiz des leçons</h1></div></div>` + QuizEngine.view(); }
  const s = c.secs.find(x => x.id === V) || c.secs[0], i = c.secs.indexOf(s), ok = compris().has(s.id);
  lessonHTML = s.html;
  const prev = c.secs[i - 1], next = c.secs[i + 1];
  return `<article class="reader"><header class="lesson-head"><div class="d-art"><span class="emoji">${s.emoji}</span></div><div><span class="eyebrow">Partie ${s.n} sur ${cTotal(c)}</span><h1>${s.titre}</h1></div></header>
    ${Timeline((FRISES[state.lang + '-' + state.module] || {})[s.n])}
    ${Voice.can ? `<p class="muted" style="font-size:var(--fs-s);margin-bottom:12px">Touche un exemple souligné ou ${I.spk.replace('<svg', '<svg style="width:15px;height:15px;vertical-align:-2px"')} pour l’écouter.</p>` : ''}
    ${state.vocab.hide ? '<p class="trad-note">Traductions masquées : touche un texte flou pour le voir. Le bouton A ع, en haut, les remet toutes.</p>' : ''}
    <div class="lesson" id="lesson"></div>
    <nav class="lesson-nav">${prev ? `<button class="btn" data-act="vue" data-id="${prev.id}">← Partie ${prev.n}</button>` : '<button class="btn" data-act="vue" data-id="accueil">← L’essentiel</button>'}<button class="btn toggle" data-act="compris" data-id="${s.id}" aria-pressed="${ok}">${ok ? 'J’ai compris ✓' : 'J’ai compris'}</button>${next ? `<button class="btn primary" data-act="vue" data-id="${next.id}">Partie ${next.n} →</button>` : `<button class="btn primary" data-act="vue" data-id="${c.G ? 'lecons' : 'retenir'}">La suite →</button>`}</nav></article>`;
}
function TocPanel() {
  if (state.module === 'vocabulaire' || state.search) return '';
  const c = C(), s = c.secs.find(x => x.id === state.cours.vue); if (!s) return '';
  const h3 = [...s.html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map(m => text(m[1]));
  return h3.length ? `<nav class="toc" aria-label="Dans cette partie"><span class="eyebrow">Dans cette partie</span><ol>${h3.map((h, i) => `<li><a href="#" data-act="toc" data-i="${i}">${esc(h)}</a></li>`).join('')}</ol></nav>` : '';
}
function SearchResultsCourse() {
  const q = fold(state.search), c = C(), R = [];
  for (const s of c.secs) { const tx = text(s.titre) + ' — ' + text(s.html, true), f = fold(tx), at = f.indexOf(q); if (at < 0) continue;
    const a = Math.max(0, at - 70), snip = tx.slice(a, at + q.length + 90); R.push({ s, snip: (a ? '… ' : '') + snip + ' …' }); }
  if (c.G) c.G.forEach(g => { const tx = g.t + ' — ' + g.ex.map(x => x.join(' ')).join(' '); if (fold(tx).includes(q)) R.push({ g, snip: tx.slice(0, 160) }); });
  const mark = s => { const f = fold(s), at = f.indexOf(q); return at < 0 ? esc(s) : esc(s.slice(0, at)) + '<mark>' + esc(s.slice(at, at + q.length)) + '</mark>' + esc(s.slice(at + q.length)); };
  return `<div class="page-head"><div><span class="eyebrow">Recherche</span><h1>« ${esc(state.search)} »</h1><p class="sub">${R.length} résultat${R.length > 1 ? 's' : ''} ${MULTI ? 'dans ce cours' : 'dans les parties du prototype'}</p></div></div>
    ${R.length ? `<div style="display:grid;gap:10px">${R.map(r => `<button class="panel" style="text-align:left;padding:14px 16px;display:grid;gap:4px" data-act="vue" data-id="${r.s ? r.s.id : 'lecons'}" data-clear="1"><span class="eyebrow">${r.s ? 'Partie ' + r.s.n : 'Mes leçons'}</span><b style="font-family:var(--font-display);font-size:18px">${r.s ? r.s.titre : esc(r.g.t)}</b><span class="muted" style="font-size:var(--fs-s)">${mark(r.snip)}</span></button>`).join('')}</div>` : '<p class="empty">Aucune règle trouvée.</p>'}`;
}

/* ---------- Rendu global ---------- */
function render() {
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.lang = state.lang;
  document.documentElement.classList.toggle('sans-trad', state.vocab.hide);
  const bt = $('#btn-trad'); if (bt) { bt.setAttribute('aria-pressed', String(!state.vocab.hide)); bt.title = state.vocab.hide ? 'Traductions masquées : appuie pour les afficher' : 'Traductions visibles : appuie pour les masquer'; }
  $('#btn-theme').innerHTML = state.theme === 'dark' ? I.sun : I.moon;
  $('#btn-theme').setAttribute('aria-label', state.theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre');
  $('#lang').innerHTML = LanguageSwitcher();
  $('#modules').innerHTML = ModuleNavigation();
  $('#file-chip').textContent = `${L().dossier}/${CONFIG.modules[state.module].file}-${L().suffix}.html`;
  $('#search').placeholder = CONFIG.modules[state.module].search;
  $('.search .clear').hidden = !state.search;
  $('#hdr-progress').innerHTML = HeaderProgress();
  $('#side').innerHTML = ThemeNavigation();
  $('#chips-nav').innerHTML = ChipsNavigation();
  $$('#chips-nav .chips-row').forEach(r => { const c = r.querySelector('[aria-pressed="true"]'); if (c) r.scrollLeft += c.getBoundingClientRect().left - r.getBoundingClientRect().left - (r.clientWidth - c.offsetWidth) / 2; });
  const vocab = state.module === 'vocabulaire', main = $('#main'), det = $('#detail'), lay = $('#layout');
  main.innerHTML = vocab ? VocabMain() : CourseMain();
  det.innerHTML = vocab ? DetailPanel() : TocPanel();
  lay.className = 'layout' + (vocab ? (state.vocab.mode === 'learn' ? '' : ' wide') : (det.innerHTML ? ' reader' : ' wide'));
  det.classList.toggle('open', vocab && state.sheet && state.vocab.mode === 'learn');
  document.body.classList.toggle('sheet-open', det.classList.contains('open'));
  const les = $('#lesson'); if (les) { les.innerHTML = lessonHTML; ExerciseRenderer.decorate(les); }
  if (quiz && !quiz.mix && quiz.qs[quiz.n] && quiz.qs[quiz.n].k === 3 && $('#quiz')) setTimeout(() => Voice.speak(quiz.qs[quiz.n].dit), 300);
  saveState();
  if (MULTI) saveReprise();
  const h = '#' + pageHash(); if (location.hash !== h) try { history.replaceState(null, '', h); } catch (e) { /* rien */ }
}
// Page d'accueil du site : « Reprendre » rouvre la dernière page et le dernier thème ou la dernière partie ouverts
function saveReprise() {
  const m = CONFIG.modules[state.module], vocab = state.module === 'vocabulaire';
  const s = vocab ? (state.vocab.mode === 'mix' ? 'Quiz mélangé' : curTheme().name) : ((courseViews().find(v => v.id === state.cours.vue) || {}).tab || '');
  Store.set('atlas-reprise', { p: `${L().dossier}/${m.file}-${L().suffix}.html`, h: pageHash(), t: `${m.label} ${vocab ? L().name : L().adj}`, s });
}
const scrollTop = () => window.scrollTo({ top: 0 });
// Adresse : #langue/module dans le prototype ; dans les pages réelles, comme les anciennes pages : #theme ou #melange (vocabulaire), #partie (cours)
const pageHash = () => !MULTI ? `${state.lang}/${state.module}` : state.module === 'vocabulaire' ? (state.vocab.mode === 'mix' ? 'melange' : curTheme().id) : state.cours.vue;
function readPageHash() {
  const h = decodeURIComponent(location.hash.slice(1)); if (!h) return false;
  if (state.module === 'vocabulaire') {
    if (h === 'melange') { if (state.vocab.mode === 'mix') return false; state.vocab.mode = 'mix'; return true; }
    if (!vThemes().some(t => t.id === h) || (h === curTheme().id && state.vocab.mode !== 'mix')) return false;
    state.vocab.th = h; state.vocab.i = 0; if (state.vocab.mode === 'mix') state.vocab.mode = 'learn'; return true;
  }
  if (h === state.cours.vue || !courseViews().some(v => v.id === h)) return false;
  state.cours.vue = h; return true;
}
function coursePas(d) { const V = courseViews(), j = V.findIndex(v => v.id === state.cours.vue) + d; if (j < 0 || j >= V.length) return; state.cours.vue = V[j].id; if (V[j].id === 'quiz') quiz = null; render(); scrollTop(); }

/* ---------- Événements ---------- */
const ACTIONS = {
  lang(b) { if (b.dataset.l === state.lang) return;
    // page réelle : on ouvre le fichier de l'autre langue, même module (et même thème de vocabulaire s'il existe)
    if (MULTI) { location.href = pageUrl(b.dataset.l, state.module) + (state.module === 'vocabulaire' ? '#' + pageHash() : ''); return; }
    const th = state.vocab.th; state.lang = b.dataset.l; quiz = null; mixCfg = null;
    state.vocab.th = vThemes().some(t => t.id === th) ? th : null; state.vocab.i = 0; state.cours.vue = 'accueil'; AudioSettings.fill(); render(); },
  module(b, e) { e.preventDefault(); if (b.dataset.m === state.module) return; state.module = b.dataset.m; state.cours.vue = 'accueil'; quiz = null; state.search = ''; $('#search').value = ''; render(); scrollTop(); },
  dark() { state.theme = state.theme === 'dark' ? 'light' : 'dark'; render(); },
  trad() { setHide(!state.vocab.hide); },
  theme(b) { ACTIONS.theme_(b.dataset.id); },
  audio() { AudioSettings.open(); },
  'toggle-col'(b) { const id = b.dataset.id, now = b.getAttribute('aria-expanded') === 'true'; state.open[id] = !now; render(); },
  col(b) { const t = vThemes().find(x => x.col === b.dataset.id); if (t) ACTIONS.theme_(t.id); },
  theme_(id) { state.vocab.th = id; state.vocab.i = 0; if (state.vocab.mode === 'mix') state.vocab.mode = 'learn'; quiz = null; state.search = ''; $('#search').value = ''; render(); },
  pick(b) { if (b.dataset.th) state.vocab.th = b.dataset.th; state.vocab.i = +b.dataset.i; state.vocab.shown = ''; state.sheet = innerWidth < 900; render(); if (state.sheet) $('#detail').scrollTop = 0; },
  mode(b) { state.vocab.mode = b.dataset.m; quiz = null; render(); scrollTop(); },
  know() { const t = curTheme(), k = vkey(t, t.w[state.vocab.i]); if (known().has(k)) known().delete(k); else known().add(k); saveKnown(); render(); },
  prev() { const t = curTheme(); state.vocab.i = (state.vocab.i - 1 + t.w.length) % t.w.length; state.vocab.shown = ''; render(); },
  next() { const t = curTheme(); state.vocab.i = (state.vocab.i + 1) % t.w.length; state.vocab.shown = ''; render(); },
  reveal(b) { state.vocab.shown = b.dataset.id.replace(/:(fam|sens)$/, ''); render(); },
  'close-sheet'() { state.sheet = false; render(); },
  say(b) { Voice.speak(b.dataset.t, !!b.dataset.slow); if (b.classList.contains('dit')) { $$('.dit.joue').forEach(x => x.classList.remove('joue')); b.classList.add('joue'); } },
  opt(b) { QuizEngine.answer(+b.dataset.o); },
  qnext() { quiz.n++; render(); const z = $('#quiz'); if (z) z.scrollIntoView({ block: 'nearest' }); },
  again() { if (quiz.mix) quiz = QuizEngine.mix(mixCfg); else if (quiz.scope === 'gq') quiz = QuizEngine.gq(C().GQ); else quiz = null; render(); },
  mix() { state.vocab.mode = 'mix'; quiz = null; state.search = ''; $('#search').value = ''; render(); scrollTop(); },
  mixcol(b) { const id = b.dataset.id, all = MCOLS();
    if (id === '*') { const tous = all.every(c => mixCfg.cols.includes(c)); mixCfg.cols = tous ? [] : all.slice(); mixCfg.th = tous ? [] : all.flatMap(colThemes); }
    else if (mixCfg.cols.includes(id)) { const T = colThemes(id); mixCfg.cols = mixCfg.cols.filter(c => c !== id); mixCfg.th = mixCfg.th.filter(x => !T.includes(x)); }
    else { mixCfg.cols.push(id); mixCfg.th = [...new Set([...mixCfg.th, ...colThemes(id)])]; } mixSave(); render(); },
  mixall(b) { mixCfg.th = [...new Set([...mixCfg.th, ...colThemes(b.dataset.c)])]; mixSave(); render(); },
  mixnone(b) { const T = colThemes(b.dataset.c); mixCfg.th = mixCfg.th.filter(x => !T.includes(x)); mixSave(); render(); },
  mixnb(b) { mixCfg.n = +b.dataset.n; mixSave(); render(); },
  mixth(b) { const id = b.dataset.id; mixCfg.th = mixCfg.th.includes(id) ? mixCfg.th.filter(x => x !== id) : [...mixCfg.th, id]; mixSave(); render(); },
  mixtype(b) { mixCfg.type = b.dataset.t; mixSave(); render(); },
  mixgo() { quiz = QuizEngine.mix(mixCfg); render(); scrollTop(); },
  mixset() { quiz = null; render(); },
  mixstop() { const n = quiz.log.length; if (!n) { quiz = null; render(); return; } quiz.qs = quiz.qs.slice(0, n); quiz.n = n; render(); },
  vue(b) { if (!b.dataset.id) return; state.cours.vue = b.dataset.id; if (b.dataset.id === 'quiz') quiz = null; if (b.dataset.clear) { state.search = ''; $('#search').value = ''; } render(); scrollTop(); },
  compris(b) { const id = b.dataset.id; if (compris().has(id)) compris().delete(id); else compris().add(id); saveCompris(); render(); },
  corriger(b) { ExerciseRenderer.check(+b.dataset.b); },
  effacer(b) { ExerciseRenderer.clear(+b.dataset.b); },
  toc(b, e) { e.preventDefault(); const h = $$('#lesson h3')[+b.dataset.i]; if (h) h.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  'clear-search'() { state.search = ''; $('#search').value = ''; render(); $('#search').focus(); },
  'test-voice'() { Voice.speak(state.lang === 'en' ? 'Hello! This is my English voice.' : 'Bonjour ! Voici ma voix française.'); },
  'close-pop'() { AudioSettings.close(); },
};
document.addEventListener('click', revealTrad, true);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!$('#pop-audio').hidden && !e.target.closest('#pop-audio,#btn-audio')) AudioSettings.close();
  if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (a === 'hide') return;
  if (ACTIONS[a]) ACTIONS[a](b, e);
});
document.addEventListener('change', e => {
  const x = e.target;
  if (x.dataset.act === 'hide') setHide(x.checked);
  if (x.id === 'voice') { Store.setRaw('vocab-voix-' + state.lang, x.value); ACTIONS['test-voice'](); }
});
document.addEventListener('input', e => {
  const x = e.target;
  if (x.id === 'search') { state.search = x.value.trim(); if (state.module === 'vocabulaire' && state.vocab.mode !== 'learn') { state.vocab.mode = 'learn'; quiz = null; } render(); }
  if (x.id === 'rate') { Store.set('atlas-vitesse', +x.value); $('#rate-v').textContent = '× ' + (+x.value).toFixed(2); }
  if ((x.id === 'mixr' || x.id === 'mixn') && x.value !== '') { const v = Math.max(1, Math.min(+x.max, Math.round(+x.value) || 1)); mixCfg.n = v; mixSave();
    const o = $(x.id === 'mixr' ? '#mixn' : '#mixr'); if (o) o.value = v; const g = $('#mixgo'); if (g) g.textContent = 'Commencer : ' + v + ' question' + (v > 1 ? 's' : ''); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#pop-audio').hidden) AudioSettings.close(); else if (state.sheet) { state.sheet = false; render(); } return; }
  const t = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && revealTrad(e)) return;
  if (t.matches && t.matches('input.trou') && e.key === 'Enter') { e.preventDefault(); const all = $$(`input.trou[data-b="${t.dataset.b}"]`), i = all.indexOf(t); if (i < all.length - 1) all[i + 1].focus(); else ExerciseRenderer.check(+t.dataset.b); return; }
  if (t.matches && t.matches('i.dit') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ACTIONS.say(t); return; }
  if (t.closest && t.closest('input,select,textarea')) return;
  // cours : ← et → passent d'une partie à l'autre, comme dans la page d'origine
  if (state.module !== 'vocabulaire' && !state.search && !e.altKey && !e.ctrlKey && !e.metaKey && !(t.closest && t.closest('.chips-nav'))) { if (e.key === 'ArrowRight') coursePas(1); else if (e.key === 'ArrowLeft') coursePas(-1); return; }
  if (state.module === 'vocabulaire' && state.vocab.mode === 'learn' && !state.search && !e.altKey && !e.ctrlKey && !e.metaKey) { if (e.key === 'ArrowRight') ACTIONS.next(); else if (e.key === 'ArrowLeft') ACTIONS.prev(); }
});
window.addEventListener('hashchange', () => { if (MULTI) { if (readPageHash()) { quiz = null; state.search = ''; $('#search').value = ''; render(); scrollTop(); } return; } const l = state.lang, m = state.module; fromHash(); if (l !== state.lang || m !== state.module) { state.cours.vue = 'accueil'; quiz = null; render(); } });
window.addEventListener('resize', () => { if (innerWidth >= 900 && state.sheet) { state.sheet = false; render(); } });

/* ---------- Démarrage ---------- */
if (Voice.can) { try { window.speechSynthesis.onvoiceschanged = () => Voice.load(); } catch (e) { /* rien */ } Voice.load(); setTimeout(() => { Voice.ready = true; AudioSettings.fill(); }, 2500); }
if (MULTI) { readPageHash(); $('#file-chip').hidden = true; }
render();
if (!Store.ok) $('#nostore').hidden = false;
if (!Voice.can && $('#nosound')) $('#nosound').hidden = false;
window.LanguageAtlas = { state, CONFIG, render }; // pour les tests
})();
