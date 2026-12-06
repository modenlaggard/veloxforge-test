// The app restores project data synchronously during startup. Refresh the iframe
// once the editor and its initial iframe document have both finished loading, so
// the first canvas render uses the restored scene rather than a transient blank.
window.addEventListener('load', () => {
  requestAnimationFrame(() => {
    document.querySelector('#run-button')?.click();
  });
}, { once: true });
