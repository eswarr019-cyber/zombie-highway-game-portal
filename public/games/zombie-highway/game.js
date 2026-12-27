// Polished lightweight Zombie Highway - better visuals, still mobile-friendly
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

let player = { x: 0, speed: 4.8 };
let cameraY = 0;
let distance = 0;
let score = 0;
let fuel = 100;
let gameOver = false;

let zombies = [];
let latched = [];
let obstacles = [];
let bullets = [];
let particles = [];

let keys = {};
let touchLeft = false;
let touchRight = false;
let touchShoot = false;
let lastShot = 0;

function spawnZombie() {
  const side = Math.random() < 0.5 ? -1 : 1;
  zombies.push({
    x: side * (160 + Math.random() * 90),
    y: cameraY - 480 - Math.random() * 250,
    speed: 1.6 + Math.random() * 1.2,
    hp: 1
  });
}

function spawnObstacle() {
  obstacles.push({
    x: (Math.random() - 0.5) * 150,
    y: cameraY - 650 - Math.random() * 350,
    type: Math.random() < 0.4 ? 'wreck' : 'debris'
  });
}

setInterval(() => { if (!gameOver) spawnZombie(); }, 550);
setInterval(() => { if (!gameOver) spawnObstacle(); }, 1600);

function shoot() {
  const now = Date.now();
  if (now - lastShot < 130) return;
  lastShot = now;
  bullets.push({ x: player.x, y: cameraY - 35, speed: 18 });
}

function addParticles(x, y, color, count = 6) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4 - 1,
      life: 20 + Math.random() * 15,
      color
    });
  }
}

function worldToScreen(wx, wy) {
  return {
    x: canvas.width / 2 + wx,
    y: canvas.height * 0.66 + (wy - cameraY)
  };
}

function drawRoad() {
  const horizon = canvas.height * 0.36;
  const bottom = canvas.height;

  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#020617');
  sky.addColorStop(1, '#1e293b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, horizon);

  // Road surface
  const road = ctx.createLinearGradient(0, horizon, 0, bottom);
  road.addColorStop(0, '#475569');
  road.addColorStop(1, '#1e293b');
  ctx.fillStyle = road;
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.36, horizon);
  ctx.lineTo(canvas.width * 0.64, horizon);
  ctx.lineTo(canvas.width * 0.86, bottom);
  ctx.lineTo(canvas.width * 0.14, bottom);
  ctx.closePath();
  ctx.fill();

  // Center dashes
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 24]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, horizon);
  ctx.lineTo(canvas.width / 2, bottom);
  ctx.stroke();
  ctx.setLineDash([]);

  // Road edges
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.36, horizon);
  ctx.lineTo(canvas.width * 0.14, bottom);
  ctx.moveTo(canvas.width * 0.64, horizon);
  ctx.lineTo(canvas.width * 0.86, bottom);
  ctx.stroke();
}

function drawCar() {
  const p = worldToScreen(player.x, cameraY);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 18, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(p.x - 18, p.y - 28);
  ctx.lineTo(p.x + 18, p.y - 28);
  ctx.lineTo(p.x + 16, p.y + 16);
  ctx.lineTo(p.x - 16, p.y + 16);
  ctx.closePath();
  ctx.fill();

  // Cabin
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(p.x - 12, p.y - 22, 24, 16);

  // Windows highlight
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(p.x - 10, p.y - 20, 20, 6);

  // Rear lights
  ctx.fillStyle = '#f87171';
  ctx.fillRect(p.x - 14, p.y + 10, 6, 4);
  ctx.fillRect(p.x + 8, p.y + 10, 6, 4);

  // Wheels
  ctx.fillStyle = '#111827';
  ctx.fillRect(p.x - 22, p.y - 12, 6, 12);
  ctx.fillRect(p.x + 16, p.y - 12, 6, 12);
  ctx.fillRect(p.x - 22, p.y + 4, 6, 12);
  ctx.fillRect(p.x + 16, p.y + 4, 6, 12);
}

function drawZombie(z, isLatched = false, side = 0) {
  let p;
  if (isLatched) {
    p = worldToScreen(player.x + side * 36, cameraY);
  } else {
    p = worldToScreen(z.x, z.y);
  }
  if (p.y < -40 || p.y > canvas.height + 40) return;

  ctx.fillStyle = '#22c55e';
  // Body
  ctx.fillRect(p.x - 10, p.y - 16, 20, 28);
  // Head
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 20, 8, 0, Math.PI * 2);
  ctx.fill();
  // Eyes
  ctx.fillStyle = '#000';
  ctx.fillRect(p.x - 5, p.y - 23, 3, 3);
  ctx.fillRect(p.x + 2, p.y - 23, 3, 3);
  // Arms
  ctx.fillStyle = '#15803d';
  ctx.fillRect(p.x - 16, p.y - 8, 6, 14);
  ctx.fillRect(p.x + 10, p.y - 8, 6, 14);
}

function update() {
  if (gameOver) return;

  cameraY -= player.speed;
  distance += player.speed * 0.07;
  score += 0.04;
  fuel -= 0.018;
  if (fuel <= 0) gameOver = true;

  if (keys['ArrowLeft'] || keys['a'] || touchLeft) player.x -= 3.6;
  if (keys['ArrowRight'] || keys['d'] || touchRight) player.x += 3.6;
  player.x = Math.max(-120, Math.min(120, player.x));

  if (keys[' '] || keys['ArrowUp'] || touchShoot) shoot();

  bullets.forEach(b => b.y -= b.speed);
  bullets = bullets.filter(b => b.y > cameraY - 650);

  // Particles
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
  });
  particles = particles.filter(p => p.life > 0);

  // Zombies approach and latch
  zombies.forEach(z => {
    z.y += z.speed;
    if (Math.abs(z.x - player.x) < 55 && Math.abs(z.y - cameraY) < 45 && latched.length < 3) {
      latched.push({ side: z.x < player.x ? -1 : 1 });
      z.hp = 0;
      addParticles(z.x, z.y, '#22c55e', 8);
    }
    bullets.forEach((b, i) => {
      if (Math.abs(b.x - z.x) < 28 && Math.abs(b.y - z.y) < 32) {
        z.hp = 0;
        score += 12;
        addParticles(z.x, z.y, '#fbbf24', 10);
        bullets.splice(i, 1);
      }
    });
  });
  zombies = zombies.filter(z => z.hp > 0 && z.y < cameraY + 120);

  // Obstacles - smash latched or die
  obstacles.forEach(obs => {
    if (Math.abs(obs.x - player.x) < 40 && Math.abs(obs.y - cameraY) < 35) {
      if (latched.length > 0) {
        latched.shift();
        score += 25;
        addParticles(obs.x, obs.y, '#f97316', 12);
        obs.y = 99999;
      } else {
        gameOver = true;
      }
    }
  });
  obstacles = obstacles.filter(o => o.y < cameraY + 80);

  // Shooting latched
  if (latched.length && bullets.length && Math.random() < 0.12) {
    latched.shift();
    score += 15;
    addParticles(player.x, cameraY, '#ef4444', 6);
  }

  if (latched.length >= 3) gameOver = true;
}

function draw() {
  drawRoad();

  // Obstacles
  obstacles.forEach(obs => {
    const p = worldToScreen(obs.x, obs.y);
    if (p.y > 0 && p.y < canvas.height) {
      if (obs.type === 'wreck') {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(p.x - 22, p.y - 12, 44, 24);
        ctx.fillStyle = '#334155';
        ctx.fillRect(p.x - 16, p.y - 8, 32, 10);
      } else {
        ctx.fillStyle = '#78716c';
        ctx.fillRect(p.x - 18, p.y - 10, 36, 20);
      }
    }
  });

  zombies.forEach(z => drawZombie(z));
  drawCar();
  latched.forEach(z => drawZombie(null, true, z.side));

  // Bullets
  ctx.fillStyle = '#fde047';
  bullets.forEach(b => {
    const p = worldToScreen(b.x, b.y);
    ctx.fillRect(p.x - 2, p.y, 4, 12);
  });

  // Particles
  particles.forEach(p => {
    const sp = worldToScreen(p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life / 30;
    ctx.fillRect(sp.x, sp.y, 4, 4);
    ctx.globalAlpha = 1;
  });

  // UI
  ctx.fillStyle = '#fff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Fuel: ${Math.floor(fuel)}`, 16, 28);
  ctx.fillText(`Score: ${Math.floor(score)}`, 16, 48);
  ctx.fillText(`Miles: ${Math.floor(distance)}`, 16, 68);
  ctx.fillText(`Latched: ${latched.length}`, 16, 88);

  if (gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 10);
    ctx.font = '18px system-ui';
    ctx.fillText(`Score: ${Math.floor(score)}  |  ${Math.floor(distance)} miles`, canvas.width / 2, canvas.height / 2 + 28);
    ctx.fillText('Tap to restart', canvas.width / 2, canvas.height / 2 + 60);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener('keydown', e => {
  keys[e.key] = true;
  if (e.key === ' ') e.preventDefault();
});
window.addEventListener('keyup', e => keys[e.key] = false);

canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  if (gameOver) {
    fuel = 100; score = 0; distance = 0;
    zombies = []; latched = []; obstacles = []; bullets = []; particles = [];
    player.x = 0; cameraY = 0; gameOver = false;
    return;
  }
  const t = e.touches[0];
  if (t.clientY > canvas.height * 0.6) touchShoot = true;
  else if (t.clientX < canvas.width / 2) touchLeft = true;
  else touchRight = true;
}, { passive: false });

canvas.addEventListener('touchend', () => {
  touchLeft = false;
  touchRight = false;
  touchShoot = false;
});

loop();
