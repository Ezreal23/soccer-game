// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh kickoff for a fixed number of steps, with the
// autopilot driving the controlled player too, so the frame is what a short
// game really looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { PHASE_OVER, PHASE_PLAY, createWorld, stepWorld } from './world.js';
import { createScriptedInput } from './input.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 10;
const END_LIMIT_SECONDS = 400;

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the phase the screenshot should show.
 */
export function stageShot(name, world) {
  world.autoPilot = true;
  const input = createScriptedInput();
  if (name !== 'play' && name !== 'end') {
    // Kickoff: a few seconds in, the Foxes building out from the back.
    world.phase = PHASE_PLAY;
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      stepWorld(world, input, STEP);
    }
    return;
  }
  world.phase = PHASE_PLAY;
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    stepWorld(world, input, STEP);
    if (world.phase === PHASE_OVER) break;
  }
}

export { createWorld };
