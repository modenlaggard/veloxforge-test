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
// The app restores project data synchronously during startup. Refresh the iframe
// once the editor and its initial iframe document have both finished loading, so
// the first canvas render uses the restored scene rather than a transient blank.
window.addEventListener('load', () => {
  requestAnimationFrame(() => {
    document.querySelector('#run-button')?.click();
  });
}, { once: true });
