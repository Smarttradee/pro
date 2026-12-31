  // PASTE your Apps Script Web App URL (ends in /exec) between the quotes
    const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyoSPsWVfIT2IKIwOtwweqEG2wPU_TAqbQq0ZRUjA769OOU5Mvre3vMx4HPwvqpEhvkEA/exec";

    const $ = id => document.getElementById(id);
    const form = $("lead"), button = form.querySelector("button");

    // Mobile: keep digits only. Longer input is left as is, so it fails validation
    // instead of being silently cut into a wrong number.
    $("mobile").addEventListener("input", e => e.target.value = e.target.value.replace(/\D/g, ""));
    form.addEventListener("input", e => e.target.closest(".field")?.classList.remove("invalid"));

    function validate() {
      const d = new FormData(form);
      const get = k => (d.get(k) || "").trim();
      const rules = {
        name: get("name").length >= 2,
        mobile: /^\d{10}$/.test(get("mobile")),
        email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(get("email")),
        job: !!get("job"), used: !!get("used"), experience: !!get("experience"), spend: !!get("spend")
      };
      let first;
      for (const [key, ok] of Object.entries(rules)) {
        const el = form.querySelector(`[name="${key}"]`);
        el.closest(".field").classList.toggle("invalid", !ok);
        if (!ok && !first) first = el;
      }
      first?.focus();
      return !first;
    }

    function setLoading(on) {
      button.disabled = on;
      button.classList.toggle("loading", on);
      $("btnText").textContent = on ? "Submitting…" : "Request a callback";
    }

    form.addEventListener("submit", async e => {
      e.preventDefault();
      $("status").textContent = "";
      if (!validate()) return;
      setLoading(true);
      try {
        if (SCRIPT_URL.startsWith("PASTE")) {   // preview mode until the URL is added
          await new Promise(r => setTimeout(r, 900));
          $("okText").textContent = "Preview mode: this lead was NOT saved. Add your Web App URL.";
        } else {
          // URLSearchParams is a "simple" request, so no CORS preflight is needed
          const res = await fetch(SCRIPT_URL, { method: "POST", body: new URLSearchParams(new FormData(form)) });
          const out = await res.json();
          if (out.result !== "success") throw new Error(out.message);
        }
        form.reset();
        $("overlay").classList.add("open");
        $("close").focus();
      } catch (err) {
        console.error(err);
        $("status").textContent = "Your details were not sent. Check your connection and try again.";
      } finally {
        setLoading(false);
      }
    });

    const closeModal = () => $("overlay").classList.remove("open");
    $("close").onclick = closeModal;
    $("overlay").onclick = e => { if (e.target === $("overlay")) closeModal(); };
    addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

    // Animated candlestick background
    const canvas = $("chart"), ctx = canvas.getContext("2d");
    const STEP = 22;
    let candles = [], price = 0.5, offset = 0, W, H;
    function nextCandle() {
      const open = price;
      price = Math.min(.8, Math.max(.2, open + (Math.random() - .5) * .12));
      return { open, close: price, high: Math.max(open, price) + Math.random() * .04, low: Math.min(open, price) - Math.random() * .04 };
    }
    function resize() {
      W = canvas.width = innerWidth; H = canvas.height = innerHeight;
      candles = Array.from({ length: Math.ceil(W / STEP) + 2 }, nextCandle);
      draw();
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      candles.forEach((c, i) => {
        const x = i * STEP - offset, y = v => H - v * H;
        ctx.fillStyle = c.close >= c.open ? "#22C55E" : "#EF4444";
        ctx.fillRect(x + 6, y(c.high), 1, y(c.low) - y(c.high));
        ctx.fillRect(x, y(Math.max(c.open, c.close)), 13, Math.max(2, Math.abs(c.close - c.open) * H));
      });
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function tick() {
      offset += .3;
      if (offset >= STEP) { offset = 0; candles.shift(); candles.push(nextCandle()); }
      draw();
      requestAnimationFrame(tick);
    }
    let lastWidth = innerWidth;   // ignore height-only resizes from mobile address bars
    addEventListener("resize", () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; resize(); } });
    resize();
    if (!still) tick();
  