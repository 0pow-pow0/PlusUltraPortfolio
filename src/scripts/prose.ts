/**
 * COMPORTAMENTI DEL TESTO DEI PROGETTI
 * - Pulsante "copia" sui blocchi di codice
 * - Video degli allegati: partono quando entrano nello schermo, si fermano quando escono
 */

export function setupProse(root: HTMLElement) {
  setupCopyButtons(root);
  setupVideos(root);
}

function setupCopyButtons(root: HTMLElement) {
  const label = root.dataset.copyLabel ?? 'Copy';
  const doneLabel = root.dataset.copiedLabel ?? 'Copied!';

  root.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((button) => {
    const code = button.parentElement?.querySelector('pre code');
    if (!code || !navigator.clipboard) return;

    button.hidden = false;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', async () => {
      await navigator.clipboard.writeText(code.textContent ?? '');
      button.classList.add('copied');
      button.title = doneLabel;
      setTimeout(() => {
        button.classList.remove('copied');
        button.title = label;
      }, 1500);
    });
  });
}

function setupVideos(root: HTMLElement) {
  const videos = root.querySelectorAll<HTMLVideoElement>('video[data-autoplay]');
  if (videos.length === 0) return;

  // Chi ha chiesto al sistema di ridurre le animazioni avvia i video a mano
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) {
          video.muted = true;
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    },
    { threshold: 0.4 },
  );
  videos.forEach((video) => observer.observe(video));
}
