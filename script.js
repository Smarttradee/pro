(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => document.querySelectorAll(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.lucide?.createIcons();

  // Navigation
  const menu = $('#menu'), nav = $('#nav');
  const setMenu = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  menu.onclick = () => setMenu(!nav.classList.contains('open'));
  nav.onclick = () => setMenu(false);
  addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));
  addEventListener('scroll', () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#progress').style.transform = `scaleX(${max ? scrollY / max : 0})`;
  }, { passive: true });

  // Reveal and active link
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    const reveal = new IntersectionObserver((list) => list.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('show'); reveal.unobserve(e.target); }
    }), { threshold: .15 });
    $$('.reveal').forEach((el) => reveal.observe(el));
    const spy = new IntersectionObserver((list) => list.forEach((e) => {
      if (e.isIntersecting) $$('nav a').forEach((a) => a.classList.toggle('on', a.hash === '#' + e.target.id));
    }), { rootMargin: '-45% 0px -50%' });
    $$('main section').forEach((s) => spy.observe(s));
  }

  // Decorative sparklines
  $$('.spark').forEach((svg, i) => {
    const pts = Array.from({ length: 13 }, (_, x) => `${x * 10},${30 - x * 1.6 + Math.sin(x * (1.3 + i * .4)) * 7}`);
    svg.innerHTML = `<polyline points="${pts.join(' ')}"/>`;
  });

  // Illustrative candlestick charts
  $$('.chart').forEach((c) => {
    const ctx = c.getContext('2d');
    let visible = true, last = 0;
    const draw = (t) => {
      const w = c.clientWidth, h = c.clientHeight;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      ctx.clearRect(0, 0, w, h);
      const price = (i) => h * .55 + Math.sin(i * .35) * h * .16 + Math.sin(i * .13) * h * .14;
      const shift = t / 900, first = Math.floor(shift), line = [];
      for (let k = 0; k < w / 18 + 2; k++) {
        const i = first + k, x = (i - shift) * 18, o = price(i), n = price(i + 1), up = n < o;
        ctx.strokeStyle = ctx.fillStyle = up ? '#22c55e' : '#ef4444';
        ctx.beginPath(); ctx.moveTo(x, Math.min(o, n) - 12); ctx.lineTo(x, Math.max(o, n) + 12); ctx.stroke();
        ctx.fillRect(x - 4, Math.min(o, n), 8, Math.abs(n - o) + 2);
        line.push([x, price(i - 4) - 30]);
      }
      ctx.strokeStyle = '#999'; ctx.beginPath(); line.forEach((p) => ctx.lineTo(...p)); ctx.stroke();
    };
    const loop = (t) => { if (visible && t - last > 33) { draw(t); last = t; } requestAnimationFrame(loop); };
    if (still) { draw(0); addEventListener('resize', () => draw(0)); return; }
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(c);
    requestAnimationFrame(loop);
  });

  // Lead form
  const form = $('#form'), done = $('#done');
  const check = (el) => {
    const v = el.value.trim(), digits = v.replace(/[\s()-]/g, '');
    let msg = '';
    if (el.required && !v) msg = 'Please complete this field.';
    else if (el.name === 'phone' && !/^([6-9]\d{9}|\+91[6-9]\d{9}|\+(?!91)[1-9]\d{7,14})$/.test(digits))
      msg = 'Enter a 10-digit Indian number, or include + and your country code.';
    el.setAttribute('aria-invalid', !!msg);
    const out = el.parentElement.querySelector('small');
    if (out) out.textContent = msg;
    return !msg;
  };
  form.addEventListener('input', (e) => { done.hidden = true; if (e.target.getAttribute('aria-invalid') === 'true') check(e.target); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = [...form.querySelectorAll('[required]')].filter((el) => !check(el));
    if (bad.length) return bad[0].focus();
    const d = Object.fromEntries(new FormData(form));
    const text = ['New enquiry from Trading Trends', '',
      `Full Name: ${d.name.trim()}`, `WhatsApp Number: ${d.phone.trim()}`,
      `Business Name: ${d.business.trim()}`, `Business Category: ${d.category}`,
      `Looking For: ${d.need}`, `Additional Requirements: ${d.notes.trim() || 'None'}`].join('\n');
    $('#wa').href = `https://wa.me/918719876381?text=${encodeURIComponent(text)}`;
    done.hidden = false;
    done.scrollIntoView({ block: 'nearest' });
  });
})();
