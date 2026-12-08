// Lantern Cup — the match itself: players, ball, rules, AI, stamina, crowd.
// No DOM here and no Math.random: everything runs on the seeded rng, so the
// same seed always plays the same match. The renderer only reads this state.

import { BALL, FORMATION, GOAL, MATCH_SECONDS, PITCH, PLAYER, STEP, TEAMS } from './config.js';
import { clamp, createRandom, distance } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_OVER = 'over';

const GOAL_CELEBRATION = 2.6;

function makePlayer(teamIndex, spot, index) {
  return {
    team: teamIndex,
    role: spot.role,
    number: index + 1,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: teamIndex === 0 ? 0 : Math.PI,
    stamina: 100,
    homeX: 0,
    homeY: 0,
    tackleTimer: 0,
    passCooldown: 0,
    shootCooldown: 0,
    controlled: false,
  };
}

function formationSpot(teamIndex, spot) {
  const x = PITCH.x + spot.x * PITCH.width;
  const y = PITCH.y + spot.y * PITCH.height;
  // The Rovers mirror the Foxes: they defend the right goal and attack left.
  return teamIndex === 0 ? { x, y } : { x: PITCH.x + PITCH.width - (x - PITCH.x), y };
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  const world = {
    seed,
    rng,
    phase: PHASE_TITLE,
    clock: MATCH_SECONDS,
    score: [0, 0],
    teams: [[], []],
    ball: { x: 640, y: 360, z: 0, vx: 0, vy: 0, vz: 0, holder: null },
    controlled: null,
    autoPilot: false,
    goalTimer: 0,
    goalTeam: -1,
    crowd: 0.25,
    particles: [],
    time: 0,
    events: [],
    kickoffTeam: 0,
    overMessage: '',
  };
  for (let team = 0; team < 2; team += 1) {
    for (let i = 0; i < FORMATION.length; i += 1) {
      world.teams[team].push(makePlayer(team, FORMATION[i], i));
    }
  }
  resetPositions(world, 0);
  world.controlled = world.teams[0][4];
  world.controlled.controlled = true;
  return world;
}

function resetPositions(world, kickoffTeam) {
  for (let team = 0; team < 2; team += 1) {
    for (let i = 0; i < FORMATION.length; i += 1) {
      const player = world.teams[team][i];
      const spot = formationSpot(team, FORMATION[i]);
      player.homeX = spot.x;
      player.homeY = spot.y;
      // The kicking team's forward starts on the ball; everyone else takes
      // their spot on their own half.
      player.x = spot.x;
      player.y = spot.y;
      player.vx = 0;
      player.vy = 0;
      player.facing = team === 0 ? 0 : Math.PI;
      player.stamina = 100;
      player.tackleTimer = 0;
      player.passCooldown = 0;
      player.shootCooldown = 0;
    }
  }
  const kicker = world.teams[kickoffTeam][4];
  kicker.x = PITCH.x + PITCH.width / 2 - (kickoffTeam === 0 ? 26 : -26);
  kicker.y = PITCH.y + PITCH.height / 2;
  world.ball.x = PITCH.x + PITCH.width / 2;
  world.ball.y = PITCH.y + PITCH.height / 2;
  world.ball.z = 0;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.ball.holder = kicker;
  world.kickoffTeam = kickoffTeam;
}

export function resetMatch(world, seed) {
  world.rng = createRandom(seed === undefined ? world.seed : seed);
  world.phase = PHASE_TITLE;
  world.clock = MATCH_SECONDS;
  world.score = [0, 0];
  world.goalTimer = 0;
  world.goalTeam = -1;
  world.crowd = 0.25;
  world.particles = [];
  world.time = 0;
  world.events = [];
  world.overMessage = '';
  resetPositions(world, 0);
  setControlled(world, world.teams[0][4]);
}

function setControlled(world, player) {
  if (world.controlled) world.controlled.controlled = false;
  world.controlled = player;
  player.controlled = true;
}

function ownGoalX(team) {
  return team === 0 ? PITCH.x : PITCH.x + PITCH.width;
}

function enemyGoalX(team) {
  return team === 0 ? PITCH.x + PITCH.width : PITCH.x;
}

function goalMouthCentreY() {
  return (GOAL.mouthTop + GOAL.mouthBottom) / 2;
}

function pickPassTarget(world, passer) {
  const teammates = world.teams[passer.team].filter((p) => p !== passer);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Forward progress toward the enemy goal is worth the most; a marked
    // mate (an opponent close by) is worth much less.
    const forward = (enemyGoalX(passer.team) - passer.x > 0 ? dx : -dx) / dist;
    let nearestFoe = Infinity;
    for (const foe of world.teams[1 - passer.team]) {
      nearestFoe = Math.min(nearestFoe, distance(mate.x, mate.y, foe.x, foe.y));
    }
    const openness = clamp(nearestFoe / 160, 0, 1);
    const score = forward * 1.4 + openness * 1.1 - dist / 900 + (mate.role === 'FW' ? 0.25 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function doPass(world, passer) {
  const target = pickPassTarget(world, passer);
  if (target === null) return;
  const lead = 0.32;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const dx = tx - world.ball.x;
  const dy = ty - world.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  world.ball.vx = (dx / dist) * BALL.passSpeed;
  world.ball.vy = (dy / dist) * BALL.passSpeed;
  world.ball.vz = 0;
  world.ball.z = 0;
  world.ball.holder = null;
  passer.passCooldown = 0.45;
  passer.facing = Math.atan2(dy, dx);
  world.events.push('kick');
}

function shootAt(world, shooter, targetX, targetY, power) {
  const dx = targetX - world.ball.x;
  const dy = targetY - world.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = BALL.shotSpeed * power;
  world.ball.vx = (dx / dist) * speed;
  world.ball.vy = (dy / dist) * speed;
  world.ball.vz = BALL.shotRise * (0.75 + world.rng() * 0.5);
  world.ball.holder = null;
  shooter.shootCooldown = 0.8;
  shooter.facing = Math.atan2(dy, dx);
  world.events.push('kick');
}

function doShoot(world, shooter) {
  const goalX = enemyGoalX(shooter.team);
  const keeper = world.teams[1 - shooter.team][0];
  // Aim for the far post from the keeper, with a little error.
  const farPost = keeper.y > goalMouthCentreY() ? GOAL.mouthTop + 26 : GOAL.mouthBottom - 26;
  const targetY = farPost + (world.rng() - 0.5) * 70;
  shootAt(world, shooter, goalX, targetY, 1);
}

function aiAct(world, player, dt) {
  const ball = world.ball;
  const holder = ball.holder;
  const myTeamHasIt = holder !== null && holder.team === player.team;
  const enemyGoal = { x: enemyGoalX(player.team), y: goalMouthCentreY() };
  const distToGoal = distance(player.x, player.y, enemyGoal.x, enemyGoal.y);
  let tx;
  let ty;
  let wantSprint = false;

  if (player.role === 'GK') {
    const gx = ownGoalX(player.team) + (player.team === 0 ? 26 : -26);
    tx = gx;
    ty = clamp(ball.y, GOAL.mouthTop - 14, GOAL.mouthBottom + 14);
    // Dive: a free ball flying at my goal gets an intercept run. Work out
    // where it crosses my goal line and sprint there.
    if (ball.holder === null) {
      const comingAtMe = (player.team === 0 && ball.vx < -60) || (player.team === 1 && ball.vx > 60);
      const lineX = ownGoalX(player.team);
      const distToLine = Math.abs(ball.x - lineX);
      if (comingAtMe && distToLine < 280 && Math.abs(ball.vx) > 60) {
        const timeToLine = distToLine / Math.abs(ball.vx);
        const interceptY = clamp(ball.y + ball.vy * timeToLine, GOAL.mouthTop - 20, GOAL.mouthBottom + 20);
        tx = lineX + (player.team === 0 ? 14 : -14);
        ty = interceptY;
        wantSprint = true;
      } else if (distance(ball.x, ball.y, gx, ty) < 150) {
        tx = ball.x;
        ty = ball.y;
      }
    }
  } else if (holder === player) {
    // I have the ball: drive at goal, pass if pressed, shoot in range.
    tx = enemyGoal.x;
    ty = enemyGoal.y + (player.y - goalMouthCentreY()) * 0.15;
    let nearestFoe = Infinity;
    for (const foe of world.teams[1 - player.team]) {
      nearestFoe = Math.min(nearestFoe, distance(player.x, player.y, foe.x, foe.y));
    }
    if (player.shootCooldown <= 0 && distToGoal < 270) {
      doShoot(world, player);
      return { x: 0, y: 0, sprint: false };
    }
    if (player.passCooldown <= 0 && nearestFoe < 56 && world.rng() < 0.6) {
      doPass(world, player);
      return { x: 0, y: 0, sprint: false };
    }
    wantSprint = distToGoal > 220 && player.stamina > 45;
  } else if (myTeamHasIt) {
    // Support: hold a spot between my home and the ball, forwards push up.
    const push = player.role === 'FW' ? 0.5 : 0.28;
    tx = clamp(player.homeX + (ball.x - player.homeX) * push, PITCH.x + 30, PITCH.x + PITCH.width - 30);
    ty = clamp(player.homeY + (ball.y - player.homeY) * push, PITCH.y + 30, PITCH.y + PITCH.height - 30);
  } else {
    // Defend: the two nearest outfielders press the ball; the rest cover.
    const outfield = world.teams[player.team].filter((p) => p.role !== 'GK');
    const sorted = [...outfield].sort((a, b) => distance(a.x, a.y, ball.x, ball.y) - distance(b.x, b.y, ball.x, ball.y));
    const pressing = sorted[0] === player || sorted[1] === player;
    if (pressing) {
      tx = ball.x + (ball.vx || 0) * 0.12;
      ty = ball.y + (ball.vy || 0) * 0.12;
      wantSprint = player.stamina > 35;
    } else {
      tx = clamp(player.homeX + (ownGoalX(player.team) - player.homeX) * 0.18, PITCH.x + 30, PITCH.x + PITCH.width - 30);
      ty = clamp(player.homeY + (ball.y - player.homeY) * 0.3, PITCH.y + 30, PITCH.y + PITCH.height - 30);
    }
  }

  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) return { x: 0, y: 0, sprint: false };
  return { x: dx / dist, y: dy / dist, sprint: wantSprint };
}

function movePlayer(world, player, mx, my, sprint, dt) {
  const speedFactor = PLAYER.minSpeedFactor + (1 - PLAYER.minSpeedFactor) * (player.stamina / 100);
  // Dribbling is slower than running free: a carrier can be caught.
  const dribble = world.ball.holder === player ? 0.88 : 1;
  const target = (sprint && player.stamina > 4 ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * speedFactor * dribble;
  player.vx += (mx * target - player.vx) * Math.min(1, (PLAYER.accel / target) * dt);
  player.vy += (my * target - player.vy) * Math.min(1, (PLAYER.accel / target) * dt);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (mx !== 0 || my !== 0) player.facing = Math.atan2(my, mx);
  if (sprint && (mx !== 0 || my !== 0)) player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
  else player.stamina = Math.min(100, player.stamina + PLAYER.staminaRegen * dt);
  // Keep everyone on the pitch.
  player.x = clamp(player.x, PITCH.x + PLAYER.radius, PITCH.x + PITCH.width - PLAYER.radius);
  player.y = clamp(player.y, PITCH.y + PLAYER.radius, PITCH.y + PITCH.height - PLAYER.radius);
  if (player.role === 'GK') {
    // Keepers stay near their own goal line.
    if (player.team === 0) player.x = clamp(player.x, PITCH.x, PITCH.x + 150);
    else player.x = clamp(player.x, PITCH.x + PITCH.width - 150, PITCH.x + PITCH.width);
  }
  player.passCooldown = Math.max(0, player.passCooldown - dt);
  player.shootCooldown = Math.max(0, player.shootCooldown - dt);
}

function goalScored(world, team) {
  world.score[team] += 1;
  world.goalTeam = team;
  world.phase = PHASE_GOAL;
  world.goalTimer = GOAL_CELEBRATION;
  world.crowd = 1;
  world.ball.holder = null;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  // Confetti from the goal that was scored in.
  const gx = team === 0 ? PITCH.x + PITCH.width : PITCH.x;
  for (let i = 0; i < 90; i += 1) {
    world.particles.push({
      x: gx,
      y: goalMouthCentreY() + (world.rng() - 0.5) * 90,
      vx: (world.rng() - 0.5) * 420 + (team === 0 ? -160 : 160),
      vy: -world.rng() * 380 - 40,
      life: 1.4 + world.rng() * 0.9,
      maxLife: 2.3,
      color: ['#f2c94c', '#ff7a1a', '#ffffff', '#2f7fe0'][Math.floor(world.rng() * 4)],
      size: 3 + world.rng() * 4,
    });
  }
  world.events.push('goal');
  world.events.push('whistle');
}

export function stepWorld(world, input, dt) {
  world.time += dt;
  // Crowd excitement always decays; confetti always falls.
  world.crowd = Math.max(0.22, world.crowd - 0.22 * dt);
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 640 * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  if (world.phase === PHASE_TITLE) {
    const actions = input.consume();
    if (actions.any) {
      world.phase = PHASE_PLAY;
      world.events.push('whistle');
    }
    return;
  }

  if (world.phase === PHASE_OVER) {
    const actions = input.consume();
    if (actions.restart || actions.any) resetMatch(world, world.seed);
    return;
  }

  if (world.phase === PHASE_GOAL) {
    world.goalTimer -= dt;
    if (world.goalTimer <= 0) {
      if (world.clock <= 0) {
        world.phase = PHASE_OVER;
        world.overMessage = world.score[0] === world.score[1]
          ? 'Full time — a draw under the lanterns.'
          : `Full time — ${TEAMS[world.score[0] > world.score[1] ? 0 : 1].name} take the Lantern Cup.`;
        world.events.push('whistle');
      } else {
        resetPositions(world, 1 - world.goalTeam);
        // Hand control to the Fox nearest the new kickoff.
        const foxes = world.teams[0].filter((p) => p.role !== 'GK');
        const nearest = [...foxes].sort((a, b) => distance(a.x, a.y, world.ball.x, world.ball.y) - distance(b.x, b.y, world.ball.x, world.ball.y))[0];
        setControlled(world, nearest);
        world.phase = PHASE_PLAY;
      }
    }
    return;
  }

  // PHASE_PLAY
  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    if (world.ball.holder === null && (world.ball.vx !== 0 || world.ball.vy !== 0)) {
      // Let a moving ball finish: the whistle waits until it stops or scores.
      world.clock = 0;
    } else {
      world.phase = PHASE_OVER;
      world.overMessage = world.score[0] === world.score[1]
        ? 'Full time — a draw under the lanterns.'
        : `Full time — ${TEAMS[world.score[0] > world.score[1] ? 0 : 1].name} take the Lantern Cup.`;
      world.events.push('whistle');
      return;
    }
  }

  const actions = input.consume();
  if (actions.switch) {
    const foxes = world.teams[0].filter((p) => p.role !== 'GK');
    const byDistance = [...foxes].sort((a, b) => distance(a.x, a.y, world.ball.x, world.ball.y) - distance(b.x, b.y, world.ball.x, world.ball.y));
    const current = byDistance.indexOf(world.controlled);
    setControlled(world, byDistance[(current + 1) % byDistance.length]);
  }

  const axis = input.axis();
  const sprinting = input.sprinting();

  // Drive every player: the controlled one from input (or the autopilot),
  // everyone else from the AI.
  for (let team = 0; team < 2; team += 1) {
    for (const player of world.teams[team]) {
      if (player === world.controlled && !world.autoPilot) {
        movePlayer(world, player, axis.x, axis.y, sprinting, dt);
      } else {
        const move = aiAct(world, player, dt);
        movePlayer(world, player, move.x, move.y, move.sprint, dt);
      }
    }
  }

  // The controlled player's pass / shoot.
  const holder = world.ball.holder;
  if (holder === world.controlled && !world.autoPilot) {
    if (actions.pass && holder.passCooldown <= 0) doPass(world, holder);
    else if (actions.shoot && holder.shootCooldown <= 0) {
      const tx = clamp(input.mouseX, PITCH.x, PITCH.x + PITCH.width);
      const ty = clamp(input.mouseY, PITCH.y, PITCH.y + PITCH.height);
      shootAt(world, holder, tx, ty, 1);
    }
  }

  // Tackling: an opponent glued to the carrier pokes the ball loose.
  if (world.ball.holder !== null) {
    const carrier = world.ball.holder;
    for (const foe of world.teams[1 - carrier.team]) {
      if (distance(foe.x, foe.y, carrier.x, carrier.y) < PLAYER.tackleRange) {
        foe.tackleTimer += dt;
        if (foe.tackleTimer > PLAYER.tackleHold) {
          foe.tackleTimer = 0;
          const angle = Math.atan2(carrier.y - foe.y, carrier.x - foe.x) + (world.rng() - 0.5) * 1.2;
          world.ball.vx = Math.cos(angle) * 300;
          world.ball.vy = Math.sin(angle) * 300;
          world.ball.vz = 0;
          world.ball.holder = null;
          world.events.push('kick');
          break;
        }
      } else {
        foe.tackleTimer = 0;
      }
    }
  }

  // Ball in hand: it rides just ahead of its carrier.
  if (world.ball.holder !== null) {
    const carrier = world.ball.holder;
    world.ball.x = carrier.x + Math.cos(carrier.facing) * 22;
    world.ball.y = carrier.y + Math.sin(carrier.facing) * 22;
    world.ball.z = 0;
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.ball.vz = 0;
  } else {
    // A loose ball: friction, height, walls, goals, pickups.
    const ball = world.ball;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    ball.vz -= 900 * dt;
    if (ball.z <= 0) {
      if (ball.vz < -260) world.events.push('bounce');
      ball.z = 0;
      ball.vz = 0;
    }
    const damp = Math.pow(1 - BALL.friction, dt * 2.2);
    ball.vx *= damp;
    ball.vy *= damp;
    if (Math.hypot(ball.vx, ball.vy) < 6) {
      ball.vx = 0;
      ball.vy = 0;
    }
    const inMouth = ball.y > GOAL.mouthTop && ball.y < GOAL.mouthBottom;
    // Top and bottom walls always bounce.
    if (ball.y < PITCH.y + BALL.radius) {
      ball.y = PITCH.y + BALL.radius;
      ball.vy = Math.abs(ball.vy) * 0.6;
    }
    if (ball.y > PITCH.y + PITCH.height - BALL.radius) {
      ball.y = PITCH.y + PITCH.height - BALL.radius;
      ball.vy = -Math.abs(ball.vy) * 0.6;
    }
    // Left and right: a goal when the ball crosses the line inside the mouth
    // and under the bar; otherwise it bounces off the wall or the post.
    if (ball.x < PITCH.x + BALL.radius) {
      if (inMouth && ball.z < 44) {
        goalScored(world, 1);
        return;
      }
      ball.x = PITCH.x + BALL.radius;
      ball.vx = Math.abs(ball.vx) * 0.6;
      if (inMouth && ball.z >= 44) world.events.push('bounce');
    }
    if (ball.x > PITCH.x + PITCH.width - BALL.radius) {
      if (inMouth && ball.z < 44) {
        goalScored(world, 0);
        return;
      }
      ball.x = PITCH.x + PITCH.width - BALL.radius;
      ball.vx = -Math.abs(ball.vx) * 0.6;
      if (inMouth && ball.z >= 44) world.events.push('bounce');
    }
    // Pickup: the nearest player to a slow, low ball takes it.
    if (ball.z < 26 && Math.hypot(ball.vx, ball.vy) < 430) {
      let best = null;
      let bestDist = Infinity;
      for (let team = 0; team < 2; team += 1) {
        for (const player of world.teams[team]) {
          const d = distance(player.x, player.y, ball.x, ball.y);
          if (d < bestDist) {
            bestDist = d;
            best = player;
          }
        }
      }
      if (best !== null && bestDist < PLAYER.radius + BALL.radius + 6) {
        ball.holder = best;
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
        if (best.team === 0 && best.role !== 'GK') setControlled(world, best);
      }
    }
  }

  // The clock hitting zero mid-play ends the match once the ball is dead
  // (held, or rolling to a stop); a ball flying at goal gets to finish.
  if (world.clock <= 0 && (world.ball.holder !== null || Math.hypot(world.ball.vx, world.ball.vy) < 8)) {
    world.phase = PHASE_OVER;
    world.overMessage = world.score[0] === world.score[1]
      ? 'Full time — a draw under the lanterns.'
      : `Full time — ${TEAMS[world.score[0] > world.score[1] ? 0 : 1].name} take the Lantern Cup.`;
    world.events.push('whistle');
  }
}

export { STEP };
