// Improved Zombie Highway Survival - following camera, side zombies, shoot + ram
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

let player = {
  x: 0,
  y: 0,
  speed: 4.5,
  width: 40,
  height: 70
};
let cameraY = 0;
let zombies = [];
let bullets = [];
let fuels = [];
let fuel = 100;
let score = 0;
let distance = 0;
let gameOver = false;
let keys = {};
let touchLeft = false;
let touchRight = false;
let touchShoot = false;
let lastShot = 0;
let roadOffset = 0;

function spawnZombie() {
  const side = Math.random() < 0.5 ? -1 : 1;
  zombies.push({
    x: side * (180 + Math.random() * 80),
    y: cameraY - 600 - Math.random() * 400,
    w: 32,
    h: 50,
    speed: 1.2 + Math.random() * 1.4,
    hp: 2,
    attacking: false
  });
}

function spawnFuel() {
  fuels.push({
    x: (Math.random() - 0.5) * 160,
    y: cameraY - 800 - Math.random() * 600,
    w: 24,
    h: 24
  });
}

setInterval(() => { if (!gameOver) spawnZombie(); }, 700);
setInterval(() => { if (!gameOver) spawnFuel(); }, 3000);

function shoot() {
  const now = Date.now();
  if (now - lastShot < 160) return;
  lastShot = now;
  bullets.push({
    x: player.x,
    y: player.y - 50,
    speed: 14
  });
}

function worldToScreen(wx, wy) {
  return {
    x: canvas.width / 2 + wx,
    y: canvas.height * 0.72 + (wy - cameraY)
  };
}

function drawRoad() {
  const horizon = canvas.height * 0.35;
  const bottom = canvas.height;

  // Sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
  skyGrad.addColorStop(0, '#0c1222');
  skyGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvas.width, horizon);

  // Road
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.35, horizon);
  ctx.lineTo(canvas.width * 0.65, horizon);
  ctx.lineTo(canvas.width * 0.9, bottom);
  ctx.lineTo(canvas.width * 0.1, bottom);
  ctx.closePath();
  ctx.fill();

  // Center line
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.setLineDash([20, 30]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, horizon);
  ctx.lineTo(canvas.width / 2, bottom);
  ctx.stroke();
  ctx.setLineDash([]);

  // Side lines
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.35, horizon);
  ctx.lineTo(canvas.width * 0.1, bottom);
  ctx.moveTo(canvas.width * 0.65, horizon);
  ctx.lineTo(canvas.width * 0.9, bottom);
  ctx.stroke();
}

function drawCar() {
  const pos = worldToScreen(player.x, player.y);
  // Car body (rear view style)
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(pos.x - 22, pos.y - 35, 44, 55);
  // Cabin
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(pos.x - 16, pos.y - 28, 32, 22);
  // Rear lights
  ctx.fillStyle = '#f87171';
  ctx.fillRect(pos.x - 18, pos.y + 12, 8, 6);
  ctx.fillRect(pos.x + 10, pos.y + 12, 8, 6);
  // Wheels
  ctx.fillStyle = '#111827';
  ctx.fillRect(pos.x - 26, pos.y - 20, 8, 16);
  ctx.fillRect(pos.x + 18, pos.y - 20, 8, 16);
  ctx.fillRect(pos.x - 26, pos.y + 8, 8, 16);
  ctx.fillRect(pos.x + 18, pos.y + 8, 8, 16);
}

function drawZombie(z) {
  const pos = worldToScreen(z.x, z.y);
  if (pos.y < 0 || pos.y > canvas.height + 50) return;

  ctx.fillStyle = z.hp > 1 ? '#22c55e' : '#15803d';
  ctx.fillRect(pos.x - 16, pos.y - 25, 32, 45);
  // Eyes
  ctx.fillStyle = '#000';
  ctx.fillRect(pos.x - 10, pos.y - 15, 6, 6);
  ctx.fillRect(pos.x + 4, pos.y - 15, 6, 6);
  // Arms reaching
  ctx.fillStyle = '#166534';
  ctx.fillRect(pos.x - 22, pos.y - 10, 8, 20);
  ctx.fillRect(pos.x + 14, pos.y - 10, 8, 20);
}

function update() {
  if (gameOver) return;

  // Move forward
  cameraY -= player.speed;
  player.y = cameraY;
  distance += player.speed * 0.1;
  score += 0.02;

  // Steering
  if (keys['ArrowLeft'] || keys['a'] || touchLeft) player.x -= 4.2;
  if (keys['ArrowRight'] || keys['d'] || touchRight) player.x += 4.2;
  player.x = Math.max(-140, Math.min(140, player.x));

  // Shoot
  if (keys[' '] || keys['ArrowUp'] || touchShoot) shoot();

  // Fuel
  fuel -= 0.028;
  if (fuel <= 0) { fuel = 0; gameOver = true; }

  // Bullets
  bullets.forEach(b => b.y -= b.speed);
  bullets = bullets.filter(b => b.y > cameraY - 800);

  // Zombies
  zombies.forEach(z => {
    // Move toward road / player
    const targetX = player.x * 0.3;
    z.x += (targetX - z.x) * 0.015;
    z.y += z.speed;

    // Bullet hit
    bullets.forEach((b, i) => {
      if (Math.abs(b.x - z.x) < 25 && Math.abs(b.y - z.y) < 30) {
        z.hp--;
        bullets.splice(i, 1);
        if (z.hp <= 0) score += 15;
      }
    });

    // Ram / collide with car
    if (Math.abs(z.x - player.x) < 35 && Math.abs(z.y - player.y) < 40) {
      if (Math.abs(player.x) > 20) {
        // Side hit = ram kill
        z.hp = 0;
        score += 8;
      } else {
        gameOver = true;
      }
    }
  });
  zombies = zombies.filter(z => z.hp > 0 && z.y < cameraY + 200);

  // Fuel pickups
  fuels.forEach(f => {
    if (Math.abs(f.x - player.x) < 30 && Math.abs(f.y - player.y) < 40) {
      fuel = Math.min(100, fuel + 22);
      f.y = 99999;
    }
  });
  fuels = fuels.filter(f => f.y < cameraY + 100);
}

function draw() {
  drawRoad();

  // Draw entities
  fuels.forEach(f => {
    const pos = worldToScreen(f.x, f.y);
    if (pos.y > 0 && pos.y < canvas.height) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(pos.x - 12, pos.y - 12, 24, 24);
      ctx.fillStyle = '#000';
      ctx.font = '12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('F', pos.x, pos.y + 4);
    }
  });

  zombies.forEach(drawZombie);
  drawCar();

  // Bullets
  ctx.fillStyle = '#fbbf24';
  bullets.forEach(b => {
    const pos = worldToScreen(b.x, b.y);
    ctx.fillRect(pos.x - 2, pos.y, 4, 10);
  });

  // UI
  ctx.fillStyle = '#fff';
  ctx.font = '16px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText(`Fuel: ${Math.floor(fuel)}`, 16, 30);
  ctx.fillText(`Score: ${Math.floor(score)}`, 16, 52);
  ctx.fillText(`Distance: ${Math.floor(distance)}m`, 16, 74);

  if (gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 20);
    ctx.font = '18px system-ui';
    ctx.fillText(`Score: ${Math.floor(score)}  |  ${Math.floor(distance)}m`, canvas.width / 2, canvas.height / 2 + 20);
    ctx.fillText('Tap to restart', canvas.width / 2, canvas.height / 2 + 55);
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
    zombies = []; bullets = []; fuels = [];
    player.x = 0; cameraY = 0; gameOver = false;
    return;
  }
  const t = e.touches[0];
  const x = t.clientX;
  const y = t.clientY;
  if (y > canvas.height * 0.65) {
    touchShoot = true;
  } else if (x < canvas.width / 2) {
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
