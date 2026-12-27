// Improved mobile-friendly Zombie Highway Survival
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

let player = { x: canvas.width / 2, y: canvas.height - 140, w: 46, h: 80 };
let zombies = [];
let bullets = [];
let fuels = [];
let fuel = 100;
let score = 0;
let gameOver = false;
let keys = {};
let touchLeft = false;
let touchRight = false;
let touchShoot = false;
let lastShot = 0;

function spawnZombie() {
  zombies.push({
    x: 40 + Math.random() * (canvas.width - 80),
    y: -70,
    w: 36,
    h: 56,
    speed: 1.8 + Math.random() * 2.2,
    hp: 2
  });
}

function spawnFuel() {
  if (Math.random() < 0.4) {
    fuels.push({
      x: 40 + Math.random() * (canvas.width - 80),
      y: -40,
      w: 28,
      h: 28,
      speed: 2.5
    });
  }
}

setInterval(() => { if (!gameOver) spawnZombie(); }, 900);
setInterval(() => { if (!gameOver) spawnFuel(); }, 2500);

function shoot() {
  const now = Date.now();
  if (now - lastShot < 180) return;
  lastShot = now;
  bullets.push({ x: player.x, y: player.y - 40, speed: 12 });
}

function drawCar() {
  // Body
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(player.x - 23, player.y - 40, 46, 70);
  // Cabin
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(player.x - 16, player.y - 30, 32, 28);
  // Wheels
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(player.x - 26, player.y - 25, 8, 18);
  ctx.fillRect(player.x + 18, player.y - 25, 8, 18);
  ctx.fillRect(player.x - 26, player.y + 10, 8, 18);
  ctx.fillRect(player.x + 18, player.y + 10, 8, 18);
  // Headlights
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(player.x - 14, player.y - 42, 10, 6);
  ctx.fillRect(player.x + 4, player.y - 42, 10, 6);
}

function drawZombie(z) {
  ctx.fillStyle = z.hp > 1 ? '#22c55e' : '#16a34a';
  ctx.fillRect(z.x, z.y, z.w, z.h);
  // Eyes
  ctx.fillStyle = '#000';
  ctx.fillRect(z.x + 6, z.y + 12, 6, 6);
  ctx.fillRect(z.x + 22, z.y + 12, 6, 6);
  // Arms
  ctx.fillStyle = '#15803d';
  ctx.fillRect(z.x - 6, z.y + 18, 6, 20);
  ctx.fillRect(z.x + z.w, z.y + 18, 6, 20);
}

function update() {
  if (gameOver) return;

  // Movement
  if (keys['ArrowLeft'] || keys['a'] || touchLeft) player.x -= 5.5;
  if (keys['ArrowRight'] || keys['d'] || touchRight) player.x += 5.5;
  player.x = Math.max(30, Math.min(canvas.width - 30, player.x));

  // Auto shoot when holding
  if (keys[' '] || keys['ArrowUp'] || touchShoot) shoot();

  // Fuel drain
  fuel -= 0.035;
  if (fuel <= 0) { fuel = 0; gameOver = true; }

  // Bullets
  bullets.forEach(b => b.y -= b.speed);
  bullets = bullets.filter(b => b.y > -20);

  // Zombies
  zombies.forEach(z => {
    z.y += z.speed;
    // Hit by bullet
    bullets.forEach((b, bi) => {
      if (b.x > z.x && b.x < z.x + z.w && b.y > z.y && b.y < z.y + z.h) {
        z.hp--;
        bullets.splice(bi, 1);
        if (z.hp <= 0) score += 10;
      }
    });
    // Collide with player
    if (
      Math.abs(player.x - (z.x + z.w / 2)) < 30 &&
      Math.abs(player.y - (z.y + z.h / 2)) < 40
    ) {
      gameOver = true;
    }
  });
  zombies = zombies.filter(z => z.y < canvas.height + 40 && z.hp > 0);

  // Fuel pickups
  fuels.forEach(f => {
    f.y += f.speed;
    if (
      Math.abs(player.x - (f.x + f.w / 2)) < 35 &&
      Math.abs(player.y - (f.y + f.h / 2)) < 40
    ) {
      fuel = Math.min(100, fuel + 25);
      f.y = 9999;
    }
  });
  fuels = fuels.filter(f => f.y < canvas.height + 20);

  score += 0.05;
}

function draw() {
  // Road background
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Lane lines
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.setLineDash([25, 25]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();
  ctx.setLineDash([]);

  // Road edges
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.lineTo(30, canvas.height);
  ctx.moveTo(canvas.width - 30, 0); ctx.lineTo(canvas.width - 30, canvas.height);
  ctx.stroke();

  drawCar();
  zombies.forEach(drawZombie);

  // Fuel cans
  fuels.forEach(f => {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.fillStyle = '#000';
    ctx.font = '12px system-ui';
    ctx.fillText('F', f.x + 8, f.y + 18);
  });

  // Bullets
  ctx.fillStyle = '#fbbf24';
  bullets.forEach(b => ctx.fillRect(b.x - 2, b.y, 4, 12));

  // UI
  ctx.fillStyle = '#fff';
  ctx.font = '18px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText(`Fuel: ${Math.floor(fuel)}`, 16, 36);
  ctx.fillText(`Score: ${Math.floor(score)}`, 16, 62);

  if (gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 36px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 30);
    ctx.font = '20px system-ui';
    ctx.fillText(`Score: ${Math.floor(score)}`, canvas.width / 2, canvas.height / 2 + 10);
    ctx.fillText('Tap screen to restart', canvas.width / 2, canvas.height / 2 + 50);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

// Keyboard
window.addEventListener('keydown', e => {
  keys[e.key] = true;
  if (e.key === ' ') e.preventDefault();
});
window.addEventListener('keyup', e => keys[e.key] = false);

// Touch controls (left/right/shoot zones)
canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  if (gameOver) {
    fuel = 100; score = 0; zombies = []; bullets = []; fuels = []; gameOver = false;
    player.x = canvas.width / 2;
    return;
  }
  const t = e.touches[0];
  const x = t.clientX;
  const y = t.clientY;
  if (y > canvas.height * 0.7) {
    // Bottom = shoot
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
