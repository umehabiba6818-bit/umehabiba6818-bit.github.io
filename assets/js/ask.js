// Ask my CV: extractive question answering over this page, in the browser.
// Passages are the elements marked [data-ask]. Retrieval is BM25 with light stemming and a small
// synonym table. The answer is the best-matching sentence, quoted, with its sources. No generation.

const STOP = new Set(`a an the and or of to in on for with at by from is are was were be been being do does did done have has had having
i me my mine myself you your yours she her hers he him his it its this that these those what which who whom whose how when where why
can could would should will shall may might must just about into over than then there their them they we our us as if so not no yes
any all some more most other such only own same too very also tell show give get got know does anything something ever kind kinds
please hi hello thanks thank much many lot use used uses using make made like want need good well able really work`.split(/\s+/));

const SYN = {
  llm: ['language', 'model'], llms: ['llm', 'language', 'model'], language: ['llm'], gpt: ['llm', 'language', 'model'], chatgpt: ['llm', 'language', 'model'],
  rag: ['retrieval', 'pdf', 'document'], retrieval: ['rag'], chatbot: ['assistant', 'rag', 'pdf'], assistant: ['chatbot', 'assistants'],
  ml: ['machine', 'learning'], ai: ['artificial', 'generative'], genai: ['generative', 'ai'], generative: ['genai', 'ai'],
  study: ['education', 'degree', 'university', 'graduated'], studied: ['education', 'degree', 'university'], college: ['university', 'degree'],
  university: ['degree', 'education', 'gift'], school: ['university', 'education'], education: ['degree', 'university', 'graduated'],
  degree: ['bs', 'university', 'graduated'], graduate: ['graduated', 'degree'], qualification: ['degree', 'certification'],
  sales: ['sold', 'sell', 'business', 'b2b', 'lead', 'pipeline', 'closing', 'client'], sell: ['sales', 'sold'], selling: ['sales', 'sold'],
  business: ['b2b', 'sales', 'developer'], bd: ['business', 'development', 'developer'], commercial: ['sales', 'business', 'client'],
  experience: ['role', 'worked'], job: ['role', 'worked'], jobs: ['role', 'worked'], employer: ['company', 'role'], company: ['role'],
  research: ['researcher', 'experiment', 'cvpr', 'resolution'], paper: ['research', 'cvpr'], thesis: ['research'],
  vision: ['computer', 'image', 'resolution'], image: ['vision', 'resolution'], cv: ['computer', 'vision', 'resolution', 'education', 'experience'],
  library: ['scikit', 'tensorflow', 'keras', 'pytorch', 'pandas', 'numpy'], libraries: ['scikit', 'tensorflow', 'keras', 'pytorch', 'pandas', 'numpy'],
  framework: ['tensorflow', 'keras', 'pytorch', 'scikit'], frameworks: ['tensorflow', 'keras', 'pytorch', 'scikit'],
  deep: ['tensorflow', 'keras', 'pytorch'], tools: ['python', 'sql', 'power', 'tableau'], stack: ['python', 'sql', 'tensorflow', 'pytorch'],
  dashboard: ['power', 'bi', 'tableau', 'excel'], visualization: ['visualisation', 'chart', 'ggplot2', 'matplotlib', 'seaborn'],
  visualisation: ['visualization', 'chart', 'ggplot2'], charts: ['chart', 'visualisation'], analytics: ['analysis', 'data'], analysis: ['analytics', 'analysed'],
  contact: ['email', 'reach', 'gmail', 'write'], email: ['contact', 'gmail'], reach: ['contact', 'email'], hire: ['contact', 'role', 'project'],
  location: ['remote'], based: ['remote', 'remotely', 'location'], relocate: ['remote'], onsite: ['remote'], office: ['remote'], timezone: ['remote'], procore: ['rfis', 'submittals', 'drawings'], live: ['remote', 'location'], located: ['remote', 'location'], country: ['remote', 'location'], where: ['remote', 'location'],
  certificate: ['certification', 'google', 'certified'], certificates: ['certification', 'google', 'certified'], certification: ['certificate', 'google', 'certified'],
  certified: ['certification'], courses: ['certification'], course: ['certification'],
  hallucination: ['evaluate', 'evaluation', 'rated', 'flagged'], evaluation: ['evaluate', 'evaluated', 'rated'], evaluate: ['evaluation', 'evaluated', 'rated'],
  freelance: ['freelancer', 'client', 'project'], freelancer: ['freelance'], clients: ['client'], project: ['projects'],
  qa: ['tested', 'bug', 'testing'], testing: ['qa', 'tested', 'bug'], tester: ['qa', 'tested'],
  english: ['communication'], communication: ['english'], remote: ['remotely'], medical: ['health'], health: ['medical'],
  prediction: ['predict'], predict: ['prediction'], disease: ['symptom', 'condition'], symptoms: ['symptom', 'disease'],
  website: ['web', 'websites'], web: ['website', 'websites'], lms: ['training', 'portal'], portal: ['lms', 'training'],
};

// stems: "based" → "bas", "located" → "locat", "onsite" → "onsit", "relocate" → "relocat", "office" → "offic"
const REPLACE = new Set(['bas', 'locat', 'location', 'onsit', 'relocat', 'offic']);

const STEM_CACHE = new Map();
function stem(w) {
  if (STEM_CACHE.has(w)) return STEM_CACHE.get(w);
  let s = w;
  if (s.length > 5 && s.endsWith('ies')) s = s.slice(0, -3) + 'y';
  else if (s.length > 5 && s.endsWith('ing')) s = s.slice(0, -3);
  else if (s.length > 4 && s.endsWith('ed') && !s.endsWith('eed')) s = s.slice(0, -2);
  else if (s.length > 3 && s.endsWith('s') && !s.endsWith('ss') && !s.endsWith('us') && !s.endsWith('is')) s = s.slice(0, -1);
  if (s.length > 4 && s.endsWith('e')) s = s.slice(0, -1);
  STEM_CACHE.set(w, s);
  return s;
}

function words(text) {
  return (text.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9+]+/g) || []);
}
function tokens(text) {
  return words(text).filter((w) => !STOP.has(w) && w.length > 1).map(stem);
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function highlight(text, hits) {
  return esc(text).replace(/[A-Za-z0-9+’']+/g, (w) => {
    const t = stem(w.toLowerCase().replace(/[’']/g, ''));
    return hits.has(t) && !STOP.has(w.toLowerCase()) ? `<mark>${w}</mark>` : w;
  });
}

function sentences(text) {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9“"])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
}

export function buildIndex(scope = document) {
  const docs = [];
  scope.querySelectorAll('[data-ask]').forEach((el) => {
    const clone = el.cloneNode(true);
    clone.querySelectorAll('[data-ask-skip], [aria-hidden="true"], .sr-only, svg, canvas').forEach((n) => n.remove());
    // keep list items and blocks apart so sentences split cleanly
    clone.querySelectorAll('[data-ask-as]').forEach((n) => { n.textContent = n.dataset.askAs; });
    clone.querySelectorAll('li, p, dd, dt, h2, h3, h4, a, button, time, .project__meta > span').forEach((n) => n.append('. '));
    const text = clone.textContent.replace(/\s+/g, ' ').replace(/(?:\s*\.)+/g, '.').replace(/\.(?=[A-Z])/g, '. ').trim();
    const target = el.id ? `#${el.id}` : `#${el.closest('section[id]')?.id || 'main'}`;
    const label = el.dataset.askLabel || el.closest('section')?.querySelector('h2')?.textContent || 'This page';
    // the label counts twice, like a title field
    const toks = tokens(`${label} ${label} ${text}`);
    const tf = new Map();
    toks.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
    docs.push({ label, text, target, len: toks.length, tf, list: el.hasAttribute('data-ask-list') });
  });
  const df = new Map();
  docs.forEach((d) => d.tf.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)));
  const avg = docs.reduce((s, d) => s + d.len, 0) / Math.max(1, docs.length);
  const N = docs.length;
  const idf = (t) => {
    const n = df.get(t) || 0;
    return n ? Math.log(1 + (N - n + 0.5) / (n + 0.5)) : 0;
  };
  return { docs, idf, avg, N };
}

export function search(index, query, k = 3) {
  const t0 = performance.now();
  const base = tokens(query);
  const q = new Map();
  // words that only stand in for a topic are searched through their synonyms, at full weight:
  // "based" means location here, and must not match "project-based"
  const swap = (t) => REPLACE.has(t);
  base.forEach((t) => { if (!swap(t)) q.set(t, Math.max(q.get(t) || 0, 1)); });
  base.forEach((t) => {
    const raw = Object.keys(SYN).find((key) => stem(key) === t);
    (SYN[raw] || []).forEach((s) => {
      const st = stem(s);
      const w = swap(t) ? 1 : 0.45;
      if ((q.get(st) || 0) < w) q.set(st, w);
    });
  });
  const k1 = 1.3, b = 0.55;
  const scored = index.docs.map((d) => {
    let score = 0;
    const hits = new Set();
    q.forEach((w, t) => {
      const f = d.tf.get(t);
      if (!f) return;
      hits.add(t);
      score += w * index.idf(t) * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (d.len / index.avg))));
    });
    // lists of skill names are short and keyword-dense; a full sentence should win a close call
    if (d.list) score *= 0.82;
    return { d, score, hits };
  }).filter((r) => r.score > 0).sort((a, b2) => b2.score - a.score);

  const top = scored[0];
  const baseHit = top && base.some((t) => top.hits.has(t));
  const ok = top && top.score >= 1.15 && (baseHit || top.score >= 2.2);
  const results = ok ? scored.filter((r) => r.score >= top.score * 0.38).slice(0, k) : [];

  // The answer is quoted from the best passage. Headings and labels are too short to answer with,
  // so sentences under five content words are skipped unless they hold an email address. A passage
  // marked as a list (certificates, a skill group) answers with its items. When the top passage
  // has no usable sentence, the second one answers.
  let answer = '';
  let from = results[0] || null;
  const scoreSentence = (s) => {
    const st = new Set(tokens(s));
    let sc = 0;
    q.forEach((w, t) => { if (st.has(t)) sc += w * index.idf(t); });
    return { sc: sc / Math.pow(Math.max(8, st.size), 0.12), n: st.size };
  };
  const answerFrom = (r) => {
    if (r.d.list) {
      const items = r.d.text.split(/\.\s*/).map((x) => x.trim()).filter(Boolean);
      return `${items.slice(0, 10).join(', ')}.`;
    }
    const ss = sentences(r.d.text);
    let best = null;
    ss.forEach((x) => {
      const { sc, n } = scoreSentence(x);
      if (sc <= 0 || (n < 5 && !x.includes('@'))) return;
      if (!best || sc > best.sc) best = { x, sc };
    });
    if (best) return best.x;
    // the passage matched on its title (a company, a project): answer with its first full sentence
    if (r === results[0]) return ss.find((x) => tokens(x).length >= 5) || '';
    return '';
  };
  for (const r of results.slice(0, 2)) {
    answer = answerFrom(r);
    if (answer) { from = r; break; }
  }
  if (!answer && results.length) answer = sentences(results[0].d.text)[0] || '';
  return {
    query,
    terms: q,
    results,
    answer,
    from,
    ms: performance.now() - t0,
    searched: index.N,
    matched: scored.length,
  };
}

export function initAsk(root) {
  const form = root.querySelector('[data-ask-form]');
  const input = root.querySelector('[data-ask-input]');
  const out = root.querySelector('[data-ask-out]');
  const meta = root.querySelector('[data-ask-meta]');
  const chips = root.querySelector('[data-ask-chips]');
  if (!form || !input || !out) return null;

  let index = null;
  const ensure = () => {
    if (!index) {
      index = buildIndex(document);
      if (meta) meta.textContent = `BM25 over ${index.N} passages · runs locally`;
    }
    return index;
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let typing = 0;

  function render(res) {
    clearInterval(typing);
    out.scrollTop = 0;
    const hits = new Set(res.terms.keys());
    const stat = `${res.searched} passages searched · ${res.results.length} cited · ${res.ms < 1 ? '<1' : res.ms.toFixed(1)} ms`;
    if (!res.results.length) {
      out.innerHTML = `
        <div class="ans ans__none">
          <div class="ans__head"><span>No passage matched</span><span>${stat}</span></div>
          <p>That isn’t on this page, so I won’t guess. Email me and I’ll answer it myself.</p>
          <a class="link-arrow" href="mailto:ume.habiba6818@gmail.com?subject=${encodeURIComponent('Question: ' + res.query)}"><span>Email this question</span><svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg></a>
        </div>`;
      return;
    }
    const top = res.results[0];
    const max = top.score;
    out.innerHTML = `
      <div class="ans">
        <div class="ans__head"><span>Quoted from <b>${esc((res.from || top).d.label)}</b></span><span>${stat}</span></div>
        <p class="ans__text" data-ans-text></p>
        <div class="ans__srcs">
          ${res.results.map((r, i) => {
            const snip = bestSnippet(r.d.text, r.hits);
            const pct = Math.max(8, Math.round((r.score / max) * 100));
            return `<a class="src" href="${r.d.target}">
              <span class="src__n">[${i + 1}]</span>
              <span class="src__label">${esc(r.d.label)}</span>
              <span class="src__score"><span class="src__bar"><i style="width:${pct}%"></i></span>${r.score.toFixed(2)}</span>
              <span class="src__snip">${highlight(snip, r.hits)}</span>
            </a>`;
          }).join('')}
        </div>
      </div>`;
    const el = out.querySelector('[data-ans-text]');
    const full = highlight(res.answer, hits);
    if (reduce) { el.innerHTML = full; return; }
    // stream the quote in, a few characters per frame, like a model would, but from the source text
    const plain = res.answer;
    let i = 0;
    const step = Math.max(2, Math.round(plain.length / 60));
    el.innerHTML = '<span class="caret"></span>';
    typing = setInterval(() => {
      i = Math.min(plain.length, i + step);
      if (i >= plain.length) {
        clearInterval(typing);
        el.innerHTML = full;
        return;
      }
      el.innerHTML = `${esc(plain.slice(0, i))}<span class="caret"></span>`;
    }, 16);
  }

  function bestSnippet(text, hits) {
    const ss = sentences(text);
    let best = ss[0] || text, bs = -1;
    ss.forEach((s) => {
      const st = tokens(s);
      const sc = st.filter((t) => hits.has(t)).length / Math.pow(st.length + 2, 0.3);
      if (sc > bs) { bs = sc; best = s; }
    });
    return best.length > 220 ? `${best.slice(0, 217).trim()}…` : best;
  }

  function ask(q) {
    const query = q.trim();
    if (!query) {
      out.innerHTML = '<p class="term__idle">Type a question first, for example “Which ML libraries do you use?”</p>';
      input.focus();
      return;
    }
    const res = search(ensure(), query);
    render(res);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ask(input.value);
  });
  chips?.addEventListener('click', (e) => {
    const b = e.target.closest('.qchip');
    if (!b) return;
    input.value = b.textContent.trim();
    ask(input.value);
  });
  input.addEventListener('focus', ensure, { once: true });

  // the first time the terminal comes into view, it answers one question by itself
  let touched = false;
  input.addEventListener('input', () => { touched = true; }, { once: true });
  chips?.addEventListener('click', () => { touched = true; }, { once: true });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (touched) return;
      const demo = chips?.querySelector('.qchip')?.textContent.trim() || 'What LLM work have you done?';
      if (reduce) { input.value = demo; ask(demo); return; }
      let i = 0;
      const t = setInterval(() => {
        if (touched) { clearInterval(t); return; }
        input.value = demo.slice(0, ++i);
        if (i >= demo.length) { clearInterval(t); setTimeout(() => { if (!touched) ask(demo); }, 280); }
      }, 34);
    }, { threshold: 0.55 });
    io.observe(root);
  }

  return { ask: (q) => { input.value = q; ask(q); }, focus: () => input.focus({ preventScroll: true }) };
}
