import gsap from 'gsap';

// A small label that follows the mouse over anything with data-tag. Returns a cleanup function
export function createTag(signal) {
  const tag = Object.assign(document.createElement('div'), { className: 'mouse-tag', ariaHidden: 'true' });
  document.body.append(tag);
  const moveX = gsap.quickTo(tag, 'x', { duration: 0.3, ease: 'power3' });
  const moveY = gsap.quickTo(tag, 'y', { duration: 0.3, ease: 'power3' });
  addEventListener('pointermove', ({ target, clientX, clientY, pointerType }) => {
    // Only the shapes count, not the empty cells between them
    const owner = pointerType === 'mouse' && !target.matches?.('.gap, .shapes, .pile') && target.closest?.('[data-tag]');
    const shown = tag.classList.contains('on');
    tag.classList.toggle('on', !!owner);
    if (!owner) return;
    if (tag.textContent !== owner.dataset.tag) tag.textContent = owner.dataset.tag;
    const x = Math.min(clientX + 18, innerWidth - tag.offsetWidth - 24), y = Math.min(clientY + 20, innerHeight - tag.offsetHeight - 8);
    // When it was hidden, start at the mouse instead of flying in
    if (shown) { moveX(x); moveY(y); } else { moveX(x, x); moveY(y, y); }
  }, { signal, passive: true });
  document.documentElement.addEventListener('pointerleave', () => tag.classList.remove('on'), { signal });
  return () => tag.remove();
}
