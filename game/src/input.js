// Mouse and keyboard to game actions: the pointer is turned into yard coordinates through the
// renderer's camera; right-click erases; the browser's own menu, Tab focus and Space scroll are
// kept out of the way while the canvas has the player.

export function bindInput(canvas, renderer, game) {
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return renderer.toWorld(e.clientX - r.left, e.clientY - r.top);
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    const p = at(e);
    game.pointerDown(p.x, p.y, e.button);
  });
  canvas.addEventListener('pointermove', (e) => { const p = at(e); game.pointerMove(p.x, p.y); });
  canvas.addEventListener('pointerup', () => game.pointerUp());
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return;
    if (['Space', 'Tab'].includes(e.code) || (e.ctrlKey && e.code === 'KeyZ')) e.preventDefault();
    if (e.repeat) return;
    game.key(e.code, e.ctrlKey || e.metaKey);
  });
}
