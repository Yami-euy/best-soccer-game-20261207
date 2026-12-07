// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between five screens: title, play, half-time, full-time and paused, with a goal
// celebration banner over live play.
//
// ?seed=N fixes the random pattern. ?shot=start|play|goal|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FULL, EVENT_GOAL, EVENT_HALF, PHASE_FULL, PHASE_HALF, PHASE_PLAY } from './world.js';
import { ACTION_CONFIRM, ACTION_PASS, ACTION_PAUSE, ACTION_SHOOT, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createCrowd } from './crowd.js';
import { createRenderer, SCREEN_FULL, SCREEN_HALF, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const crowd = createCrowd(random);
const renderer = createRenderer(canvas, crowd);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each goal.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    world.reset();
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.whistle(false);
    announce('Kick-off. Arunika FC against Samudra FC at Stadion Senja.');
  }

  function endMatch() {
    screen = SCREEN_FULL;
    audio.whistle(true);
    const { score } = world.state;
    announce(`Full-time. Arunika ${score[0]}, Samudra ${score[1]}. Press Space to play again.`);
  }

  const NEUTRAL = { move: { x: 0, y: 0 }, sprint: false, shoot: false, pass: false, click: null };

  function handleActions() {
    // Screen keys only: shoot/pass stay queued for the world step below.
    const actions = input.takeActions(ACTION_CONFIRM | ACTION_PAUSE);
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_FULL)) {
      startMatch();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function readHuman() {
    const actions = input.takeActions(ACTION_SHOOT | ACTION_PASS);
    return {
      move: input.moveDirection(),
      sprint: input.sprinting(),
      shoot: Boolean(actions & ACTION_SHOOT),
      pass: Boolean(actions & ACTION_PASS),
      click: input.takeClick(),
    };
  }

  function step(human) {
    const events = world.step(STEP, human);
    if (events & EVENT_GOAL) {
      audio.whistle(false);
      const celebration = world.state.celebration;
      if (celebration) announce(`Goal! ${celebration.scorer} scores for ${world.state.teams[celebration.team].name}.`);
    }
    if (events & EVENT_HALF) {
      screen = SCREEN_HALF;
      audio.whistle(true);
      announce('Half-time.');
    }
    if (events & EVENT_FULL) endMatch();
    if (world.state.phase === PHASE_HALF && screen === SCREEN_PLAY) screen = SCREEN_HALF;
    if (world.state.phase === PHASE_PLAY && screen === SCREEN_HALF) screen = SCREEN_PLAY;
    audio.setCrowd(world.state.crowdExcitement * 0.5 + (world.state.phase === 'goal' ? 0.5 : 0));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      // The title screen idles over a live pitch: players shuffle, the crowd murmurs.
      while (accumulator >= STEP) {
        world.step(STEP, NEUTRAL);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      // Input is read once a frame and spent on the first step; later catch-up steps are neutral.
      const human = readHuman();
      let first = true;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step(first ? human : NEUTRAL);
        first = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, now / 1000);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Stadion Senja. Arunika FC against Samudra FC. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
