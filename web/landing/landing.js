// Glyphyard landing: scroll scenes. Each scene reads one progress value (0..1) from the scroll
// position and sets transforms from it. Without JS, or with reduced motion, the page is static.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ── Download links: point at the latest release's files when GitHub answers ──
  const pick = { win: /\.exe$/i, 'mac-arm': /Apple-Silicon\.dmg$/i, 'mac-intel': /Intel\.dmg$/i };
  fetch('https://api.github.com/repos/YongkyA23/glyphyard/releases/latest')
    .then((r) => (r.ok ? r.json() : null))
    .then((rel) => {
      if (!rel || !rel.assets) return;
      $$('[data-dl]').forEach((a) => {
        const hit = rel.assets.find((x) => pick[a.dataset.dl].test(x.name));
        if (hit) a.href = hit.browser_download_url;
      });
    })
    .catch(() => {}); // ponytail: the releases page is already the fallback href

  // ── Hero words switch on and off ──
  const words = $$('.word:not(.dim)');
  const count = $('#count');
  const recount = () => { count.textContent = words.filter((w) => !w.classList.contains('off')).length + ' of ' + words.length + ' active'; };
  words.forEach((w) => w.addEventListener('click', () => {
    const off = w.classList.toggle('off');
    w.setAttribute('aria-pressed', String(!off));
    recount();
  }));
  recount();

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('motion');

  // the paragraph that lights up word by word
  const lit = $('#lit');
  lit.innerHTML = lit.textContent.trim().split(' ').map((t) => '<span>' + t + ' </span>').join('');
  const litSpans = $$('span', lit);

  const cl = (v) => Math.max(0, Math.min(1, v));
  const seg = (p, a, b) => cl((p - a) / (b - a));
  const ez = (t) => 1 - Math.pow(1 - t, 3);
  const tf = (el, x, y, s = 1) => { el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)' + (s !== 1 ? ' scale(' + s.toFixed(3) + ')' : ''); };
  const op = (el, o) => { el.style.opacity = o.toFixed(3); };

  const el = {
    hero: $('#hero'), speed: $('#features'), rows: $('#rows'), clean: $('#clean'), adobe: $('#adobe'),
    find: $('#find'), studio: $('#studio'), feed: $('#feed'), box: $('#box'), extras: $('#extras'), cta: $('#download'),
  };
  const heroWords = $$('.word').map((w) => ({ el: w, d: +w.dataset.d, spread: (parseFloat(w.style.left) - 42) / 50 }));
  const heroCopy = $('#hero-copy'), shot = $('#shot');
  const speedH = $('#speed-h');
  const rowEls = $$('.row');
  const ledger = $$('.ledger li'), cleanCount = $('#clean-count');
  const adCard = $('#ad-card'), adDoc = $('#ad-doc'), adFile = $('#ad-file'), adCap = $('#ad-cap'), pills = $$('.adobe .pill');
  const chips = $$('.find .chip'), results = $$('.results span');
  const sdHead = $('#sd-head'), sdShot = $('#sd-shot');
  const feedRows = $$('.events li'), boxRows = $$('.box li'), extraRows = $$('.extras li');
  const ctaWords = $$('.cw'), ctaH = $('#cta-h'), ctaB = $('#cta-b');

  let vh = 900, vw = 1440, stageH = 880, narrow = false;
  const target = { mx: 0, my: 0 }, cur = {};
  let raf = 0;

  // pinned: 0 when the scene reaches the top, 1 when its sticky stage is about to leave
  const pin = (e) => { const r = e.getBoundingClientRect(); const run = r.height - stageH; return run > 0 ? cl(-r.top / run) : 1; };
  // reveal: 0 when the top enters at the bottom, 1 when it is 10% from the top
  const rev = (e) => cl((vh - e.getBoundingClientRect().top) / (vh * 0.9));
  // passage: 0 entering at the bottom, 1 leaving at the top
  const pass = (e) => { const r = e.getBoundingClientRect(); return cl((vh - r.top) / (vh + r.height)); };

  function measure() {
    vh = innerHeight; vw = innerWidth; narrow = vw < 760;
    stageH = $('.stage', el.hero).offsetHeight;
    Object.assign(target, {
      hero: pin(el.hero), speed: pin(el.speed), rows: pass(el.rows),
      clean: narrow ? 1 : pin(el.clean), adobe: narrow ? 0.55 : pin(el.adobe),
      find: rev(el.find), studio: pin(el.studio), feed: rev(el.feed), box: rev(el.box), extras: rev(el.extras), cta: pin(el.cta),
    });
    if (!raf) raf = requestAnimationFrame(step);
  }

  // each value glides toward the scroll position, so wheel steps read as one continuous move
  function step() {
    let moving = false;
    for (const k in target) {
      const v = k in cur ? cur[k] : target[k];
      const n = v + (target[k] - v) * 0.14;
      cur[k] = Math.abs(target[k] - n) < 0.0004 ? target[k] : n;
      if (cur[k] !== target[k]) moving = true;
    }
    render(cur);
    raf = moving ? requestAnimationFrame(step) : 0;
  }

  function render(P) {
    // ── hero: the wall flies apart, the app rises out of it ──
    const hp = P.hero, hz = ez(seg(hp, 0, 0.6)), fade = 1 - seg(hp, 0.12, 0.55);
    heroWords.forEach((w) => {
      tf(w.el, P.mx * w.d * -48 + w.spread * hz * 700 * (0.4 + w.d), P.my * w.d * -28 - hz * 420 * w.d, 1 + hz * w.d * 1.4);
      op(w.el, fade);
    });
    tf(heroCopy, 0, -ez(seg(hp, 0, 0.45)) * 120, 1 - ez(seg(hp, 0, 0.45)) * 0.08);
    op(heroCopy, 1 - seg(hp, 0.15, 0.45)); op(count, 1 - seg(hp, 0.15, 0.45));
    const shotH = Math.min(1100, vw * 0.88) * 0.625 + 36;
    const fit = Math.min(1, (stageH - 72) / shotH), sz = ez(seg(hp, 0.35, 0.95));
    shot.style.transform = 'translate3d(-50%, calc(-50% + ' + ((1 - sz) * 340).toFixed(1) + 'px), 0) scale(' + (fit * (0.5 + 0.5 * sz)).toFixed(3) + ')';
    op(shot, seg(hp, 0.3, 0.5));
    shot.style.pointerEvents = hp > 0.5 ? 'auto' : 'none';

    // ── speed: paragraph lights up word by word ──
    const sp = P.speed;
    op(speedH, 0.25 + 0.75 * ez(seg(sp, 0, 0.12))); tf(speedH, 0, (1 - ez(seg(sp, 0, 0.12))) * 50);
    litSpans.forEach((s, i) => s.classList.toggle('on', sp >= 0.1 + (i / litSpans.length) * 0.75));
    rowEls.forEach((r, i) => tf(r, (P.rows - 0.5) * 900 * (i % 2 ? 1 : -1), 0));

    // ── clean: the startup check runs row by row ──
    const cp = P.clean;
    let checked = 0;
    ledger.forEach((li, i) => {
      const a = ez(seg(cp, i * 0.12, i * 0.12 + 0.1)), done = cp >= i * 0.12 + 0.16;
      if (done) checked++;
      op(li, 0.08 + 0.92 * a); tf(li, (1 - a) * 80, 0);
      li.className = 'anim ' + (done ? li.dataset.kind : '');
      $('.lb', li).textContent = done ? li.dataset.done : 'checking…';
    });
    cleanCount.textContent = checked === ledger.length ? 'Checked 6 of 6. All in order.' : 'Checking ' + checked + ' of ' + ledger.length + '…';

    // ── adobe: the document opens, fonts come on; it closes, they go off ──
    const ap = P.adobe, closed = ap >= 0.8;
    tf(adCard, 0, 0, 0.86 + 0.14 * ez(seg(ap, 0, 0.2)));
    adDoc.style.opacity = closed ? 0.35 : 1;
    adFile.textContent = 'autumn-menu.indd · ' + (closed ? 'closed' : 'open');
    adCap.textContent = ap < 0.2 ? 'Opening autumn-menu.indd…' : closed ? 'Closed. The fonts are off again.' : 'Open in InDesign. 3 fonts switched on.';
    pills.forEach((p, i) => {
      const a = ez(seg(ap, 0.22 + i * 0.12, 0.32 + i * 0.12));
      op(p, a); tf(p, 0, (1 - a) * 30);
      p.classList.toggle('closed', closed);
      $('.ps', p).textContent = closed ? 'turned off' : 'turned on';
    });

    // ── find: the query types itself ──
    chips.forEach((c, i) => { const a = ez(seg(P.find, 0.35 + i * 0.12, 0.45 + i * 0.12)); op(c, a); tf(c, (1 - a) * -16, 0); });
    results.forEach((r, i) => { const a = ez(seg(P.find, 0.7 + i * 0.06, 0.82 + i * 0.06)); op(r, a); tf(r, 0, (1 - a) * 40); });

    // ── studio: the dashboard grows to fill the screen ──
    const tp = P.studio, tz = ez(seg(tp, 0.05, 0.75));
    op(sdHead, 1 - seg(tp, 0.04, 0.22)); tf(sdHead, 0, -seg(tp, 0, 0.3) * 140);
    sdShot.style.transform = 'translate3d(-50%, calc(-50% + ' + ((1 - tz) * 230).toFixed(1) + 'px), 0) scale(' + (0.55 + 0.45 * tz).toFixed(3) + ')';
    sdShot.style.borderRadius = Math.round(36 - 22 * tz) + 'px';
    feedRows.forEach((r, i) => { const a = ez(seg(P.feed, 0.2 + i * 0.09, 0.4 + i * 0.09)); op(r, a); tf(r, 0, (1 - a) * 36); });

    // ── box / extras: staggered slide-ins ──
    boxRows.forEach((r, i) => { const a = ez(seg(P.box, 0.15 + i * 0.07, 0.45 + i * 0.07)); op(r, a); tf(r, (1 - a) * (i % 2 ? 90 : -90), 0); });
    extraRows.forEach((r, i) => { const a = ez(seg(P.extras, 0.2 + i * 0.1, 0.5 + i * 0.1)); op(r, a); tf(r, (1 - a) * 70, 0); });

    // ── download: the words fly back in, the headline grows ──
    const dp = P.cta, cz = 1 - ez(seg(dp, 0, 0.6));
    ctaWords.forEach((w, i) => { op(w, 1 - cz); tf(w, cz * 600 * +w.dataset.from, cz * (i % 2 ? 160 : -160)); });
    op(ctaH, seg(dp, 0.15, 0.5)); tf(ctaH, 0, 0, 0.82 + 0.18 * ez(seg(dp, 0.15, 0.65)));
    op(ctaB, seg(dp, 0.45, 0.75)); tf(ctaB, 0, (1 - ez(seg(dp, 0.45, 0.8))) * 40);
  }

  // the wall leans away from the pointer
  $('#hero-stage').addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const b = e.currentTarget.getBoundingClientRect();
    target.mx = ((e.clientX - b.left) / b.width) * 2 - 1;
    target.my = ((e.clientY - b.top) / b.height) * 2 - 1;
    if (!raf) raf = requestAnimationFrame(step);
  });

  addEventListener('scroll', measure, { passive: true });
  addEventListener('resize', measure);
  measure();
})();
