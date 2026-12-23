// The page's own day picker. A button opens a month grid; the chosen day goes into a hidden input as YYYY-MM-DD.
const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
const parse = (s) => new Date(s + 'T12:00');
const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const addMonths = (s, n) => {
  const d = parse(s), day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
};
const weekday = (s) => (parse(s).getDay() + 6) % 7; // Monday is 0
const say = (s, o) => parse(s).toLocaleDateString('en-GB', o);
export const longDay = (s) => say(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const calendar = (wrap) => {
  const input = wrap.querySelector('input'), button = wrap.querySelector('.day'), text = button.querySelector('span'), cal = wrap.querySelector('.cal');
  let at = today(); // the day the keyboard is on
  cal.innerHTML = `<div class="cal-top"><button type="button" data-m="-1" aria-label="Previous month"><i class="chev"></i></button>
    <p id="cal-h" aria-live="polite"></p><button type="button" data-m="1" aria-label="Next month"><i class="chev"></i></button></div>
    <table role="grid" aria-labelledby="cal-h"><thead><tr>${DAYS.map((d) => `<th scope="col" abbr="${d}">${d.slice(0, 2)}</th>`).join('')}</tr></thead><tbody></tbody></table>`;
  const head = cal.querySelector('#cal-h'), body = cal.querySelector('tbody'), prev = cal.querySelector('[data-m="-1"]');

  const draw = () => {
    const first = at.slice(0, 8) + '01', now = today(), days = parse(addMonths(first, 1)) - parse(first), n = Math.round(days / 864e5);
    head.textContent = say(at, { month: 'long', year: 'numeric' });
    prev.setAttribute('aria-disabled', first <= now);
    const cells = [...Array(weekday(first)).fill(''), ...Array.from({ length: n }, (_, i) => add(first, i))];
    while (cells.length % 7) cells.push('');
    body.innerHTML = Array.from({ length: cells.length / 7 }, (_, r) => `<tr>${cells.slice(r * 7, r * 7 + 7).map((d) => (d
      ? `<td role="gridcell" aria-selected="${d === input.value}"><button type="button" data-d="${d}" tabindex="${d === at ? 0 : -1}" aria-label="${longDay(d)}"${d === now ? ' aria-current="date"' : ''}${d < now ? ' disabled' : ''}>${+d.slice(8)}</button></td>`
      : '<td></td>')).join('')}</tr>`).join('');
  };
  const go = (d) => { at = d < today() ? today() : d; draw(); body.querySelector(`[data-d="${at}"]`).focus({ preventScroll: true }); };
  const close = (refocus) => { if (cal.hidden) return; cal.hidden = true; button.setAttribute('aria-expanded', 'false'); if (refocus) button.focus({ preventScroll: true }); };
  const open = () => {
    cal.hidden = false; button.setAttribute('aria-expanded', 'true'); go(input.value || today());
    cal.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  };

  button.addEventListener('click', () => (cal.hidden ? open() : close(true)));
  cal.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) {
      if (b.getAttribute('aria-disabled') === 'true') return;
      const d = addMonths(at, +b.dataset.m); at = d < today() ? today() : d; draw();
    } else {
      input.value = b.dataset.d;
      const year = input.value.slice(0, 4) !== today().slice(0, 4) ? 'numeric' : undefined;
      text.textContent = say(input.value, { weekday: 'short', day: 'numeric', month: 'long', year });
      button.classList.add('set'); close(true);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !cal.hidden) { e.preventDefault(); close(true); return; }
    if (e.target === button && e.key === 'ArrowDown') { e.preventDefault(); if (cal.hidden) open(); return; }
    if (!e.target.dataset.d) return;
    const w = weekday(at), to = { ArrowLeft: () => add(at, -1), ArrowRight: () => add(at, 1), ArrowUp: () => add(at, -7), ArrowDown: () => add(at, 7),
      Home: () => add(at, -w), End: () => add(at, 6 - w), PageUp: () => addMonths(at, e.shiftKey ? -12 : -1), PageDown: () => addMonths(at, e.shiftKey ? 12 : 1) }[e.key];
    if (to) { e.preventDefault(); go(to()); }
  });
  wrap.addEventListener('focusout', (e) => { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) close(); });
  addEventListener('pointerdown', (e) => { if (!wrap.contains(e.target)) close(); });
  return button;
};
