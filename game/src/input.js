export function createInput(canvas) {
  const state = {
    pointerX: 0,
    pointerY: 0,
    pointerDown: false,
    spaceDown: false,
    leftDown: false,
    rightDown: false,
    upDown: false,
    downDown: false,
    throwRequested: false,
    restartRequested: false,
    demoRequested: null,
  };

  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    state.pointerX = (e.clientX - rect.left) * (canvas.width / rect.width);
    state.pointerY = (e.clientY - rect.top) * (canvas.height / rect.height);
  }

  canvas.addEventListener('pointermove', (e) => updatePointer(e));
  canvas.addEventListener('pointerdown', (e) => {
    updatePointer(e);
    state.pointerDown = true;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointerup', (e) => {
    updatePointer(e);
    state.pointerDown = false;
  });
  canvas.addEventListener('pointerleave', () => { state.pointerDown = false; });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { state.spaceDown = true; e.preventDefault(); }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.leftDown = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') state.rightDown = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') state.upDown = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') state.downDown = true;
    if (e.code === 'KeyR') state.restartRequested = true;
    if (e.code === 'Digit1') state.demoRequested = 1;
    if (e.code === 'Digit2') state.demoRequested = 2;
    if (e.code === 'Digit3') state.demoRequested = 3;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { state.spaceDown = false; e.preventDefault(); }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.leftDown = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') state.rightDown = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') state.upDown = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') state.downDown = false;
  });

  return state;
}
