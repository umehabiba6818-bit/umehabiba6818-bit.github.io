import { initHero } from './hero.js';
import { initAsk } from './ask.js';
import { initKMeans, initSRMini, initCompare, initDegreeArt, initPortrait } from './visuals.js';

const EMAIL = 'ume.habiba6818@gmail.com';
const GITHUB = 'https://github.com/umehabiba6818-bit';
const CV = 'assets/docs/Ume-Habiba-Tariq-CV.pdf';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

/* ---------- toast ---------- */
const toastEl = $('[data-toast]');
let toastTimer = 0;
function toast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2400);
}

/* ---------- clipboard ---------- */
async function copyEmail() {
  let ok = false;
  try {
    await navigator.clipboard.writeText(EMAIL);
    ok = true;
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = EMAIL;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(ta);
    ta.select();
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    ta.remove();
  }
  toast(ok ? `Copied ${EMAIL}` : `Copy failed. The address is ${EMAIL}`);
  return ok;
}

/* ---------- theme ---------- */
const themeMeta = $('meta[name="theme-color"]');
function currentTheme() { return html.dataset.theme === 'light' ? 'light' : 'dark'; }
function syncThemeUI() {
  const t = currentTheme();
  const next = t === 'dark' ? 'light' : 'dark';
  $$('[data-theme-toggle]').forEach((b) => {
    if (b.classList.contains('icon-btn')) b.setAttribute('aria-label', `Switch to ${next} theme`);
  });
  $$('[data-theme-label]').forEach((l) => { l.textContent = `${next[0].toUpperCase()}${next.slice(1)} theme`; });
  themeMeta?.setAttribute('content', t === 'dark' ? '#0A0A0B' : '#F3EFE8');
}
function setTheme(next, origin) {
  const apply = () => {
    html.dataset.theme = next;
    try { localStorage.setItem('uht-theme', next); } catch (e) { /* private mode */ }
    syncThemeUI();
  };
  if (!document.startViewTransition || reduceMotion()) { apply(); return; }
  const x = origin?.x ?? window.innerWidth - 120;
  const y = origin?.y ?? 34;
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const vt = document.startViewTransition(apply);
  vt.ready.then(() => {
    html.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 720, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {});
}
function toggleTheme(origin) { setTheme(currentTheme() === 'dark' ? 'light' : 'dark', origin); }
$$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', (e) => {
  const r = b.getBoundingClientRect();
  toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  if (b.closest('[data-mobile-menu]')) closeMenu();
}));
syncThemeUI();

/* ---------- modifier key label ---------- */
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
$$('[data-modkey]').forEach((el) => { el.textContent = isMac ? '⌘' : 'Ctrl'; });

/* ---------- navigation ---------- */
const nav = $('[data-nav]');
const hero = $('[data-hero]');
if (nav && hero) {
  const setOver = (over) => {
    if (over) { nav.dataset.over = 'hero'; nav.dataset.theme = 'dark'; }
    else { delete nav.dataset.over; delete nav.dataset.theme; }
  };
  new IntersectionObserver(([e]) => setOver(e.isIntersecting && !menuOpen()), {
    rootMargin: `-${parseInt(getComputedStyle(html).getPropertyValue('--nav-h'), 10) || 68}px 0px 0px 0px`,
    threshold: 0,
  }).observe(hero);
}

const navLinks = $$('[data-navlink]');
const tracked = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
if (tracked.length) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => {
        if (a.getAttribute('href') === `#${e.target.id}`) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  tracked.forEach((s) => io.observe(s));
  // clear the marker when the hero or a section without a nav link is in the middle
  const others = $$('main > section').filter((s) => !tracked.includes(s));
  const io2 = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) navLinks.forEach((a) => a.removeAttribute('aria-current')); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  others.forEach((s) => io2.observe(s));
}

/* ---------- mobile menu ---------- */
const menuBtn = $('[data-menu-toggle]');
const menu = $('[data-mobile-menu]');
function menuOpen() { return menuBtn?.getAttribute('aria-expanded') === 'true'; }
function openMenu() {
  if (!menu || !menuBtn) return;
  menu.hidden = false;
  menuBtn.setAttribute('aria-expanded', 'true');
  menuBtn.setAttribute('aria-label', 'Close menu');
  html.style.overflow = 'hidden';
  delete nav.dataset.over;
  delete nav.dataset.theme;
  menu.querySelector('a')?.focus();
}
function closeMenu(focusBtn = false) {
  if (!menu || !menuBtn || !menuOpen()) return;
  menu.hidden = true;
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.setAttribute('aria-label', 'Open menu');
  html.style.overflow = '';
  if (hero && hero.getBoundingClientRect().bottom > 70) { nav.dataset.over = 'hero'; nav.dataset.theme = 'dark'; }
  if (focusBtn) menuBtn.focus();
}
menuBtn?.addEventListener('click', () => (menuOpen() ? closeMenu() : openMenu()));
menu?.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen()) closeMenu(true); });
matchMedia('(min-width: 1021px)').addEventListener('change', (e) => { if (e.matches) closeMenu(); });

/* ---------- hero ---------- */
if (hero) initHero(hero);

// a small magnetic pull on the main hero button, for fine pointers only
$$('[data-magnetic]').forEach((el) => {
  if (!finePointer.matches || reduceMotion()) return;
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
    const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    el.style.translate = `${(dx * 10).toFixed(1)}px ${(dy * 8).toFixed(1)}px`;
  });
  el.addEventListener('pointerleave', () => { el.style.translate = ''; });
});

/* ---------- statement: words light up as it passes through the screen ---------- */
const statement = $('[data-statement]');
if (statement && !reduceMotion()) {
  const text = statement.textContent.trim();
  const keys = new Set(['both', 'sides']);
  statement.innerHTML = text.split(/\s+/).map((w) => {
    const bare = w.toLowerCase().replace(/[^a-z]/g, '');
    return `<span class="w${keys.has(bare) ? ' is-key' : ''}">${w}</span>`;
  }).join(' ');
  statement.classList.add('is-armed');
  const ws = $$('.w', statement);
  let ticking = false, active = false, lastN = -1;
  const update = () => {
    ticking = false;
    const r = statement.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.82 - r.top) / (r.height + vh * 0.32)));
    const n = Math.round(p * ws.length);
    if (n === lastN) return;
    lastN = n;
    ws.forEach((w, i) => w.classList.toggle('is-on', i < n));
  };
  const onScroll = () => { if (active && !ticking) { ticking = true; requestAnimationFrame(update); } };
  new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active) update(); }, { rootMargin: '10% 0px' }).observe(statement);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
}

/* ---------- expertise visuals ---------- */
const km = $('[data-kmeans]');
if (km) initKMeans(km);
const srMini = $('[data-sr-mini]');
if (srMini) initSRMini(srMini);
const degreeArt = $('.degree__art');
if (degreeArt) initDegreeArt(degreeArt);
$$('[data-portrait]').forEach(initPortrait);

/* ---------- work: tabs on desktop, a full list on phones ---------- */
const tabsWrap = $('[data-work-tabs]');
const tabs = $$('[data-work-tab]');
const projects = $$('[data-project]');
const desktop = matchMedia('(min-width: 900px)');
let activeProject = projects[0]?.id;

function selectProject(id, { focus = false } = {}) {
  const p = projects.find((x) => x.id === id);
  if (!p) return;
  activeProject = id;
  projects.forEach((x) => x.classList.toggle('is-active', x === p));
  tabs.forEach((t) => {
    const on = t.dataset.workTab === id;
    t.setAttribute('aria-selected', String(on));
    if (desktop.matches) t.tabIndex = on ? 0 : -1;
    if (on && focus) t.focus();
  });
}
function workA11y() {
  if (!tabsWrap) return;
  if (desktop.matches) {
    tabsWrap.setAttribute('role', 'tablist');
    tabs.forEach((t) => {
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', t.dataset.workTab);
    });
    projects.forEach((p) => {
      p.setAttribute('role', 'tabpanel');
      const t = tabs.find((x) => x.dataset.workTab === p.id);
      if (t) p.setAttribute('aria-labelledby', t.id);
    });
  } else {
    tabsWrap.removeAttribute('role');
    tabs.forEach((t) => { t.removeAttribute('role'); t.removeAttribute('aria-controls'); t.removeAttribute('tabindex'); });
    projects.forEach((p) => { p.removeAttribute('role'); p.removeAttribute('aria-labelledby'); });
  }
  selectProject(activeProject);
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectProject(t.dataset.workTab));
  t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && desktop.matches) selectProject(t.dataset.workTab); });
  t.addEventListener('keydown', (e) => {
    let j = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % tabs.length;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = tabs.length - 1;
    if (j < 0) return;
    e.preventDefault();
    selectProject(tabs[j].dataset.workTab, { focus: true });
  });
});
desktop.addEventListener('change', workA11y);
workA11y();
const compare = $('[data-compare]');
if (compare) initCompare(compare);

/* ---------- in-page links to projects and roles ---------- */
function flash(el) {
  el.classList.remove('is-flash');
  void el.offsetWidth;
  el.classList.add('is-flash');
  setTimeout(() => el.classList.remove('is-flash'), 1800);
}
function goTo(hash) {
  const target = hash && $(hash);
  if (!target) return false;
  if (target.matches('[data-project]')) {
    selectProject(target.id);
    const dest = desktop.matches ? $('#work') : target;
    dest.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
  } else {
    target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: target.matches('.role') ? 'center' : 'start' });
    if (target.matches('.role')) setTimeout(() => flash(target), 450);
  }
  history.replaceState(null, '', hash);
  return true;
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
  const hash = a.getAttribute('href');
  if (/^#(p-|role-)/.test(hash)) {
    e.preventDefault();
    goTo(hash);
  }
});
if (/^#(p-|role-)/.test(location.hash)) setTimeout(() => goTo(location.hash), 60);

/* ---------- experience: spectrum and filter ---------- */
const spectrum = $('[data-spectrum]');
if (spectrum) {
  new IntersectionObserver(([e], io) => {
    if (e.isIntersecting) { spectrum.classList.add('is-drawn'); io.disconnect(); }
  }, { threshold: 0.4 }).observe(spectrum);
  $$('[data-role-link]', spectrum).forEach((n) => {
    const role = $(`#${n.dataset.roleLink}`);
    n.addEventListener('pointerenter', () => role?.classList.add('is-flash'));
    n.addEventListener('pointerleave', () => role?.classList.remove('is-flash'));
  });
}
const filterBtns = $$('[data-filter]');
const roles = $$('.role[data-track]');
filterBtns.forEach((b) => b.addEventListener('click', () => {
  const f = b.dataset.filter;
  filterBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  roles.forEach((r) => {
    const on = f === 'all' || r.dataset.track.split(' ').includes(f);
    r.classList.toggle('is-dim', !on);
    $(`[data-role-link="${r.id}"]`)?.classList.toggle('is-dim', !on);
  });
}));

/* ---------- skills: evidence map ---------- */
const ROLE = {
  cleanse: ['Role', 'Cleanse Co, Canada', '#role-cleanse'],
  criterion: ['Role', 'Criterion Capital, UK', '#role-criterion'],
  qubitars: ['Role', 'Qubitars Technologies', '#role-qubitars'],
  freelance: ['Role', 'Freelance AI Engineer and Data Analyst', '#role-freelance'],
  sirovista: ['Role', 'Sirovista, AI Engineer (LLM Trainer)', '#role-sirovista'],
};
const PROJ = {
  sr: ['Project', 'Adaptive bit mapping for super-resolution', '#p-sr'],
  pdf: ['Project', 'AI PDF chatbot', '#p-pdf'],
  med: ['Project', 'AI medical health assistant', '#p-med'],
  dsp: ['Project', 'Disease and symptom prediction', '#p-dsp'],
  sales: ['Project', 'Online sales data analysis', '#p-sales'],
};
const E = (src, note) => ({ type: src[0], name: src[1], href: src[2], note });
const EVIDENCE = {
  python: { name: 'Python', items: [E(ROLE.freelance, '20+ AI, ML and analytics projects built in Python.')] },
  sql: { name: 'SQL', items: [E(ROLE.freelance, 'Data preparation for freelance AI and analytics projects.')] },
  r: { name: 'R and ggplot2', items: [E(PROJ.sales, 'Cleaned and analysed large sales datasets, charts in ggplot2.')] },
  sklearn: { name: 'Scikit-learn', items: [E(ROLE.freelance, 'Modelling and evaluation in freelance ML projects.')] },
  dl: { name: 'TensorFlow, Keras and PyTorch', items: [E(ROLE.freelance, 'Deep learning work in freelance AI projects.')] },
  classification: { name: 'Classification', items: [E(PROJ.dsp, 'A trained model predicts likely conditions from symptoms.')] },
  llm: { name: 'LLMs', items: [E(ROLE.sirovista, 'Trained and evaluated LLMs, project-based, 2025.'), E(PROJ.med, 'An LLM with retrieval answers health questions.'), E(PROJ.pdf, 'Answers questions about an uploaded PDF.')] },
  'llm-eval': { name: 'LLM training and evaluation', items: [E(ROLE.sirovista, 'Rated outputs, wrote prompts and ideal responses, flagged hallucinations.')] },
  rag: { name: 'RAG', items: [E(PROJ.pdf, 'Upload a PDF and query it in natural language.'), E(PROJ.med, 'LLM with retrieval for health questions and reports.')] },
  docint: { name: 'Document intelligence', items: [E(PROJ.pdf, 'Natural-language questions over PDF documents.'), E(PROJ.med, 'Summarises medical reports.')] },
  assistants: { name: 'AI assistants', items: [E(PROJ.med, 'Answers health queries and summarises reports.'), E(PROJ.pdf, 'A chat assistant over your PDFs.')] },
  sr: { name: 'Image super-resolution', items: [E(PROJ.sr, 'Experiments on adaptive bit mapping, measured in PSNR and SSIM.')] },
  web: { name: 'Website development', items: [E(ROLE.cleanse, 'Maintained the company websites.'), E(PROJ.dsp, 'Built a full-stack web app around an ML model.')] },
  lms: { name: 'LMS administration', items: [E(ROLE.cleanse, 'Training Portal Administrator for the LMS training portals.')] },
  qa: { name: 'QA and technical support', items: [E(ROLE.cleanse, 'Tested software and mobile apps, reported bugs, gave technical support.')] },
  procore: { name: 'Procore', items: [E(ROLE.criterion, 'Documentation, drawings, RFIs, submittals and approvals in Procore.')] },
  sales: { name: 'Lead generation and B2B sales', items: [E(ROLE.qubitars, 'Sold SaaS and cloud solutions to B2B clients, lead to close.'), E(ROLE.cleanse, 'Generated leads and handled sales inquiries.')] },
  proposals: { name: 'Proposals and quotations', items: [E(ROLE.cleanse, 'Prepared proposals and quotations for clients.')] },
  billing: { name: 'Invoice and payment follow-up', items: [E(ROLE.cleanse, 'Followed up on invoices and payments.'), E(ROLE.criterion, 'Tracked budgets and invoices.')] },
};
const evidence = $('[data-evidence]');
const evSkill = $('[data-evidence-skill]');
const evList = $('[data-evidence-list]');
const skillBtns = $$('button.skill[data-skill]');
function showSkill(key, { animate = true } = {}) {
  const data = EVIDENCE[key];
  if (!data || !evidence) return;
  skillBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.skill === key)));
  evSkill.textContent = data.name;
  evList.innerHTML = data.items.map((it) => `
    <li><a href="${it.href}"><span class="evidence__type">${it.type}</span><span class="evidence__name">${it.name}</span><span class="evidence__note">${it.note}</span></a></li>`).join('');
  if (animate && !reduceMotion()) {
    evidence.classList.remove('is-swap');
    void evidence.offsetWidth;
    evidence.classList.add('is-swap');
  }
}
skillBtns.forEach((b) => b.addEventListener('click', () => {
  showSkill(b.dataset.skill);
  if (!desktop.matches || window.innerWidth <= 1020) evidence?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'nearest' });
}));
showSkill('rag', { animate: false });

/* ---------- ask my CV ---------- */
const askUI = $('[data-ask-ui]');
const asker = askUI ? initAsk(askUI) : null;

/* ---------- contact form: drafts an email in the visitor's mail app ---------- */
const form = $('[data-contact-form]');
if (form) {
  const status = $('[data-form-status]', form);
  const fields = {
    name: [form.elements.name, (v) => (v.trim().length < 2 ? 'Write your name, so I know who to reply to.' : '')],
    email: [form.elements.email, (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Write an email address like name@company.com.')],
    message: [form.elements.message, (v) => (v.trim().length < 10 ? 'Write a few words about the role or the project.' : '')],
  };
  const check = (key) => {
    const [el, rule] = fields[key];
    const msg = rule(el.value);
    const wrap = el.closest('.field');
    wrap.classList.toggle('is-invalid', !!msg);
    el.setAttribute('aria-invalid', String(!!msg));
    $('[data-err]', wrap).textContent = msg;
    return !msg;
  };
  Object.keys(fields).forEach((k) => {
    fields[k][0].addEventListener('blur', () => { if (fields[k][0].value) check(k); });
    fields[k][0].addEventListener('input', () => { if (fields[k][0].closest('.field').classList.contains('is-invalid')) check(k); });
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = Object.keys(fields).map(check).every(Boolean);
    if (!ok) {
      const first = Object.values(fields).find(([el]) => el.getAttribute('aria-invalid') === 'true');
      first?.[0].focus();
      status.textContent = '';
      return;
    }
    const topic = form.elements.topic.value;
    const name = fields.name[0].value.trim();
    const email = fields.email[0].value.trim();
    const msg = fields.message[0].value.trim();
    const subject = `${topic} · from ${name}`;
    const body = `${msg}\n\n${name}\n${email}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = `Your email app should now open with the message ready to send. If nothing opens, write to ${EMAIL}.`;
  });
}

$$('[data-copy-email]').forEach((b) => b.addEventListener('click', async () => {
  const label = $('[data-copy-label]', b);
  const ok = await copyEmail();
  if (label && ok) {
    label.textContent = 'Copied';
    setTimeout(() => { label.textContent = 'Copy email address'; }, 2000);
  }
}));

$$('[data-year]').forEach((y) => { y.textContent = String(new Date().getFullYear()); });

/* ---------- command palette ---------- */
const palette = $('[data-palette]');
const pInput = $('[data-palette-input]');
const pList = $('[data-palette-list]');
const go = (hash) => () => goTo(hash) || $(hash)?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth' });
const COMMANDS = [
  { group: 'Go to', label: 'About me', icon: 'i-arrow', run: go('#about') },
  { group: 'Go to', label: 'Six kinds of work', icon: 'i-arrow', run: go('#expertise') },
  { group: 'Go to', label: 'Selected projects', icon: 'i-arrow', run: go('#work') },
  { group: 'Go to', label: 'Experience', icon: 'i-arrow', run: go('#experience') },
  { group: 'Go to', label: 'Skills', icon: 'i-arrow', run: go('#skills') },
  { group: 'Go to', label: 'Ask my CV', icon: 'i-arrow', run: () => { go('#ask')(); setTimeout(() => asker?.focus(), 500); } },
  { group: 'Go to', label: 'Education and certifications', icon: 'i-arrow', run: go('#education') },
  { group: 'Go to', label: 'Contact', icon: 'i-arrow', run: go('#contact') },
  { group: 'Actions', label: 'Copy email address', icon: 'i-copy', run: copyEmail },
  { group: 'Actions', label: 'Write an email', icon: 'i-mail', run: () => { window.location.href = `mailto:${EMAIL}`; } },
  { group: 'Actions', label: 'Download CV (PDF)', icon: 'i-download', run: () => { const a = document.createElement('a'); a.href = CV; a.download = ''; document.body.appendChild(a); a.click(); a.remove(); } },
  { group: 'Actions', label: 'Open GitHub profile', icon: 'i-github', run: () => window.open(GITHUB, '_blank', 'noopener') },
  { group: 'Actions', label: () => (currentTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'), icon: () => (currentTheme() === 'dark' ? 'i-sun' : 'i-moon'), run: () => toggleTheme() },
];
let pItems = [], pSel = 0;
const val = (v) => (typeof v === 'function' ? v() : v);
function renderPalette() {
  const q = pInput.value.trim().toLowerCase();
  const list = COMMANDS.filter((c) => !q || val(c.label).toLowerCase().includes(q) || c.group.toLowerCase().includes(q));
  const items = [...list];
  if (q.length > 3 && asker) {
    items.push({ group: 'Ask my CV', label: `Search my CV for “${pInput.value.trim()}”`, icon: 'i-search', run: () => { go('#ask')(); setTimeout(() => asker.ask(pInput.value.trim() || q), 350); } });
  }
  pItems = items;
  pSel = Math.min(pSel, Math.max(0, items.length - 1));
  if (!items.length) {
    pList.innerHTML = '<li class="palette__empty" role="presentation">No matching command</li>';
    pInput.removeAttribute('aria-activedescendant');
    return;
  }
  let lastGroup = '';
  pList.innerHTML = items.map((c, i) => {
    const head = c.group !== lastGroup ? `<li class="palette__group" role="presentation">${c.group}</li>` : '';
    lastGroup = c.group;
    return `${head}<li class="palette__item" role="option" id="pc-${i}" data-i="${i}" aria-selected="${i === pSel}"><svg class="icon" aria-hidden="true"><use href="#${val(c.icon)}"/></svg><span>${val(c.label).replace(/</g, '&lt;')}</span>${i === pSel ? '<kbd>Enter</kbd>' : ''}</li>`;
  }).join('');
  pInput.setAttribute('aria-activedescendant', `pc-${pSel}`);
  $(`#pc-${pSel}`, pList)?.scrollIntoView({ block: 'nearest' });
}
function openPalette() {
  if (!palette || palette.open) return;
  closeMenu();
  pInput.value = '';
  pSel = 0;
  renderPalette();
  palette.showModal();
  pInput.focus();
}
function runPalette(i) {
  const c = pItems[i];
  if (!c) return;
  palette.close();
  setTimeout(() => c.run(), 30);
}
$$('[data-palette-open]').forEach((b) => b.addEventListener('click', openPalette));
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (palette?.open) palette.close(); else openPalette();
  }
});
pInput?.addEventListener('input', () => { pSel = 0; renderPalette(); });
pInput?.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); pSel = (pSel + 1) % Math.max(1, pItems.length); renderPalette(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); pSel = (pSel - 1 + pItems.length) % Math.max(1, pItems.length); renderPalette(); }
  else if (e.key === 'Enter') { e.preventDefault(); runPalette(pSel); }
});
pList?.addEventListener('click', (e) => {
  const li = e.target.closest('.palette__item');
  if (li) runPalette(Number(li.dataset.i));
});
pList?.addEventListener('pointermove', (e) => {
  const li = e.target.closest('.palette__item');
  if (!li) return;
  const i = Number(li.dataset.i);
  if (i === pSel) return;
  pSel = i;
  $$('.palette__item', pList).forEach((el) => {
    const on = Number(el.dataset.i) === i;
    el.setAttribute('aria-selected', String(on));
    el.querySelector('kbd')?.remove();
    if (on) el.insertAdjacentHTML('beforeend', '<kbd>Enter</kbd>');
  });
  pInput.setAttribute('aria-activedescendant', `pc-${i}`);
});
palette?.addEventListener('click', (e) => { if (e.target === palette) palette.close(); });

html.classList.add('is-ready');
html.dataset.ready = '1';
