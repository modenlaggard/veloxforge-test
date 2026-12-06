// Load editor enhancements after app.js has initialized its editor actions.
for (const source of ['menus.js', 'hierarchy.js']) {
  const script = document.createElement('script');
  script.src = source;
  document.body.append(script);
}

// The project restores synchronously. Refresh the iframe on initial load so
// the canvas renders the restored scene immediately when the editor opens.
window.addEventListener('load', () => {
  requestAnimationFrame(() => document.querySelector('#run-button')?.click());
}, { once: true });
