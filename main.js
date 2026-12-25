/* Ringlet landing. Content works without this file's animations; motion lives in the last block. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const icon = n => `<svg aria-hidden="true"><use href="#${n}"/></svg>`;
const setIcon = (el, n) => el.querySelector('use').setAttribute('href', '#' + n);
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const calm = matchMedia('(prefers-reduced-motion:reduce)'), wide = matchMedia('(min-width:992px)');
const motion = () => !calm.matches && window.gsap;

/* Mobile menu */
const burger = $('.burger'), menu = $('#menu');
const setMenu = on => { burger.setAttribute('aria-expanded', on); menu.classList.toggle('open', on); };
burger.onclick = () => setMenu(burger.getAttribute('aria-expanded') !== 'true');
menu.addEventListener('click', e => e.target.closest('a') && setMenu(false));
document.addEventListener('click', e => !e.target.closest('.nav') && setMenu(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });

/* Lost income estimate */
const PLANS = [['Solo', 100, 29], ['Team', 400, 79], ['Office', 1200, 190]], DAYS = 22;
const calc = () => {
  const [a, b, c] = ['#c1', '#c2', '#c3'].map(s => +$(s).value), calls = a * DAYS, plan = PLANS.find(p => p[1] >= calls);
  $$('.calc input').forEach(i => i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%'));
  $('#o1').textContent = a; $('#o2').textContent = money(b); $('#o3').textContent = c + '%';
  $('#c2').setAttribute('aria-valuetext', money(b)); $('#c3').setAttribute('aria-valuetext', c + ' percent');
  $$('#ticks svg').forEach((s, i) => s.classList.toggle('on', i < a));
  $('#sum').textContent = money(calls * b * c / 100);
  $('#vs').innerHTML = `Ringlet ${plan[0]} covers these ${calls} calls for <b>$${plan[2]}</b>.`;
  $('#how-calc').textContent = `${a} call${a > 1 ? 's' : ''} × ${DAYS} working days × ${c}% × ${money(b)}. A rough estimate from your own numbers, not a promise.`;
};
$('.calc').addEventListener('input', calc); $('.calc').onsubmit = e => e.preventDefault(); calc();

/* Voice demo: one player per business, transcript and wave follow the recording */
const pans = $$('.pan');
const players = pans.map(p => {
  const key = p.dataset.k, dur = CALLS[key].dur, pp = $('.pp', p), seek = $('.wf input', p), tm = $('.tm', p), bad = $('.bad', p), lines = $$('.tr li', p), name = $('.opn', p).textContent.trim().toLowerCase();
  let audio, raf, last = -1;
  const paint = t => {
    seek.value = t; $('.wf', p).style.setProperty('--p', t / dur * 100 + '%'); seek.setAttribute('aria-valuetext', `${clock(t)} of ${clock(dur)}`);
    tm.textContent = clock(t || dur);
    const now = lines.findLastIndex(l => t >= +l.firstChild.dataset.t - .05);
    if (now !== last) { last = now; lines.forEach((l, i) => { l.classList.toggle('said', i <= now); l.classList.toggle('now', i === now); }); }
  };
  const label = (i, t) => { setIcon(pp, i); pp.setAttribute('aria-label', `${t} the ${name} call`); };
  const loop = () => { paint(audio.currentTime); raf = requestAnimationFrame(loop); };
  const get = () => {
    if (audio) return audio;
    audio = new Audio(`audio/${key}.mp3`); audio.preload = 'auto';
    audio.onplaying = () => { pp.classList.remove('load'); label('pause', 'Pause'); cancelAnimationFrame(raf); loop(); };
    audio.onpause = () => { cancelAnimationFrame(raf); if (!audio.ended) label('play', 'Play'); };
    audio.onended = () => { cancelAnimationFrame(raf); paint(dur); p.classList.remove('live'); label('again', 'Replay'); };
    audio.onerror = () => { pp.classList.remove('load'); p.classList.remove('live'); label('play', 'Play'); bad.hidden = false; audio = null; };
    return audio;
  };
  const play = t => {
    players.forEach(o => o !== me && o.stop()); hello.pause(); bad.hidden = true; const a = get();
    if (t != null) a.currentTime = t; else if (a.ended) a.currentTime = 0;
    p.classList.add('live'); pp.classList.add('load'); setIcon(pp, 'again'); if (a.readyState > 2) pp.classList.remove('load');
    a.play().catch(e => { if (e.name !== 'AbortError') { pp.classList.remove('load'); label('play', 'Play'); p.classList.remove('live'); if (e.name !== 'NotAllowedError') bad.hidden = false; } });
  };
  const me = { p, play, stop() { if (audio) { audio.pause(); audio.currentTime = 0; } p.classList.remove('live'); paint(0); label('play', 'Play'); }, pause() { audio && audio.pause(); } };
  pp.onclick = () => audio && !audio.paused ? audio.pause() : play();
  seek.oninput = () => { const t = +seek.value; get().currentTime = t; paint(t); p.classList.add('live'); };
  lines.forEach(l => l.firstChild.onclick = () => play(+l.firstChild.dataset.t));
  $('button', bad).onclick = () => play(0);
  return me;
});
const openPan = (i, andPlay) => {
  if (pans[i].classList.contains('on')) return;
  const was = pans.map(p => wide.matches ? p.offsetWidth : p.offsetHeight);
  players.forEach(o => o.stop());
  pans.forEach((p, j) => { p.classList.toggle('on', i === j); $('.opn', p).setAttribute('aria-expanded', i === j); });
  if (motion()) {
    const k = wide.matches ? 'width' : 'height';
    pans.forEach((p, j) => gsap.from(p, { [k]: was[j], duration: .6, ease: 'power3.inOut', clearProps: k, onComplete: j === i ? () => ScrollTrigger.refresh() : null }));
    gsap.from($$('.cl,.ply,.tr li,.ok', pans[i]), { opacity: 0, y: 14, duration: .35, delay: .3, stagger: .04, clearProps: 'all' });
  }
  $('.pp', pans[i]).focus({ preventScroll: true });
  if (andPlay) players[i].play();
};
pans.forEach((p, i) => $('.opn', p).onclick = () => openPan(i, true));

/* Who takes the call: one big switch. Click, drag or use arrow keys; two kinds of calls stay with you. */
const RING = 'Your phone rings.', CALLS_IN = [
  { n: 'Moving a visit', q: 'Can I move Friday’s visit?', side: 'r', r: ['Moved to Monday, 2:00\u00a0pm.', 'You both get the new time by text.'], y: [RING, 'You find the new time yourself.'] },
  { n: 'Asking the price', q: 'How much is a boiler service?', side: 'r', r: ['“It’s $80 a visit.”', 'Straight from your price list.'], y: [RING, 'You quote every price yourself.'] },
  { n: 'Spam', q: 'Want more clicks for your site?', side: 'r', r: ['“No, thank you. Goodbye.”', 'You never hear about it.'], y: [RING, 'You hear every sales pitch.'] },
  { n: 'A complaint', q: 'The tap is leaking again.', side: 'y', r: ['Message taken.', 'You get it by text and call back.'], y: [RING, 'Ringlet says sorry and puts the caller through.'] },
  { n: 'Asking for you', q: 'Can I talk to the owner?', side: 'y', lock: 'Callers who ask for a person always reach you.', y: [RING, 'No questions asked.'] },
  { n: 'An emergency', q: 'There’s smoke from my boiler!', side: 'y', lock: 'Emergencies always come to you.', y: [RING, 'The caller is told to get out and call emergency services first.'] }];
const sw = $('.sw'), knob = $('.knob'), track = $('.track'), picks = $('.picks'); let call = CALLS_IN[0], drag = null, dragged = false;
picks.insertAdjacentHTML('beforeend', CALLS_IN.map((c, i) => `<button type="button" data-i="${i}">${c.n}</button>`).join(''));
const route = note => {
  const s = call.side, o = call[s]; sw.dataset.side = s; knob.classList.toggle('lock', !!call.lock); setIcon(knob, call.lock ? 'lock' : 'swap');
  $('.q', knob).textContent = `“${call.q}”`; knob.setAttribute('aria-checked', s === 'r'); knob.setAttribute('aria-label', `“${call.q}” Ringlet takes this call`); knob.setAttribute('aria-disabled', !!call.lock);
  $('.o1').textContent = note || o[0]; $('.o2').textContent = note ? '' : o[1];
  $$('button', picks).forEach((b, i) => b.setAttribute('aria-pressed', CALLS_IN[i] === call));
  if (motion()) gsap.fromTo('.out p', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .35, stagger: .06, delay: .15, overwrite: true, clearProps: 'all' });
};
const nudge = () => { if (motion()) { const k = wide.matches ? 'x' : 'y'; gsap.fromTo(knob, { [k]: 0 }, { keyframes: { [k]: [0, -36, 6, 0] }, duration: .45, clearProps: 'transform' }); } };
const send = s => { if (call.lock) { if (s === 'r') { route(call.lock); nudge(); } return; } if (s !== call.side) { call.side = s; route(); } };
const flip = () => send(call.side === 'r' ? 'y' : 'r');
picks.onclick = e => { const b = e.target.closest('button'); if (b) { showing = false; call = CALLS_IN[b.dataset.i]; route(); } };
track.onclick = () => { if (dragged) { dragged = false; return; } showing = false; flip(); };
knob.onkeydown = e => { const s = { ArrowLeft: 'r', ArrowUp: 'r', ArrowRight: 'y', ArrowDown: 'y' }[e.key]; if (s) { e.preventDefault(); showing = false; send(s); } };
knob.onpointerdown = e => { if (e.button) return; dragged = false; const w = wide.matches; drag = { w, at: w ? e.clientX : e.clientY, from: w ? knob.offsetLeft : knob.offsetTop, max: w ? track.clientWidth - knob.offsetWidth : track.clientHeight - knob.offsetHeight }; knob.setPointerCapture(e.pointerId); showing = false; };
knob.onpointermove = e => { if (!drag) return; const d = (drag.w ? e.clientX : e.clientY) - drag.at; if (!dragged && Math.abs(d) < 6) return; dragged = true; knob.classList.add('drag'); drag.now = Math.max(0, Math.min(drag.max, drag.from + (call.lock ? d * .18 : d))); knob.style[drag.w ? 'left' : 'top'] = drag.now + 'px'; };
const drop = e => { if (!drag) return; const d = drag; drag = null; knob.classList.remove('drag'); knob.style.left = knob.style.top = ''; if (e.type === 'pointerup' && dragged) call.lock ? d.now < d.from - 4 && route(call.lock) : send(d.now > d.max / 2 ? 'y' : 'r'); };
knob.onpointerup = knob.onpointercancel = drop;
let showing = true; route();
// Shown once: a routine call goes left, a complaint goes right
const intro = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; intro.disconnect(); if (motion()) setTimeout(() => { if (showing) { call = CALLS_IN[3]; route(); } }, 1700); }, { threshold: .7 }); intro.observe(sw);

/* FAQ */
const qs = $$('.qs .q'), bill = $('.more');
const setQ = (q, on) => { const b = $('button', q), a = $('.a', q); b.setAttribute('aria-expanded', on); if (on) a.hidden = false; if (motion()) gsap.to(a, { height: on ? 'auto' : 0, duration: .32, ease: 'power2.out', overwrite: true, onComplete: () => { a.hidden = !on; ScrollTrigger.refresh(); } }); else { a.style.height = ''; a.hidden = !on; } };
[...qs, bill].forEach((q, i) => { if (i) { $('.a', q).hidden = true; $('.a', q).style.height = 0; } $('button', q).onclick = () => { const on = $('button', q).getAttribute('aria-expanded') !== 'true'; if (on && q !== bill) qs.forEach(o => o !== q && setQ(o, false)); if (on && !motion()) $('.a', q).style.height = ''; setQ(q, on); }; });

/* Trial popup. Native dialog: focus stays inside, Escape closes, focus returns. */
const pop = $('#pop'), frm = $('.frm'), sub = $('.frm [type=submit]'), fm = $('.fm'), yes = $('.yes'); let opener, wait;
const fail = (id, t) => { $('#' + id).setAttribute('aria-invalid', !!t); $('#e-' + id).textContent = t || ''; return !t; };
const checks = { biz: v => v.trim() ? '' : 'Add the name callers should hear.', tel: v => !v.trim() ? 'Add the number your customers call.' : v.replace(/\D/g, '').length < 7 ? 'This number looks too short.' : '' };
const check = id => fail(id, checks[id]($('#' + id).value));
const reset = () => { clearTimeout(wait); frm.reset(); ['biz', 'tel'].forEach(i => { fail(i); $('#' + i).removeAttribute('aria-invalid'); }); fm.hidden = false; yes.hidden = true; sub.disabled = false; sub.textContent = 'Start 14 days free'; $('#pop-note').textContent = 'Demo form: nothing you type leaves this page.'; };
function openPop(plan) { opener = document.activeElement; reset(); if (plan) $(`[name=plan][value="${plan}"]`).checked = true; players.forEach(p => p.pause()); hello.pause(); pop.showModal(); $('#biz').focus(); if (motion()) { gsap.fromTo(pop, { y: 50, opacity: 0, scale: .97 }, { y: 0, opacity: 1, scale: 1, duration: .4, ease: 'back.out(1.4)', clearProps: 'all' }); } }
$$('[data-trial]').forEach(b => b.onclick = () => openPop(b.dataset.trial)); $('.cls').onclick = $('[data-close]').onclick = () => pop.close();
pop.onclick = e => { if (e.target === pop) { const r = pop.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) pop.close(); } };
pop.onclose = () => { reset(); opener && opener.focus({ preventScroll: true }); };
['biz', 'tel'].forEach(i => { $('#' + i).onblur = e => e.target.value && check(i); $('#' + i).oninput = e => e.target.getAttribute('aria-invalid') === 'true' && check(i); });
frm.onsubmit = e => {
  e.preventDefault(); const bad = ['biz', 'tel'].filter(i => !check(i)); if (bad.length) return $('#' + bad[0]).focus();
  if (!navigator.onLine) { $('#pop-note').textContent = "You're offline. Reconnect and try again."; sub.textContent = 'Try again'; return; }
  sub.disabled = true; sub.textContent = 'Checking…';
  wait = setTimeout(() => { const p = PLANS[{ 1: 0, 3: 1, 5: 2 }[frm.elements.plan.value]]; fm.hidden = true; yes.hidden = false; $('#yes-t').textContent = `Ringlet is a demo product, so no account was created and nothing was sent. You filled in: ${$('#biz').value.trim()}, plan ${p[0]}, $${p[2]} a month after 14 free days.`; yes.focus(); }, 700);
};

/* Finale: Answer plays a real greeting, Later shows what a missed call looks like */
const ph = $('.js-ph'), hello = new Audio(), no = $('#ph-no'), ok = $('#ph-yes'); hello.preload = 'none'; hello.src = 'audio/hello.mp3';
const cap = $('#ph-cap'), stat = $('#ph-st'); let ringer = () => {};
const face = (s, t, c, a, b) => { ph.dataset.s = s; stat.textContent = t; cap.textContent = c; no.hidden = !a; ok.hidden = !b; if (a) { $('span', no).textContent = a; setIcon(no, 'x'); } if (b) $('span', ok).textContent = b; };
const over = () => face('end', 'Call ended', 'That was Ringlet. Your callers would hear your greeting.', '', 'Call again');
ok.onclick = () => { players.forEach(p => p.stop()); face('in', '0:00', '', 'End call', ''); no.focus({ preventScroll: true }); hello.currentTime = 0; hello.play().catch(() => face('err', "The recording didn't load", 'Check your connection and try again.', '', 'Try again')); };
no.onclick = () => { if (ph.dataset.s === 'in') { hello.pause(); over(); } else face('miss', 'Missed call', 'No voicemail. This is what a lost customer looks like.', '', 'Call back'); ok.focus({ preventScroll: true }); };
hello.ontimeupdate = () => { if (ph.dataset.s !== 'in') return; stat.setAttribute('aria-live', 'off'); stat.textContent = clock(hello.currentTime); const c = HELLO.cues.findLast(c => hello.currentTime >= c[0] - .1); if (c && cap.textContent !== c[2]) cap.textContent = c[2]; };
hello.onended = over; hello.onpause = () => { if (ph.dataset.s === 'in' && !hello.ended) over(); };

/* Motion. matchMedia rebuilds everything when the window crosses 992px, so no reload. */
if (!window.gsap) document.documentElement.classList.add('no-m');
else {
  gsap.registerPlugin(ScrollTrigger); const mm = gsap.matchMedia(), root = document.documentElement;
  const shake = (el, a = 2.6, n = 9, base = 0) => { const t = gsap.timeline(); for (let i = 0; i < n; i++) t.to(el, { rotation: base + (i % 2 ? 1 : -1) * a * (1 - i / n), duration: .055, ease: 'sine.inOut' }); return t.to(el, { rotation: base, duration: .06 }); };
  mm.add({ desk: '(min-width:992px) and (prefers-reduced-motion:no-preference)', small: '(max-width:991px) and (prefers-reduced-motion:no-preference)', off: '(prefers-reduced-motion:reduce)' }, ctx => {
    const { desk, off } = ctx.conditions; root.classList.toggle('no-m', off); if (off) return;
    const undo = [], on = (el, ev, f) => { el.addEventListener(ev, f); undo.push(() => el.removeEventListener(ev, f)); };
    const follow = (sec, el, k) => { const q = Object.keys(k).map(n => [k[n], gsap.quickTo(el, n, { duration: .9, ease: 'power3.out' })]); on(sec, 'pointermove', e => { if (e.pointerType !== 'mouse') return; const r = sec.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; q.forEach(([f, to]) => to(f(x, y))); }); on(sec, 'pointerleave', () => q.forEach(([, to]) => to(0))); };
    // Hero: the phone rings, Ringlet picks up, the conversation runs once
    const wave = (el, r) => gsap.fromTo($$('i', el), { scaleY: 1 }, { scaleY: i => .35 + .5 * Math.abs(Math.sin(i * 1.9)), duration: .4, repeat: r, yoyo: true, ease: 'sine.inOut', stagger: { each: .02, from: 'random' }, clearProps: 'transform' });
    const hero = gsap.timeline({ delay: .15 });
    if (desk) { gsap.set('.js-hand', { transformOrigin: '89.6% 71.2%' }); hero.add(shake('.js-hand')).add(shake('.js-hand'), '+=.2'); follow($('.hero'), '.js-hand', { rotation: (x, y) => (x < 0 ? x : x * 4) + y }); }
    hero.from('.js-call', { y: 36, opacity: 0, scale: .95, duration: .5, ease: 'back.out(1.5)', clearProps: 'all' }, desk ? '-=.1' : 0).add(wave($('.js-call .wv'), 5), '<.2').from('.js-call .b,.js-call .done', { opacity: 0, y: 14, scale: .94, duration: .4, ease: 'back.out(1.7)', stagger: .42, clearProps: 'all' }, '<');
    // Problem: the handset swings out and comes to rest
    gsap.set('.js-swing', { transformOrigin: '76% 0' });
    gsap.fromTo('.js-swing', { rotation: 7 }, { rotation: 0, duration: 4.5, ease: 'elastic.out(1.1,.22)', scrollTrigger: { trigger: '.miss', start: 'top 60%' } });
    // One call: about one screen of scroll
    if (desk) {
      const t = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.how', start: 'top top', end: () => '+=' + innerHeight * 1.05, pin: true, scrub: .4, invalidateOnRefresh: true } });
      const n = PATH.length, x0 = PATH[0][0], xn = PATH[n - 1][0], at = x => (x - x0) / (xn - x0) * 10, cw = x => (x / 100 * 1440 + 300) / 20.4 + '%';
      gsap.set('.js-mv', { xPercent: x0, yPercent: PATH[0][1] }); gsap.set('.i2', { scale: 0 });
      for (let i = 1; i < n; i++) t.to('.js-mv', { xPercent: PATH[i][0], yPercent: PATH[i][1], duration: 10 / (n - 1) }, at(PATH[i - 1][0]));
      t.fromTo('.js-cord', { width: cw(x0) }, { width: cw(xn), duration: 10 }, 0).to('.js-cord', { width: '100%', duration: .8 }, 10);
      [10.417, 39.583, 68.75].forEach((x, i) => { t.from($$('.stop')[i], { scale: 0, duration: .4, ease: 'back.out(2)' }, at(x) + .15); i && t.from($$('.step')[i], { y: 70, opacity: 0, duration: 1.2, ease: 'power2.out' }, at(x) - 1.3); });
      t.fromTo('.js-ring', { scale: 1, opacity: 1 }, { scale: 1.6, opacity: 0, duration: 1.2 }, at(10.417)).from('.js-slot', { scale: 0, duration: .6, ease: 'back.out(2)' }, at(39.583) + .5).from('.js-sms', { scale: .7, opacity: 0, transformOrigin: '0 100%', duration: .7, ease: 'back.out(1.8)' }, at(68.75) + .1).to('.i1', { scale: 0, duration: .25 }, 9.4).to('.i2', { scale: 1, duration: .3 }, 9.6).to('.ball', { backgroundColor: '#d6122c', duration: .3 }, 9.4).to({}, { duration: .6 });
      t.progress(1).progress(0);
    } else {
      gsap.fromTo('.js-vcord', { height: '4%' }, { height: '100%', ease: 'none', scrollTrigger: { trigger: '.how', start: 'top 55%', end: 'bottom 75%', scrub: .4 } });
      gsap.from('.js-slot', { scale: 0, duration: .45, ease: 'back.out(2)', scrollTrigger: { trigger: '.slots', start: 'top 70%' } }); gsap.from('.js-sms', { scale: .7, opacity: 0, transformOrigin: '0 100%', duration: .5, ease: 'back.out(1.8)', scrollTrigger: { trigger: '.sms', start: 'top 75%' } });
    }
    if (desk) pans.forEach(p => { gsap.set($('.prop img', p), { transformOrigin: '50% 90%' }); follow(p, $('.prop img', p), { rotation: x => x * 6 }); });
    // Setup: the line is drawn while the section scrolls in, each stop appears when the line reaches it
    const way = $$('.js-way')[desk ? 0 : 1], len = way.getTotalLength(), stops = $$('.js-stop');
    const st = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.route', start: 'top 78%', end: desk ? 'bottom 96%' : 'bottom 88%', scrub: .5 } });
    st.fromTo(way, { strokeDasharray: len, strokeDashoffset: len * .82 }, { strokeDashoffset: 0, duration: 1 });
    [.12, .5, .92, .98].forEach((t, i) => st.from(stops[i], { scale: 0, duration: .14, ease: 'back.out(1.8)' }, t));
    st.progress(1).progress(0); // puts every stop in its hidden start state before the first scroll
    // Pricing: lines draw once
    gsap.from('.lines .wv', { scaleX: 0, transformOrigin: '0 50%', duration: .6, stagger: .06, ease: 'power3.out', scrollTrigger: { trigger: '.plans', start: 'top 75%' } });
    // Finale: rings three times each time it comes into view, then waits
    const r0 = desk ? 7 : 0; gsap.set(ph, { rotation: r0 }); let rt;
    const ring = () => { rt && rt.kill(); rt = gsap.timeline({ repeat: 2, repeatDelay: .9, onUpdate() { if (ph.dataset.s !== 'ring') { this.kill(); gsap.set(ph, { rotation: r0 }); gsap.set('.rings i', { scale: 1 }); } } }).add(shake(ph, 2.4, 12, r0)).fromTo('.rings i', { scale: .8 }, { scale: 1, duration: .8, stagger: .12, ease: 'power2.out' }, 0); };
    ScrollTrigger.create({ trigger: '.phw', start: 'top 70%', end: 'bottom top', onEnter: ring, onEnterBack: ring, onLeave: () => rt && rt.kill(), onLeaveBack: () => rt && rt.kill() });
    if (desk) { gsap.set('.js-tilt', { transformPerspective: 1100 }); follow($('.fin'), '.js-tilt', { rotationY: x => x * 10, rotationX: (x, y) => y * -6 }); }
    return () => { undo.forEach(f => f()); rt && rt.kill(); };
  });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
// Sound stops when its section leaves the screen
const away = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) e.target.id === 'demo' ? players.forEach(p => p.pause()) : ph.dataset.s === 'in' && hello.pause(); }));
away.observe($('#demo')); away.observe($('#call'));
}
