// Classic Zombie Highway style - lightweight mobile version
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

let player = { x: 0, speed: 5 };
let cameraY = 0;
let distance = 0;
let score = 0;
let fuel = 100;
let gameOver = false;

let zombies = [];          // free roaming
let latched = [];          // stuck on car sides
let obstacles = [];
let bullets = [];
let debris = [];

let keys = {};
let touchLeft = false;
let touchRight = false;
let touchShoot = false;
let lastShot = 0;

function spawnZombie() {
  const side = Math.random() < 0.5 ? -1 : 1;
  zombies.push({
    x: side * (200 + Math.random() * 100),
    y: cameraY - 500 - Math.random() * 300,
    speed: 1.5 + Math.random() * 1.5,
    hp: 1,
    latched: false
  });
}

function spawnObstacle() {
  obstacles.push({
    x: (Math.random() - 0.5) * 180,
    y: cameraY - 700 - Math.random() * 400,
    w: 50,
    h: 30,
    type: Math.random() < 0.5 ? 'debris' : 'car'
  });
}

setInterval(() => { if (!gameOver) spawnZombie(); }, 600);
setInterval(() => { if (!gameOver) spawnObstacle(); }, 1800);

function shoot() {
  const now = Date.now();
  if (now - lastShot < 140) return;
  lastShot = now;
  bullets.push({ x: player.x, y: cameraY - 40, speed: 16 });
}

function worldToScreen(wx, wy) {
  return {
    x: canvas.width / 2 + wx,
    y: canvas.height * 0.68 + (wy - cameraY)
  };
}

function drawRoad() {
  const h = canvas.height * 0.38;
  const b = canvas.height;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, h);

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.38, h);
  ctx.lineTo(canvas.width * 0.62, h);
  ctx.lineTo(canvas.width * 0.88, b);
  ctx.lineTo(canvas.width * 0.12, b);
  ctx.closePath();
  ctx.fill();

  // Lane lines
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 28]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, h);
  ctx.lineTo(canvas.width / 2, b);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawCar() {
  const pos = worldToScreen(player.x, cameraY);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(pos.x - 20, pos.y - 30, 40, 50);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(pos.x - 14, pos.y - 22, 28, 18);
  // wheels
  ctx.fillStyle = '#111';
  ctx.fillRect(pos.x - 24, pos.y - 15, 7, 14);
  ctx.fillRect(pos.x + 17, pos.y - 15, 7, 14);
  ctx.fillRect(pos.x - 24, pos.y + 8, 7, 14);
  ctx.fillRect(pos.x + 17, pos.y + 8, 7, 14);
}

function drawLatched() {
  latched.forEach((z, i) => {
    const side = z.side;
    const pos = worldToScreen(player.x + side * 38, cameraY);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(pos.x - 12, pos.y - 20, 24, 36);
    ctx.fillStyle = '#000';
    ctx.fillRect(pos.x - 8, pos.y - 12, 5, 5);
    ctx.fillRect(pos.x + 3, pos.y - 12, 5, 5);
  });
}

function update() {
  if (gameOver) return;

  cameraY -= player.speed;
  distance += player.speed * 0.08;
  score += 0.03;
  fuel -= 0.02;
  if (fuel <= 0) gameOver = true;

  // Steer
  if (keys['ArrowLeft'] || keys['a'] || touchLeft) player.x -= 3.8;
  if (keys['ArrowRight'] || keys['d'] || touchRight) player.x += 3.8;
  player.x = Math.max(-130, Math.min(130, player.x));

  if (keys[' '] || keys['ArrowUp'] || touchShoot) shoot();

  // Bullets
  bullets.forEach(b => b.y -= b.speed);
  bullets = bullets.filter(b => b.y > cameraY - 700);

  // Free zombies
  zombies.forEach(z => {
    z.y += z.speed;
    // Try to latch when close
    if (Math.abs(z.x - player.x) < 60 && Math.abs(z.y - cameraY) < 50 && latched.length < 4) {
      latched.push({ side: z.x < player.x ? -1 : 1, hp: 1 });
      z.hp = 0;
    }
    // Bullet hit
    bullets.forEach((b, bi) => {
      if (Math.abs(b.x - z.x) < 30 && Math.abs(b.y - z.y) < 35) {
        z.hp = 0;
        score += 10;
        bullets.splice(bi, 1);
      }
    });
  });
  zombies = zombies.filter(z => z.hp > 0 && z.y < cameraY + 150);

  // Latched zombies - smash into obstacles
  obstacles.forEach(obs => {
    if (Math.abs(obs.x - player.x) < 45 && Math.abs(obs.y - cameraY) < 40) {
      // Hit obstacle
      if (latched.length > 0) {
        // Smash one off
        latched.shift();
        score += 20;
        obs.y = 99999;
      } else {
        gameOver = true;
      }
    }
  });
  obstacles = obstacles.filter(o => o.y < cameraY + 100);

  // Shoot latched
  if (latched.length > 0 && bullets.length > 0) {
    // Simple: shooting while latched removes one
    if (Math.random() < 0.15) {
      latched.shift();
      score += 12;
    }
  }

  if (latched.length >= 4) gameOver = true;
}

function draw() {
  drawRoad();

  // Obstacles
  obstacles.forEach(obs => {
    const pos = worldToScreen(obs.x, obs.y);
    if (pos.y > 0 && pos.y < canvas.height) {
      ctx.fillStyle = obs.type === 'car' ? '#64748b' : '#78716c';
      ctx.fillRect(pos.x - 25, pos.y - 15, 50, 30);
    }
  });

  // Free zombies
  zombies.forEach(z => {
    const pos = worldToScreen(z.x, z.y);
    if (pos.y > -50 && pos.y < canvas.height + 20) {
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(pos.x - 14, pos.y - 22, 28, 40);
      ctx.fillStyle = '#000';
      ctx.fillRect(pos.x - 8, pos.y - 14, 5, 5);
      ctx.fillRect(pos.x + 3, pos.y - 14, 5, 5);
    }
  });

  drawCar();
  drawLatched();

  // Bullets
  ctx.fillStyle = '#fbbf24';
  bullets.forEach(b => {
    const pos = worldToScreen(b.x, b.y);
    ctx.fillRect(pos.x - 2, pos.y, 4, 10);
  });

  // UI
  ctx.fillStyle = '#fff';
  ctx.font = '15px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText(`Fuel: ${Math.floor(fuel)}`, 14, 28);
  ctx.fillText(`Score: ${Math.floor(score)}`, 14, 48);
  ctx.fillText(`Miles: ${Math.floor(distance)}`, 14, 68);
  ctx.fillText(`Latched: ${latched.length}`, 14, 88);

  if (gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 15);
    ctx.font = '18px system-ui';
    ctx.fillText(`Score: ${Math.floor(score)}  |  ${Math.floor(distance)} miles`, canvas.width / 2, canvas.height / 2 + 25);
    ctx.fillText('Tap to restart', canvas.width / 2, canvas.height / 2 + 58);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

// Controls
window.addEventListener('keydown', e => {
  keys[e.key] = true;
  if (e.key === ' ') e.preventDefault();
});
window.addEventListener('keyup', e => keys[e.key] = false);

canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  if (gameOver) {
    fuel = 100; score = 0; distance = 0;
    zombies = []; latched = []; obstacles = []; bullets = [];
    player.x = 0; cameraY = 0; gameOver = false;
    return;
  }
  const t = e.touches[0];
  if (t.clientY > canvas.height * 0.62) {
    touchShoot = true;
  } else if (t.clientX < canvas.width / 2) {
    touchLeft = true;
  } else {
    touchRight = true;
  }
}, { passive: false });

canvas.addEventListener('touchend', () => {
  touchLeft = false;
  touchRight = false;
  touchShoot = false;
});

loop();
