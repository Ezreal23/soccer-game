// Lantern Cup — everything the eye sees, drawn on one canvas. The renderer
// reads the world and never writes it, so a screenshot is just a frame.

import { BALL, FONT, GOAL, PALETTE, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { PHASE_GOAL, PHASE_OVER, PHASE_TITLE } from './world.js';
import { createRandom } from './random.js';

// The crowd is a fixed set of dots, so every frame of the same state looks
// the same. Each dot has a home seat and a colour; excitement makes them jump.
const CROWD = (() => {
  const rng = createRandom(20261207);
  const dots = [];
  const rows = [0, 1, 2];
  for (const side of [0, 1]) {
    const baseY = side === 0 ? 34 : 686;
    for (const row of rows) {
      for (let x = 116; x < 1164; x += 13) {
        dots.push({
          x: x + rng() * 6,
          y: baseY + row * 13 + rng() * 4,
          colour: ['#f2c94c', '#ff7a1a', '#2f7fe0', '#f4f6fb', '#e05a7a'][Math.floor(rng() * 5)],
          phase: rng() * Math.PI * 2,
          size: 2.4 + rng() * 1.8,
        });
      }
    }
  }
  return dots;
})();

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function clockText(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${rest < 10 ? '0' : ''}${rest}`;
}

function drawStands(ctx, world) {
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 0, VIEW.width, PITCH.y - 14);
  ctx.fillRect(0, PITCH.y + PITCH.height + 14, VIEW.width, VIEW.height - (PITCH.y + PITCH.height + 14));
  ctx.strokeStyle = PALETTE.standEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, VIEW.width - 8, PITCH.y - 22);
  ctx.strokeRect(4, PITCH.y + PITCH.height + 18, VIEW.width - 8, VIEW.height - (PITCH.y + PITCH.height + 18) - 8);
  const bounce = world.crowd;
  for (const dot of CROWD) {
    const jump = bounce * Math.abs(Math.sin(world.time * 9 + dot.phase)) * 7;
    ctx.fillStyle = dot.colour;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - jump, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('LANTERN CUP · NIGHT MATCH', 18, 20);
  ctx.textAlign = 'right';
  ctx.fillText('EMBER FOXES vs RAIN ROVERS', VIEW.width - 18, 20);
}

function drawPitch(ctx) {
  // Mow stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(PITCH.x + (i * PITCH.width) / stripes, PITCH.y, PITCH.width / stripes + 1, PITCH.height);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, goal areas and spots, both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const x0 = left ? PITCH.x : PITCH.x + PITCH.width;
    const dir = left ? 1 : -1;
    ctx.strokeRect(left ? x0 : x0 - 168, PITCH.y + 108, 168, PITCH.height - 216);
    ctx.strokeRect(left ? x0 : x0 - 72, PITCH.y + 178, 72, PITCH.height - 356);
    ctx.beginPath();
    ctx.arc(x0 + dir * 118, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cx = left ? PITCH.x : PITCH.x + PITCH.width;
    const cyTop = PITCH.y;
    const cyBottom = PITCH.y + PITCH.height;
    ctx.beginPath();
    ctx.arc(cx, cyTop, 18, left ? 0 : Math.PI / 2, left ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cyBottom, 18, left ? -Math.PI / 2 : Math.PI, left ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
  // Goal mouths: white frames drawn over the pitch edge, nets behind.
  for (const side of [0, 1]) {
    const left = side === 0;
    const gx = left ? PITCH.x - GOAL.depth : PITCH.x + PITCH.width;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(gx, GOAL.mouthTop, GOAL.depth, GOAL.mouthBottom - GOAL.mouthTop);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, GOAL.mouthTop, GOAL.depth, GOAL.mouthBottom - GOAL.mouthTop);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let y = GOAL.mouthTop + 12; y < GOAL.mouthBottom; y += 12) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + GOAL.depth, y);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, player, isControlled) {
  const team = TEAMS[player.team];
  // Shadow.
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + PLAYER.radius * 0.75, PLAYER.radius * 0.95, PLAYER.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Control ring.
  if (isControlled) {
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body: shirt circle, head, facing tick.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = team.skin;
  ctx.beginPath();
  ctx.arc(player.x + Math.cos(player.facing) * 4, player.y + Math.sin(player.facing) * 4 - 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
  // Stamina bar under the controlled player.
  if (isControlled) {
    const width = 44;
    const x = player.x - width / 2;
    const y = player.y + PLAYER.radius + 9;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 1, y - 1, width + 2, 7);
    ctx.fillStyle = player.stamina < 30 ? PALETTE.staminaLow : PALETTE.stamina;
    ctx.fillRect(x, y, width * (player.stamina / 100), 5);
  }
}

function drawBall(ctx, ball) {
  // Shadow on the ground, then the ball above it by its height.
  const lift = ball.z * 0.85;
  const scale = 1 + ball.z / 320;
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + BALL.radius * 0.7, BALL.radius * 1.05, BALL.radius * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL.radius * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ballPatch;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL.radius * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ballPatch;
  ctx.beginPath();
  ctx.arc(ball.x - 2, ball.y - lift - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3, ball.y - lift + 2, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, world) {
  const width = 430;
  const height = 52;
  const x = (VIEW.width - width) / 2;
  const y = 8;
  ctx.fillStyle = PALETTE.board;
  roundRect(ctx, x, y, width, height, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.boardEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, height, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 24px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${TEAMS[0].short}  ${world.score[0]} — ${world.score[1]}  ${TEAMS[1].short}`, VIEW.width / 2, y + 20);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText(clockText(world.clock), VIEW.width / 2, y + 41);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('LANTERN CUP', x + 12, y + 41);
  ctx.textAlign = 'right';
  ctx.fillText(world.phase === PHASE_OVER ? 'FULL TIME' : '2:00 MATCH', x + width - 12, y + 41);
}

function drawBanner(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(6,10,22,0.55)';
  ctx.fillRect(0, 250, VIEW.width, 220);
  ctx.fillStyle = PALETTE.banner;
  ctx.font = `900 84px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, VIEW.width / 2, 330);
  if (subtitle) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText(subtitle, VIEW.width / 2, 400);
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6,10,22,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 76px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LANTERN CUP', VIEW.width / 2, 240);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 34px ${FONT}`;
  ctx.fillText('Ember Foxes  vs  Rain Rovers', VIEW.width / 2, 310);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 22px ${FONT}`;
  ctx.fillText('WASD or arrows to move · Shift to sprint · Space to pass', VIEW.width / 2, 380);
  ctx.fillText('Click or press X to shoot toward the pointer · Tab to switch player', VIEW.width / 2, 414);
  ctx.fillText('Two minutes on the clock. The team with more goals takes the cup.', VIEW.width / 2, 448);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText('Click or press any key to kick off', VIEW.width / 2, 520);
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(6,10,22,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawBanner(ctx, 'FULL TIME', world.overMessage);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 44px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${TEAMS[0].short} ${world.score[0]} — ${world.score[1]} ${TEAMS[1].short}`, VIEW.width / 2, 452);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 22px ${FONT}`;
  ctx.fillText('Press R or click to play again', VIEW.width / 2, 500);
}

export function render(ctx, world, input) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.night;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawStands(ctx, world);
  drawPitch(ctx);
  // Aim guide: a faint line from the ball toward the pointer while the
  // controlled player has it.
  if (world.ball.holder === world.controlled && world.phase !== PHASE_TITLE && input) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(world.ball.x, world.ball.y);
    ctx.lineTo(input.mouseX, input.mouseY);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Players: keepers first, then outfield, so the controlled ring reads.
  for (let team = 0; team < 2; team += 1) {
    for (const player of world.teams[team]) {
      if (player.role === 'GK') drawPlayer(ctx, player, player === world.controlled);
    }
  }
  for (let team = 0; team < 2; team += 1) {
    for (const player of world.teams[team]) {
      if (player.role !== 'GK') drawPlayer(ctx, player, player === world.controlled);
    }
  }
  drawBall(ctx, world.ball);
  drawParticles(ctx, world);
  drawScoreboard(ctx, world);
  if (world.phase === PHASE_GOAL) {
    const scorer = TEAMS[world.goalTeam].name;
    drawBanner(ctx, 'GOAL!', `${scorer} score — ${world.score[0]} : ${world.score[1]}`);
  } else if (world.phase === PHASE_TITLE) {
    drawTitle(ctx, world);
  } else if (world.phase === PHASE_OVER) {
    drawOver(ctx, world);
  }
}
