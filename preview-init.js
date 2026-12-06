// Load editor enhancements in order so each one can safely extend app.js.
const enhancementScripts = ['menus.js', 'hierarchy.js', 'hierarchy-canvas.js'];
const enhancementsReady = enhancementScripts.reduce((chain, source) => chain.then(() => new Promise((resolve, reject) => {
  const script = document.createElement('script');
  script.src = source;
  script.onload = resolve;
  script.onerror = () => reject(new Error(`Could not load ${source}`));
  document.body.append(script);
})), Promise.resolve());

// The project restores synchronously. Render only after hierarchy support is
// loaded so the first canvas includes nested and scrollable elements.
window.addEventListener('load', () => {
  enhancementsReady.then(() => requestAnimationFrame(() => window.runProject?.()))
    .catch((error) => console.error('Editor enhancement failed to load', error));
}, { once: true });
