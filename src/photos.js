// Photos for the service cards, see photos/README.md. A card without a photo keeps its shapes
const photos = import.meta.glob('./photos/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' });
const ALT = { posters: 'Printed posters from the studio', zines: 'Folded and stapled zines', packaging: 'Printed boxes and labels' };

export function showPhotos() {
  for (const [path, src] of Object.entries(photos)) {
    const name = path.match(/([^/]+)\.\w+$/)[1];
    const art = document.querySelector(`.art.${name}`);
    if (!art) continue;
    art.replaceChildren(Object.assign(new Image(), { src, alt: ALT[name] ?? '', loading: 'lazy' }));
    art.classList.add('has-photo');
    art.removeAttribute('aria-hidden');
  }
}
