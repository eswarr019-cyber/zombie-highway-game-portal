import * as THREE from 'three';

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playTone(freq, dur, type = 'square', vol = 0.08) {
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.value = vol;
  o.connect(g); g.connect(audioCtx.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  o.stop(audioCtx.currentTime + dur);
}
const sfx = {
  shoot: () => playTone(900, 0.06, 'square', 0.07),
  hit: () => playTone(180, 0.12, 'sawtooth', 0.1),
  scrape: () => playTone(90, 0.3, 'triangle', 0.12),
  latch: () => playTone(140, 0.2, 'sine', 0.09),
  over: () => playTone(100, 0.7, 'sine', 0.08)
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c0c14);
scene.fog = new THREE.Fog(0x0c0c14, 25, 85);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 180);
camera.position.set(0, 5.8, 11);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0x404050, 0.65));
const light = new THREE.DirectionalLight(0xfff0d0, 1);
light.position.set(6, 12, 4);
scene.add(light);

// Endless road segments
const roadMat = new THREE.MeshStandardMaterial({ color: 0x33333a, roughness: 0.9 });
const roads = [];
for (let i = 0; i < 6; i++) {
  const r = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), roadMat);
  r.rotation.x = -Math.PI / 2;
  r.position.z = -i * 40;
  scene.add(r);
  roads.push(r);
}

const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
const dashes = [];
for (let i = 0; i < 30; i++) {
  const d = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 3.5), dashMat);
  d.rotation.x = -Math.PI / 2;
  d.position.set(0, 0.02, -i * 8);
  scene.add(d);
  dashes.push(d);
}

// Car
const car = new THREE.Group();
const body = new THREE.Mesh(
  new THREE.BoxGeometry(2.1, 0.65, 3.8),
  new THREE.MeshStandardMaterial({ color: 0xc2410c, metalness: 0.45, roughness: 0.3 })
);
body.position.y = 0.55;
car.add(body);
const cabin = new THREE.Mesh(
  new THREE.BoxGeometry(1.75, 0.55, 1.7),
  new THREE.MeshStandardMaterial({ color: 0x1e293b })
);
cabin.position.set(0, 1.15, -0.25);
car.add(cabin);
const glass = new THREE.Mesh(
  new THREE.BoxGeometry(1.55, 0.35, 0.08),
  new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55 })
);
glass.position.set(0, 1.15, 0.55);
car.add(glass);
const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 8);
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111 });
[[-1.05, 0.4, 1.35], [1.05, 0.4, 1.35], [-1.05, 0.4, -1.35], [1.05, 0.4, -1.35]].forEach(([x,y,z]) => {
  const w = new THREE.Mesh(wheelGeo, wheelMat);
  w.rotation.z = Math.PI / 2;
  w.position.set(x, y, z);
  car.add(w);
});
scene.add(car);

// State
let playerX = 0;
let tilt = 0;
const baseSpeed = 0.2;
let distance = 0;
let score = 0;
let kills = 0;
let health = 100;
let gameOver = false;
let latched = [];

const zombies = [];
const obstacles = [];
const bullets = [];

const zMat = new THREE.MeshStandardMaterial({ color: 0x22c55e });
const oMat = new THREE.MeshStandardMaterial({ color: 0x57534e });

function spawnZombie() {
  const side = Math.random() < 0.5 ? -1 : 1;
  const z = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.65, 0.5), zMat);
  z.position.set(side * (6 + Math.random() * 2), 0.82, -50 - Math.random() * 30);
  z.userData = { speed: 0.1 + Math.random() * 0.07, hp: 2 };
  scene.add(z);
  zombies.push(z);
}
function spawnObstacle() {
  const o = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 1.6), oMat);
  o.position.set((Math.random() - 0.5) * 8, 0.5, -70 - Math.random() * 50);
  scene.add(o);
  obstacles.push(o);
}
setInterval(() => !gameOver && spawnZombie(), 650);
setInterval(() => !gameOver && spawnObstacle(), 1900);

let steerL = false, steerR = false, shootL = false, shootR = false;
let lastShot = 0;

function fire(side) {
  if (Date.now() - lastShot < 120) return;
  lastShot = Date.now();
  sfx.shoot();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.08), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  b.position.set(playerX + side * 0.6, 1.3, 3.5);
  b.userData = { speed: 0.75, side };
  scene.add(b);
  bullets.push(b);
}

// Buttons
const leftBtn = document.getElementById('leftBtn');
const rightBtn = document.getElementById('rightBtn');
const shootLeft = document.getElementById('shootLeft');
const shootRight = document.getElementById('shootRight');

leftBtn.addEventListener('touchstart', e => { e.preventDefault(); steerL = true; }, { passive: false });
leftBtn.addEventListener('touchend', () => steerL = false);
rightBtn.addEventListener('touchstart', e => { e.preventDefault(); steerR = true; }, { passive: false });
rightBtn.addEventListener('touchend', () => steerR = false);
shootLeft.addEventListener('touchstart', e => { e.preventDefault(); shootL = true; }, { passive: false });
shootLeft.addEventListener('touchend', () => shootL = false);
shootRight.addEventListener('touchstart', e => { e.preventDefault(); shootR = true; }, { passive: false });
shootRight.addEventListener('touchend', () => shootR = false);

window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') steerL = true;
  if (e.key === 'ArrowRight' || e.key === 'd') steerR = true;
  if (e.key === 'q') shootL = true;
  if (e.key === 'e' || e.key === ' ') { e.preventDefault(); shootR = true; }
});
window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') steerL = false;
  if (e.key === 'ArrowRight' || e.key === 'd') steerR = false;
  if (e.key === 'q') shootL = false;
  if (e.key === 'e' || e.key === ' ') shootR = false;
});

function endGame() {
  if (gameOver) return;
  gameOver = true;
  sfx.over();
  document.getElementById('finalscore').textContent =
    `Distance: ${Math.floor(distance)}m  |  Kills: ${kills}  |  Score: ${Math.floor(score)}`;
  document.getElementById('gameover').style.display = 'flex';
}
document.getElementById('gameover').onclick = () => location.reload();

function updateUI() {
  document.getElementById('miles').textContent = Math.floor(distance);
  document.getElementById('score').textContent = Math.floor(score);
  document.getElementById('kills').textContent = kills;
  document.getElementById('health').textContent = Math.floor(health);
  document.getElementById('latched').textContent = latched.length;
}

function animate() {
  requestAnimationFrame(animate);
  if (gameOver) { renderer.render(scene, camera); return; }

  // Move road
  roads.forEach(r => {
    r.position.z += baseSpeed * 2.2;
    if (r.position.z > 20) r.position.z -= 240;
  });
  dashes.forEach(d => {
    d.position.z += baseSpeed * 2.2;
    if (d.position.z > 10) d.position.z -= 240;
  });

  distance += baseSpeed * 0.8;
  score += 0.05;
  health -= 0.008;
  if (health <= 0) endGame();

  // Steer + tilt from latched
  if (steerL) playerX -= 0.085;
  if (steerR) playerX += 0.085;
  playerX = THREE.MathUtils.clamp(playerX, -4.2, 4.2);

  const leftWeight = latched.filter(l => l.side < 0).length;
  const rightWeight = latched.filter(l => l.side > 0).length;
  tilt = THREE.MathUtils.lerp(tilt, (rightWeight - leftWeight) * 0.12, 0.1);
  car.position.x = playerX;
  car.rotation.z = tilt;

  if (shootL) fire(-1);
  if (shootR) fire(1);

  // Bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.position.z -= b.userData.speed;
    if (b.position.z < -80) { scene.remove(b); bullets.splice(i, 1); }
  }

  // Zombies
  for (let i = zombies.length - 1; i >= 0; i--) {
    const z = zombies[i];
    z.position.z += z.userData.speed * 4.5;

    // Attach
    if (Math.abs(z.position.z) < 2.2 && Math.abs(z.position.x - playerX) < 2.4 && latched.length < 5) {
      const side = z.position.x < playerX ? -1 : 1;
      const mesh = z.clone();
      mesh.position.set(playerX + side * 1.7, 0.95, 0);
      scene.add(mesh);
      latched.push({ mesh, side, hp: z.userData.hp });
      scene.remove(z);
      zombies.splice(i, 1);
      sfx.latch();
      continue;
    }

    // Bullet hit free zombie
    for (let bi = bullets.length - 1; bi >= 0; bi--) {
      if (bullets[bi].position.distanceTo(z.position) < 1.15) {
        z.userData.hp--;
        scene.remove(bullets[bi]);
        bullets.splice(bi, 1);
        if (z.userData.hp <= 0) {
          scene.remove(z);
          zombies.splice(i, 1);
          kills++;
          score += 20;
          sfx.hit();
        }
        break;
      }
    }

    if (z.position.z > 15) { scene.remove(z); zombies.splice(i, 1); }
  }

  // Update latched + scrape check
  for (let li = latched.length - 1; li >= 0; li--) {
    const l = latched[li];
    l.mesh.position.x = playerX + l.side * 1.7;
    l.mesh.position.z = 0;

    // Scrape against obstacles
    for (let oi = obstacles.length - 1; oi >= 0; oi--) {
      const o = obstacles[oi];
      if (Math.abs(o.position.z) < 2.5 && Math.abs(o.position.x - (playerX + l.side * 1.7)) < 1.3) {
        l.hp--;
        sfx.scrape();
        if (l.hp <= 0) {
          scene.remove(l.mesh);
          latched.splice(li, 1);
          kills++;
          score += 40;
        }
        scene.remove(o);
        obstacles.splice(oi, 1);
        break;
      }
    }

    // Shoot latched
    for (let bi = bullets.length - 1; bi >= 0; bi--) {
      if (bullets[bi].position.distanceTo(l.mesh.position) < 1.3) {
        l.hp--;
        scene.remove(bullets[bi]);
        bullets.splice(bi, 1);
        if (l.hp <= 0) {
          scene.remove(l.mesh);
          latched.splice(li, 1);
          kills++;
          score += 25;
          sfx.hit();
        }
        break;
      }
    }
  }

  // Obstacles move + crash if no latched to absorb
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.position.z += baseSpeed * 2.2;
    if (Math.abs(o.position.z) < 1.8 && Math.abs(o.position.x - playerX) < 1.5 && latched.length === 0) {
      health -= 30;
      scene.remove(o);
      obstacles.splice(i, 1);
      if (health <= 0) endGame();
    }
    if (o.position.z > 12) { scene.remove(o); obstacles.splice(i, 1); }
  }

  if (latched.length >= 5 || Math.abs(tilt) > 0.55) endGame();

  updateUI();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

document.body.addEventListener('touchstart', () => audioCtx.state === 'suspended' && audioCtx.resume(), { once: true });

animate();
