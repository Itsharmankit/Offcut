// Pixel digits, 3 wide and 5 tall, row by row
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

// Shows the visitor's own time and marks today
export function initClock(clock) {
  const cells = '<i></i>'.repeat(15);
  const pair = (name) => `<span class="${name}"><b>${cells}</b><b>${cells}</b></span>`;
  clock.innerHTML = `<time class="sr-only"></time>
    <div class="time" aria-hidden="true">${pair('hours')}<em></em>${pair('minutes')}<em></em>${pair('seconds')}</div>
    <div class="days" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 0].map((day) => `<span data-day="${day}">${DAYS[day]}</span>`).join('')}</div>`;
  const digits = [...clock.querySelectorAll('b')];
  const days = [...clock.querySelectorAll('[data-day]')];
  const label = clock.querySelector('time');
  let shown = '';

  const tick = () => {
    const now = new Date();
    const next = [now.getHours(), now.getMinutes(), now.getSeconds()].map((n) => String(n).padStart(2, '0')).join('');
    digits.forEach((digit, i) => {
      if (next[i] === shown[i]) return;
      [...digit.children].forEach((cell, j) => cell.classList.toggle('on', DIGITS[next[i]][j] === '1'));
    });
    if (next.slice(0, 4) !== shown.slice(0, 4)) {
      label.textContent = now.toLocaleString('en', { weekday: 'long', hour: 'numeric', minute: '2-digit' });
      days.forEach((day) => day.classList.toggle('today', Number(day.dataset.day) === now.getDay()));
    }
    shown = next;
    setTimeout(tick, 1000 - (Date.now() % 1000)); // stays in step with the real second
  };
  tick();
}
