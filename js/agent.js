// The site's agent, opened from the mark. The page dims, the mark moves to the top of a simple conversation, and each
// answer ends with buttons that lead to the part of the site it was about. Answers stream from a small server that
// runs a Claude tool loop over the site's own data; a handful of opening questions are answered ahead of time, so they
// work at once and still work when the server cannot be reached.
import * as E from './engine.js';

const $ = (q, el = document) => el.querySelector(q);
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
// Where the agent lives. Empty means no server: only the prepared answers are offered.
const API = window.__agentApi !== undefined ? window.__agentApi : /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : '';
const MAX_TURNS = 12;
const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function initAgent({ behind, goTo }) {
  const root = document.documentElement, btn = $('.markbtn'), dlg = $('.agent'), log = $('.alog'), chips = $('.achips'), form = $('.aform'), box = $('textarea', form), send = $('button', form), back = $('.aback');
  let history = [], busy = false, starters = [], warmed = false, opener = null;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');

  fetch('data/agent-starters.json').then(r => (r.ok ? r.json() : [])).then(list => {
    starters = list;
    list.forEach(s => { const b = h('button', '', s.q); b.type = 'button'; b.addEventListener('click', () => ask(s.q)); chips.appendChild(b); });
  }).catch(() => {});

  // the mark answers the pointer: it charges while hovered or focused
  btn.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { E.setCharge(true); warm(); } });
  btn.addEventListener('pointerleave', () => E.setCharge(false));
  btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) E.setCharge(true); });
  btn.addEventListener('blur', () => E.setCharge(false));
  btn.addEventListener('click', () => open(btn));
  back.addEventListener('click', () => open(back));
  $('.aclose', dlg).addEventListener('click', () => close());
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden) { e.stopPropagation(); close(); } }, true);

  function warm() { if (warmed || !API) return; warmed = true; fetch(API + '/api/warm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => {}); }

  function open(from) {
    if (!dlg.hidden) return;
    opener = from; back.hidden = true;
    dlg.hidden = false; root.classList.add('locked');
    behind.forEach(el => { el.inert = true; });
    E.setCharge(false); E.setAsking(true); warm();
    (fine.matches ? box : $('.aclose', dlg)).focus({ preventScroll: true });   // on a phone, do not raise the keyboard until asked
    log.scrollTop = log.scrollHeight;
  }
  function close(toBack) {
    if (dlg.hidden) return;
    dlg.hidden = true; root.classList.remove('locked');
    behind.forEach(el => { el.inert = false; });
    E.setAsking(false);
    back.hidden = !(toBack && history.length);
    if (!toBack && opener && opener.focus && !opener.hidden) opener.focus({ preventScroll: true });
  }

  function bubble(cls, text) { const m = h('div', 'amsg ' + cls), p = h('p', '', text); m.appendChild(p); log.appendChild(m); log.scrollTop = log.scrollHeight; return m; }
  function showSources(m, targets) {
    if (!targets || !targets.length) return;
    let row = $('.asrcs', m); if (!row) { row = h('div', 'asrcs'); m.appendChild(row); }
    for (const t of targets) {
      const a = h('a', '', t.label); a.href = t.hash || t.url;
      if (t.hash) a.addEventListener('click', e => { e.preventDefault(); close(true); goTo(t); });
      else if (!/^mailto:/.test(t.url)) { a.target = '_blank'; a.rel = 'noopener'; }
      row.appendChild(a);
    }
    log.scrollTop = log.scrollHeight;
  }

  async function ask(q) {
    q = q.trim(); if (!q || busy) return;
    busy = true; send.disabled = true; chips.hidden = true; box.value = ''; box.style.height = '';
    bubble('you', q);
    const m = bubble('it wait', ''), p = m.firstChild;
    E.setDoing(1);
    let answer = '';
    const say = t => { if (!answer) E.setDoing(3); answer += t; p.textContent = answer; log.scrollTop = log.scrollHeight; };
    const ready = !history.length && starters.find(s => norm(s.q) === norm(q));
    try {
      if (ready) {
        // a prepared answer, let out at reading speed so it arrives the way a live one does
        for (const piece of ready.a.match(/\S+\s*/g) || []) { say(piece); await new Promise(r => setTimeout(r, 22)); }
        showSources(m, ready.targets);
      } else if (API) {
        const res = await fetch(API + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: [...history, { role: 'user', content: q }] }) });
        if (!res.ok || !res.body) throw new Error('status ' + res.status);
        const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '', failed = false;
        for (;;) {
          const { value, done } = await reader.read(); if (done) break;
          buf += dec.decode(value, { stream: true });
          let cut; while ((cut = buf.indexOf('\n\n')) >= 0) {
            const line = buf.slice(0, cut); buf = buf.slice(cut + 2);
            if (!line.startsWith('data: ')) continue;
            const e = JSON.parse(line.slice(6));
            if (e.type === 'text') say(e.delta); else if (e.type === 'tool') { if (!answer) E.setDoing(2); } else if (e.type === 'sources') showSources(m, e.targets); else if (e.type === 'error') failed = true;
          }
        }
        if (failed && !answer) throw new Error('agent error');
      } else throw new Error('no server');
    } catch (_) {
      if (!answer) { say('I can’t reach the server right now. The suggested questions still work, or you can write to Dylan directly.'); showSources(m, [{ id: 'link:email', label: 'Email Dylan', url: 'mailto:dylancc5@berkeley.edu' }]); chips.hidden = false; }
    }
    m.classList.remove('wait'); E.setDoing(0);
    history.push({ role: 'user', content: q }, { role: 'assistant', content: answer || '(no answer)' });
    busy = false; send.disabled = false;
    if (history.length >= MAX_TURNS * 2) { box.disabled = true; send.disabled = true; box.placeholder = 'That is the limit for one conversation. Email Dylan to keep going.'; }
    else if (fine.matches) box.focus({ preventScroll: true });
  }

  form.addEventListener('submit', e => { e.preventDefault(); ask(box.value); });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(box.value); } });
  box.addEventListener('input', () => { box.style.height = ''; box.style.height = Math.min(box.scrollHeight, 200) + 'px'; });
  // a phone's keyboard covers the bottom of the page: keep the dialog as tall as what is still visible
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!dlg.hidden) { dlg.style.height = visualViewport.height + 'px'; log.scrollTop = log.scrollHeight; } });
  return { open, close };
}
