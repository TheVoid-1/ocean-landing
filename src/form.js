const form = document.querySelector('form'), done = document.querySelector('.done');
const f = form.elements, pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = iso(new Date());
f.date.min = today;

document.querySelector('.times').innerHTML = [10, 11, 12, 13, 14, 15, 16]
  .map((h) => `<label><input type="radio" name="time" value="${h}:00"><span>${h}:00</span></label>`).join('');

const say = (id, msg, ...els) => {
  document.getElementById(id + '-e').textContent = msg;
  els.forEach((el) => (msg ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid')));
  return !msg;
};
const num = (el) => (/^\d+$/.test(el.value.trim()) ? +el.value : NaN);
const checks = {
  date: () => say('date', !f.date.value ? 'Choose a day.' : f.date.value < today ? 'That day has passed. Choose today or later.' : '', f.date),
  time: () => say('time', f.time.value ? '' : 'Choose an arrival time.'),
  people: () => { const a = num(f.adults), c = num(f.children);
    return say('people', !(a >= 0 && c >= 0) ? 'Use whole numbers.' : a < 1 ? 'Bring at least one adult.' : a + c > 12 ? 'Twelve people is the most for one visit.' : '', f.adults, f.children); },
  name: () => say('fullname', f.name.value.trim() ? '' : 'Enter your name.', f.name),
  email: () => say('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim()) ? '' : 'Enter an email address like name@example.com.', f.email),
};
const groupOf = { date: 'date', time: 'time', adults: 'people', children: 'people', name: 'name', email: 'email' };
let tried = false;
form.addEventListener('input', (e) => { if (tried) checks[groupOf[e.target.name]]?.(); });

form.addEventListener('click', (e) => {
  const b = e.target.closest('[data-step]'); if (!b) return;
  const input = b.parentElement.querySelector('input');
  input.value = Math.min(12, Math.max(0, (num(input) || 0) + +b.dataset.step));
  checks.people();
});

form.addEventListener('submit', (e) => {
  e.preventDefault(); tried = true;
  const bad = Object.keys(checks).filter((k) => !checks[k]());
  if (bad.length) { ({ date: f.date, time: f.time[0], people: f.adults, name: f.name, email: f.email })[bad[0]].focus(); return; }
  const day = new Date(f.date.value + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const a = num(f.adults), c = num(f.children);
  const who = `${a} ${a === 1 ? 'adult' : 'adults'}` + (c ? ` and ${c} ${c === 1 ? 'child' : 'children'}` : '');
  done.querySelector('[data-summary]').textContent = `${f.name.value.trim()}, ${day} at ${f.time.value}, ${who}.`;
  form.hidden = true; form.style.display = 'none'; done.hidden = false; done.focus();
});
done.querySelector('[data-again]').addEventListener('click', () => { done.hidden = true; form.hidden = false; form.style.display = ''; f.date.focus(); });
