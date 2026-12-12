// The site's agent, opened from the mark. The page dims, the mark moves to the top of a simple conversation, and each
// answer ends with buttons that lead to the part of the site it was about. Answers stream from a small server that
// runs a Claude tool loop over the site's own data; a handful of opening questions are answered ahead of time, so they
// work at once and still work when the server cannot be reached.
import * as E from './engine.js';

const $ = (q, el = document) => el.querySelector(q);
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
// PROD_API is the address of the deployed server (agent/DEPLOY.md). Empty means no server: only the prepared answers are offered.
const PROD_API = '';
const API = window.__agentApi !== undefined ? window.__agentApi : /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : PROD_API;
const MAX_TURNS = 12;
const EMAIL = { id: 'link:email', label: 'Email Dylan', url: 'mailto:dylancc5@berkeley.edu' };
const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function initAgent({ behind, goTo }) {
  const root = document.documentElement, btn = $('.markbtn'), dlg = $('.agent'), log = $('.alog'), chips = $('.achips'), form = $('.aform'), box = $('textarea', form), send = $('button', form), back = $('.aback'), status = $('.asay'), limit = $('.alimit');
  let history = [], busy = false, starters = [], warmed = false, opener = null, ctl = null, closing = 0;
  const fine = matchMedia('(hover: hover) and (pointer: fine)'), vv = window.visualViewport;

  fetch('data/agent-starters.json').then(r => (r.ok ? r.json() : [])).then(list => {
    starters = list;
    list.forEach((s, i) => { const b = h('button', '', s.q); b.type = 'button'; b.style.setProperty('--i', i); b.addEventListener('click', () => ask(s.q)); chips.appendChild(b); });
    fit();
  }).catch(() => {});

  btn.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { E.setCharge(true); warm(); } });
  btn.addEventListener('pointerleave', () => E.setCharge(false));
  btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) E.setCharge(true); });
  btn.addEventListener('blur', () => E.setCharge(false));
  btn.addEventListener('click', () => open(btn));
  back.addEventListener('click', () => open(back));
  $('.aclose', dlg).addEventListener('click', () => close());
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden && !e.isComposing) { e.stopPropagation(); close(); } }, true);

  // a touch screen has no hover to discover the mark with: it pulses once, after the first page is built
  if (!fine.matches && !E.st.lite) {
    let tries = 0;
    const pulse = () => {
      if (E.busy() && tries++ < 40) return setTimeout(pulse, 300);
      try { if (sessionStorage.getItem('markPulse')) return; sessionStorage.setItem('markPulse', '1'); } catch (_) { return; }
      if (!dlg.hidden) return;
      E.setCharge(true); setTimeout(() => E.setCharge(false), 700);
    };
    setTimeout(pulse, 600);
  }

  function warm() { if (warmed || !API) return; warmed = true; fetch(API + '/api/warm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => {}); }

  const atEnd = () => log.scrollHeight - log.scrollTop - log.clientHeight < 48;
  const toEnd = () => { log.scrollTop = log.scrollHeight; };
  const grow = () => { box.style.height = ''; box.style.height = Math.min(box.scrollHeight, 144) + 'px'; };
  const sync = () => { send.disabled = !busy && !box.value.trim(); send.setAttribute('aria-label', busy ? 'Stop' : 'Send'); };

  // The mark takes less room once there is a conversation or the window is short. A phone's keyboard covers the bottom
  // of the page without resizing it, so the dialog is kept to what is still visible.
  function fit() {
    if (dlg.hidden) return;
    const full = window.innerHeight, seen = vv ? vv.height : full, kb = full - seen > 120;
    dlg.style.height = kb ? seen + 'px' : ''; dlg.style.top = kb ? vv.offsetTop + 'px' : '';
    dlg.classList.toggle('kb', kb);
    const talk = dlg.classList.contains('talk'), tight = talk || seen < 700;
    dlg.classList.toggle('tight', tight); E.setCompact(tight);
    const c0 = chips.firstElementChild, c1 = chips.lastElementChild;
    chips.classList.toggle('more', !talk && !kb && !!c0 && c1.offsetTop + c1.offsetHeight - c0.offsetTop > chips.clientHeight + 1);
  }
  if (vv) { vv.addEventListener('resize', () => { const stick = atEnd(); fit(); if (stick) toEnd(); }); vv.addEventListener('scroll', fit); }
  window.addEventListener('resize', fit);

  function open(from) {
    if (!dlg.hidden && !closing) return;
    clearTimeout(closing); closing = 0; dlg.classList.remove('closing');
    opener = from; back.hidden = true;
    dlg.hidden = false; root.classList.add('locked');
    behind.forEach(el => { el.inert = true; });
    E.setCharge(false); E.setAsking(true); fit(); warm();
    (fine.matches && !form.hidden ? box : $('.aclose', dlg)).focus({ preventScroll: true });
    toEnd();
  }
  function close(toBack) {
    if (dlg.hidden || closing) return;
    if (ctl) ctl.abort();
    dlg.classList.add('closing'); root.classList.remove('locked');
    behind.forEach(el => { el.inert = false; });
    E.setAsking(false);
    back.hidden = !(toBack && $('.amsg', log));
    if (!toBack) (opener && !opener.hidden ? opener : btn).focus({ preventScroll: true });
    closing = setTimeout(() => { closing = 0; dlg.hidden = true; dlg.classList.remove('closing'); dlg.style.height = dlg.style.top = ''; }, 150);
  }

  function bubble(cls, text) { const m = h('div', 'amsg ' + cls), p = h('p', '', text); m.appendChild(p); log.appendChild(m); return m; }
  function showSources(m, targets) {
    if (!targets || !targets.length) return;
    const stick = atEnd();
    let row = $('.asrcs', m); if (!row) { row = h('div', 'asrcs'); m.appendChild(row); }
    for (const t of targets) {
      const a = h('a', '', t.label); a.href = t.hash || t.url; a.style.setProperty('--i', row.children.length);
      if (t.hash) a.addEventListener('click', e => { e.preventDefault(); close(true); goTo(t); });
      else if (!/^mailto:/.test(t.url)) { a.target = '_blank'; a.rel = 'noopener'; a.appendChild(h('span', 'vh', ' (opens in a new tab)')); }
      row.appendChild(a);
    }
    if (stick) toEnd();
  }

  async function ask(q) {
    q = q.trim(); if (!q || busy || history.length >= MAX_TURNS * 2) return;
    const my = ctl = new AbortController(), typed = document.activeElement === box;
    busy = true; dlg.classList.add('busy', 'talk'); chips.hidden = true; box.value = ''; grow(); sync();
    const you = bubble('you', q), m = bubble('ai wait', ''), p = m.firstChild;
    p.setAttribute('aria-hidden', 'true');
    fit(); toEnd(); E.setDoing(1);
    let answer = '', down = false;
    const say = t => { if (!answer) E.setDoing(3); const stick = atEnd(); answer += t; p.textContent = answer; if (stick) toEnd(); };
    const ready = starters.find(s => norm(s.q) === norm(q));
    try {
      if (ready) {
        // a prepared answer, let out at reading speed so it arrives the way a live one does
        for (const piece of ready.a.match(/\S+\s*/g) || []) { if (my.signal.aborted) break; say(piece); await sleep(22); }
        if (!my.signal.aborted) showSources(m, ready.targets);
      } else if (API) {
        const res = await fetch(API + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: [...history, { role: 'user', content: q }] }), signal: my.signal });
        if (!res.ok || !res.body) throw new Error('status ' + res.status);
        const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '';
        for (;;) {
          const { value, done } = await reader.read(); if (done) break;
          buf += dec.decode(value, { stream: true });
          let cut; while ((cut = buf.indexOf('\n\n')) >= 0) {
            const line = buf.slice(0, cut); buf = buf.slice(cut + 2);
            if (!line.startsWith('data: ')) continue;
            const e = JSON.parse(line.slice(6));
            if (e.type === 'text') say(e.delta); else if (e.type === 'tool') { if (!answer) E.setDoing(2); E.dart(); } else if (e.type === 'sources') showSources(m, e.targets); else if (e.type === 'error') throw new Error('agent error');
          }
        }
        if (!answer) throw new Error('empty answer');
      } else throw new Error('no server');
    } catch (_) { down = !my.signal.aborted; }

    const stopped = my.signal.aborted, stick = atEnd();
    m.classList.remove('wait'); p.removeAttribute('aria-hidden'); E.setDoing(0);
    busy = false; ctl = null; dlg.classList.remove('busy');
    if (stopped && !answer) {
      you.remove(); m.remove();
      if (!box.value) { box.value = q; grow(); }
      if (!$('.amsg', log)) { dlg.classList.remove('talk'); chips.hidden = false; fit(); }
    } else if (down && !answer) {
      p.textContent = 'I can’t reach the server right now. The suggested questions still work, or you can write to Dylan directly.';
      showSources(m, [EMAIL]); chips.hidden = false; status.textContent = p.textContent;
    } else {
      if (stopped || down) m.appendChild(h('p', 'anote', stopped ? 'Stopped' : 'The connection dropped'));
      history.push({ role: 'user', content: q }, { role: 'assistant', content: answer });
      status.textContent = answer;
    }
    sync(); if (stick) toEnd();
    if (history.length >= MAX_TURNS * 2) { form.hidden = true; chips.hidden = true; limit.hidden = false; if (!dlg.hidden) $('a', limit).focus({ preventScroll: true }); }
    else if (!dlg.hidden && (typed || fine.matches)) box.focus({ preventScroll: true });
  }

  form.addEventListener('submit', e => { e.preventDefault(); if (busy) ctl.abort(); else ask(box.value); });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!busy) ask(box.value); } });
  box.addEventListener('input', () => { grow(); sync(); });
  return { open, close };
}
