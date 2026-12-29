import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createGame, update, loadDemo } from './game.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const game = createGame();

const params = new URLSearchParams(window.location.search);
const demo = Number(params.get('demo') || '0');
if (demo >= 1 && demo <= 3) {
  loadDemo(game, demo);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // fixed-step style update at ~60fps units
  const steps = Math.max(1, Math.round(dt * 60));
  for (let i = 0; i < steps; i++) {
    update(game, input, audio, 1 / 60);
  }
  render(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
