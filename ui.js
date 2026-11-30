// Editor controls are kept separate from image processing.
const focusCanvasButton = document.getElementById('focusCanvas');
focusCanvasButton.addEventListener('click', () => {
  const focused = document.body.classList.toggle('canvas-focused');
  focusCanvasButton.setAttribute('aria-pressed', String(focused));
  focusCanvasButton.textContent = focused ? '設定パネルを表示' : 'キャンバスを広く表示';
});
const editorShortcuts = {s: 'saveProject', o: 'loadProject'};
for (const [key, id] of Object.entries(editorShortcuts)) {
  const button = document.getElementById(id);
  button.title = `${button.textContent} (Ctrl / ⌘ + ${key.toUpperCase()})`;
}
document.getElementById('export').title = 'PNGを書き出す (Ctrl / ⌘ + Shift + E)';
document.addEventListener('keydown', event => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.repeat || document.querySelector('dialog[open]')) return;
  const key = event.key.toLowerCase();
  const id = event.shiftKey ? (key === 'e' ? 'export' : null) : editorShortcuts[key];
  if (!id) return;
  event.preventDefault();
  document.getElementById(id).click();
});
