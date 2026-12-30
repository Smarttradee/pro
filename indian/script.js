// Paste your Apps Script Web App URL (ends with /exec) here.
const CONFIG = { SCRIPT_URLS: [
  "https://script.google.com/macros/s/AKfycbyKTsiRtFH1X0rhy49LN1uMX9FDUc8hryxfAUAZfYjKJIONZ8wAkhqd8Nc-QRw3i8g1/exec"
], TIMEOUT_MS: 30000 };

const form = document.getElementById('form');
const button = document.getElementById('send');
const msg = document.getElementById('msg');
let requestId = '', sending = false;

// Only Name and Mobile Number are needed, so the team can reach the lead.
function validate() {
  msg.textContent = '';
  const { name, phone } = form.elements;
  if (!name.value.trim()) { msg.textContent = 'Enter your name.'; name.focus(); return false; }
  if (phone.value.replace(/\D/g, '').length < 7) { msg.textContent = 'Enter your mobile number.'; phone.focus(); return false; }
  if (!form.elements.experience.value) { msg.textContent = 'Select your trading experience.'; return false; }
  if (!form.elements.investment.value) { msg.textContent = 'Select your investment range.'; return false; }
  return true;
}

// Changed details count as a new request; a plain retry keeps the same ID.
form.addEventListener('input', (e) => { requestId = ''; msg.textContent = ''; });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (sending || !validate()) return;
  if (!CONFIG.SCRIPT_URLS.length) { msg.textContent = 'Form is not configured yet. Add the Apps Script URL in script.js.'; return; }

  sending = true;
  button.disabled = true;
  button.classList.add('busy');
  button.textContent = 'Saving...';
  requestId ||= Date.now().toString(36) + Math.random().toString(36).slice(2);

  const data = Object.fromEntries(new FormData(form));
  data.requestId = requestId;
  data.source = new URLSearchParams(location.search).get('utm_source') || (document.referrer ? new URL(document.referrer).hostname : 'Direct');
  data.pageUrl = location.href;

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), CONFIG.TIMEOUT_MS);
  try {
    // text/plain avoids a CORS preflight, which Apps Script cannot answer.
    // Send to every Sheet. Success needs at least one confirmed save.
    await Promise.any(CONFIG.SCRIPT_URLS.map(async (url) => {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data), signal: abort.signal });
      const reply = await res.json();
      if (!reply.ok) throw new Error(reply.error);
    }));
    form.hidden = true;
    const success = document.getElementById('success');
    success.hidden = false;
    success.focus();
  } catch (err) {
    console.error(err);
    msg.textContent = 'We could not confirm that your details were saved. Check your connection and try again.';
  } finally {
    clearTimeout(timer);
    sending = false;
    button.disabled = false;
    button.classList.remove('busy');
    button.textContent = 'REQUEST CALLBACK';
  }
});

document.querySelector('a[href="#privacy"]').onclick = () => { document.getElementById('privacy').open = true; };

// Hide the sticky button while the form is on screen.
new IntersectionObserver(([e]) => document.getElementById('sticky').classList.toggle('off', e.isIntersecting))
  .observe(document.getElementById('lead'));

// Decorative candlestick background (not market data).
const canvas = document.getElementById('bg'), ctx = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = 0;
function draw(t) {
  if (still || t - last > 50) {
    last = t;
    const w = canvas.width = innerWidth, h = canvas.height = innerHeight;
    const price = (i) => h * .6 + Math.sin(i * .35) * h * .1 + Math.sin(i * .11) * h * .14;
    const shift = t / 1200;
    for (let k = 0; k < w / 20 + 2; k++) {
      const i = Math.floor(shift) + k, x = (i - shift) * 20, a = price(i), b = price(i + 1);
      ctx.fillStyle = b < a ? '#22c55e' : '#ef4444';
      ctx.fillRect(x - .5, Math.min(a, b) - 14, 1, Math.abs(a - b) + 28);
      ctx.fillRect(x - 5, Math.min(a, b), 10, Math.abs(a - b) + 2);
    }
  }
  if (!still) requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
