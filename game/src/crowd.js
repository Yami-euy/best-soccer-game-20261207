// The crowd in the stand above the pitch: a field of coloured dots, each with its own phase,
// that bounces harder the more excited the crowd is. Excitement is fed by the world (a goal
// sends it to full); the murmur level never quite reaches zero.

import { range } from './random.js';

const DOT_SPACING = 15;
const COLOURS = ['#e8b4b8', '#f2d5a0', '#a8c8e8', '#c9e8b4', '#e8e8e8', '#f0a8a0', '#b8a8e8', '#ffd166'];

export function createCrowd(random) {
  const dots = [];
  for (let y = 14; y < 104; y += DOT_SPACING) {
    for (let x = 10; x < 1270; x += DOT_SPACING) {
      dots.push({
        x: x + range(random, -4, 4),
        y: y + range(random, -3, 3),
        colour: COLOURS[Math.floor(random() * COLOURS.length)],
        phase: random() * Math.PI * 2,
        speed: range(random, 5, 9),
      });
    }
  }
  return { dots };
}

/** Draw the stand and its crowd; excitement 0..1 sets how high the dots jump. */
export function drawCrowd(context, crowd, time, excitement) {
  context.fillStyle = '#161b28';
  context.fillRect(0, 0, 1280, 108);
  for (const dot of crowd.dots) {
    const jump = excitement * excitement * 7 * Math.abs(Math.sin(time * dot.speed + dot.phase));
    context.fillStyle = dot.colour;
    context.beginPath();
    context.arc(dot.x, dot.y - jump, 4.5, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = 'rgba(255, 255, 255, 0.06)';
  context.fillRect(0, 104, 1280, 4);
}
