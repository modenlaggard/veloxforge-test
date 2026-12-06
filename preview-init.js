// Load the studio menu bar after app.js has initialized its editor actions.
const menuScript = document.createElement('script');
menuScript.src = 'menus.js';
document.body.append(menuScript);

// The project restores synchronously. Refresh the iframe on initial load so
// the canvas renders the restored scene immediately when the editor opens.
window.addEventListener('load', () => {
  requestAnimationFrame(() => document.querySelector('#run-button')?.click());
}, { once: true });
