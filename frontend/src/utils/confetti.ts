const CONFETTI_COLORS = ['#C8FF00', '#2563EB', '#FF5A5F', '#111111', '#FBF9F5'];

/**
 * Fires a lightweight, zero-dependency confetti burst originating from an HTML element.
 */
export function fireConfettiFromElement(element: HTMLElement | null): void {
  if (typeof window === 'undefined' || !element) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const rect = element.getBoundingClientRect();
  const originX = rect.left + rect.width / 2;
  const originY = rect.top + rect.height / 2;

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.inset = '0';
  container.style.pointerEvents = 'none';
  container.style.zIndex = '9999';
  container.style.overflow = 'hidden';
  document.body.appendChild(container);

  const count = 26;

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    const size = 6 + Math.random() * 6;
    const isCircle = i % 3 === 0;
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];

    piece.style.position = 'fixed';
    piece.style.left = `${originX}px`;
    piece.style.top = `${originY}px`;
    piece.style.width = `${size}px`;
    piece.style.height = isCircle ? `${size}px` : `${size * 0.65}px`;
    piece.style.backgroundColor = color;
    piece.style.border = '1px solid #111111';
    piece.style.borderRadius = isCircle ? '999px' : '2px';
    piece.style.willChange = 'transform, opacity';

    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const velocity = 55 + Math.random() * 115;
    const dx = Math.cos(angle) * velocity;
    const dy = Math.sin(angle) * velocity - 45;
    const rotation = (Math.random() - 0.5) * 520;

    container.appendChild(piece);

    piece.animate(
      [
        {
          transform: 'translate(-50%, -50%) scale(0.7) rotate(0deg)',
          opacity: 1,
        },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 55}px)) scale(1) rotate(${rotation}deg)`,
          opacity: 0,
        },
      ],
      {
        duration: 680 + Math.random() * 240,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'forwards',
      },
    );
  }

  window.setTimeout(() => {
    container.remove();
  }, 1000);
}
