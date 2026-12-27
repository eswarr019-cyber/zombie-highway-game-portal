// Lightweight mobile-friendly Zombie Highway Survival (Canvas)
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

let player = { x: canvas.width / 2, y: canvas.height - 120, w: 50, h: 90, speed: 0 };
let zombies = [];
let fuel = 100;
let score = 0;
let gameOver = false;
let keys = {};
let touchX = null;

function spawnZombie() {
  zombies.push({
    x: Math.random() * (canvas.width - 40),
    y: -60,
    w: 40,
    h: 60,
    speed: 2 + Math.random() * 2
  });
}

setInterval(spawnZombie, 1200);

function drawCar() {
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(player.x - player.w / 2, player.y - player.h / 2, player.w, player.h);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(player.x - 15, player.y - 30, 30, 20); // windshield
}

function drawZombie(z) {
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(z.x, z.y, z.w, z.h);
  ctx.fillStyle = '#000';
  ctx.fillRect(z.x + 8, z.y + 15, 8, 8);
  ctx.fillRect(z.x + 24, z.y + 15, 8, 8);
}

function update() {
  if (gameOver) return;

  // Movement (keyboard + touch)
  if (keys['ArrowLeft'] || keys['a'] || (touchX !== null && touchX < canvas.width / 2)) {
    player.x -= 6;
  }
  if (keys['ArrowRight'] || keys['d'] || (touchX !== null && touchX > canvas.width / 2)) {
    player.x += 6;
  }
  player.x = Math.max(player.w / 2, Math.min(canvas.width - player.w / 2, player.x));

  // Fuel drain
  fuel -= 0.05;
  if (fuel <= 0) {
    fuel = 0;
    gameOver = true;
  }

  // Update zombies
  zombies.forEach(z => {
    z.y += z.speed;
    // Collision
    if (
      player.x < z.x + z.w &&
      player.x + player.w > z.x &&
      player.y < z.y + z.h &&
      player.y + player.h > z.y
    ) {
      gameOver = true;
    }
  });

  zombies = zombies.filter(z => z.y < canvas.height + 50);
  score += 0.1;
}

function draw() {
  // Road
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#fbbf24';
  ctx.setLineDash([20, 20]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();

  drawCar();
  zombies.forEach(drawZombie);

  // UI
  ctx.fillStyle = '#fff';
  ctx.font = '20px system-ui';
  ctx.fillText(`Fuel: ${Math.floor(fuel)}`, 20, 40);
  ctx.fillText(`Score: ${Math.floor(score)}`, 20, 70);

  if (gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = '32px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2 - 20);
    ctx.font = '18px system-ui';
    ctx.fillText(`Score: ${Math.floor(score)}`, canvas.width / 2, canvas.height / 2 + 20);
    ctx.fillText('Tap to restart', canvas.width / 2, canvas.height / 2 + 60);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

// Controls
window.addEventListener('keydown', e => keys[e.key] = true);
window.addEventListener('keyup', e => keys[e.key] = false);

canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  if (gameOver) {
    // Restart
    fuel = 100;
    score = 0;
    zombies = [];
    gameOver = false;
    player.x = canvas.width / 2;
    return;
  }
  touchX = e.touches[0].clientX;
}, { passive: false });

canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  touchX = e.touches[0].clientX;
}, { passive: false });

canvas.addEventListener('touchend', () => { touchX = null; });

loop();
