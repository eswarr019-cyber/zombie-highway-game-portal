import * as THREE from 'three';

// Simple Web Audio sounds (no external files)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playTone(freq, duration, type = 'square', vol = 0.1) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = vol;
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.stop(audioCtx.currentTime + duration);
}
function playShoot() { playTone(800, 0.08, 'square', 0.08); }
function playHit() { playTone(200, 0.15, 'sawtooth', 0.12); }
function playSmash() { playTone(120, 0.25, 'triangle', 0.15); }
function playGameOver() { playTone(150, 0.6, 'sine', 0.1); }

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111118);
scene.fog = new THREE.Fog(0x111118, 30, 90);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 5.5, 10);
camera.lookAt(0, 1, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0x505060, 0.7));
const sun = new THREE.DirectionalLight(0xfff5e0, 1.1);
sun.position.set(8, 15, 5);
scene.add(sun);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 300),
  new THREE.MeshStandardMaterial({ color: 0x3a3a42, roughness: 0.95 })
);
road.rotation.x = -Math.PI / 2;
road.position.z = -80;
scene.add(road);

const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
const dashes = [];
for (let i = 0; i < 50; i++) {
  const d = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 4), dashMat);
  d.rotation.x = -Math.PI / 2;
  d.position.set(0, 0.03, -i * 6);
  scene.add(d);
  dashes.push(d);
}

const car = new THREE.Group();
const body = new THREE.Mesh(
  new THREE.BoxGeometry(2.0, 0.7, 3.6),
  new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.5, roughness: 0.25 })
);
body.position.y = 0.55;
car.add(body);

const roof = new THREE.Mesh(
  new THREE.BoxGeometry(1.7, 0.55, 1.6),
  new THREE.MeshStandardMaterial({ color: 0x1f2937 })
);
roof.position.set(0, 1.15, -0.3);
car.add(roof);

const win = new THREE.Mesh(
  new THREE.BoxGeometry(1.5, 0.4, 0.1),
  new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6 })
);
win.position.set(0, 1.15, 0.5);
car.add(win);

const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 10);
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111 });
[[-1.0, 0.38, 1.3], [1.0, 0.38, 1.3], [-1.0, 0.38, -1.3], [1.0, 0.38, -1.3]].forEach(([x,y,z]) => {
  const w = new THREE.Mesh(wheelGeo, wheelMat);
  w.rotation.z = Math.PI / 2;
  w.position.set(x, y, z);
  car.add(w);
});
scene.add(car);

let playerX = 0;
const speed = 0.22;
let distance = 0;
let score = 0;
let fuel = 100;
let gameOver = false;
let latched = [];

const zombies = [];
const obstacles = [];
const bullets = [];

const zombieMat = new THREE.MeshStandardMaterial({ color: 0x22c55e });
const obsMat = new THREE.MeshStandardMaterial({ color: 0x57534e });

function spawnZombie() {
  const side = Math.random() < 0.5 ? -1 : 1;
  const z = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.7, 0.55), zombieMat);
  z.position.set(side * (5.5 + Math.random() * 1.5), 0.85, -45 - Math.random() * 25);
  z.userData = { speed: 0.12 + Math.random() * 0.08 };
  scene.add(z);
  zombies.push(z);
}

function spawnObstacle() {
  const o = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.4), obsMat);
  o.position.set((Math.random() - 0.5) * 7, 0.45, -60 - Math.random() * 40);
  scene.add(o);
  obstacles.push(o);
}

setInterval(() => !gameOver && spawnZombie(), 700);
setInterval(() => !gameOver && spawnObstacle(), 2000);

let tLeft = false, tRight = false, tShoot = false;
let lastShot = 0;

function shoot() {
  if (Date.now() - lastShot < 140) return;
  lastShot = Date.now();
  playShoot();
  const b = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  b.position.set(playerX, 1.3, 3);
  b.userData.speed = 0.7;
  scene.add(b);
  bullets.push(b);
}

// On-screen buttons
const leftBtn = document.getElementById('leftBtn');
const rightBtn = document.getElementById('rightBtn');
const shootBtn = document.getElementById('shootBtn');

function setSteer(left, right) { tLeft = left; tRight = right; }

leftBtn.addEventListener('touchstart', e => { e.preventDefault(); setSteer(true, false); }, { passive: false });
leftBtn.addEventListener('touchend', () => setSteer(false, false));
rightBtn.addEventListener('touchstart', e => { e.preventDefault(); setSteer(false, true); }, { passive: false });
rightBtn.addEventListener('touchend', () => setSteer(false, false));

shootBtn.addEventListener('touchstart', e => { e.preventDefault(); tShoot = true; }, { passive: false });
shootBtn.addEventListener('touchend', () => tShoot = false);

// Keyboard still works
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') tLeft = true;
  if (e.key === 'ArrowRight' || e.key === 'd') tRight = true;
  if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); tShoot = true; }
});
window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') tLeft = false;
  if (e.key === 'ArrowRight' || e.key === 'd') tRight = false;
  if (e.key === ' ' || e.key === 'ArrowUp') tShoot = false;
});

function restart() {
  gameOver = false;
  fuel = 100; score = 0; distance = 0; playerX = 0;
  latched.forEach(l => scene.remove(l.mesh));
  latched = [];
  zombies.forEach(z => scene.remove(z));
  obstacles.forEach(o => scene.remove(o));
  bullets.forEach(b => scene.remove(b));
  zombies.length = obstacles.length = bullets.length = 0;
  document.getElementById('gameover').style.display = 'none';
}

function endGame() {
  if (gameOver) return;
  gameOver = true;
  playGameOver();
  document.getElementById('finalscore').textContent =
    `Score: ${Math.floor(score)}  |  ${Math.floor(distance)} miles`;
  document.getElementById('gameover').style.display = 'flex';
}

document.getElementById('gameover').addEventListener('click', restart);

function updateUI() {
  document.getElementById('fuel').textContent = Math.floor(fuel);
  document.getElementById('score').textContent = Math.floor(score);
  document.getElementById('miles').textContent = Math.floor(distance);
  document.getElementById('latched').textContent = latched.length;
}

function animate() {
  requestAnimationFrame(animate);
  if (gameOver) {
    renderer.render(scene, camera);
    return;
  }

  dashes.forEach(d => {
    d.position.z += speed * 3;
    if (d.position.z > 10) d.position.z -= 300;
  });

  distance += speed * 0.6;
  score += 0.06;
  fuel -= 0.015;
  if (fuel <= 0) endGame();

  if (tLeft) playerX -= 0.09;
  if (tRight) playerX += 0.09;
  playerX = THREE.MathUtils.clamp(playerX, -4, 4);
  car.position.x = playerX;

  if (tShoot) shoot();

  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.position.z -= b.userData.speed;
    if (b.position.z < -70) {
      scene.remove(b);
      bullets.splice(i, 1);
    }
  }

  for (let i = zombies.length - 1; i >= 0; i--) {
    const z = zombies[i];
    z.position.z += z.userData.speed * 4;

    if (Math.abs(z.position.z) < 2.5 && Math.abs(z.position.x - playerX) < 2.2 && latched.length < 4) {
      const side = z.position.x < playerX ? -1 : 1;
      const latchMesh = z.clone();
      latchMesh.position.set(playerX + side * 1.6, 0.9, 0);
      scene.add(latchMesh);
      latched.push({ mesh: latchMesh, side });
      scene.remove(z);
      zombies.splice(i, 1);
      playHit();
      continue;
    }

    for (let bi = bullets.length - 1; bi >= 0; bi--) {
      if (bullets[bi].position.distanceTo(z.position) < 1.1) {
        scene.remove(z);
        scene.remove(bullets[bi]);
        zombies.splice(i, 1);
        bullets.splice(bi, 1);
        score += 18;
        playHit();
        break;
      }
    }

    if (z.position.z > 12) {
      scene.remove(z);
      zombies.splice(i, 1);
    }
  }

  latched.forEach(l => {
    l.mesh.position.x = playerX + l.side * 1.6;
    l.mesh.position.z = 0;
  });

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.position.z += speed * 3;

    if (Math.abs(o.position.z) < 2 && Math.abs(o.position.x - playerX) < 1.6) {
      if (latched.length > 0) {
        const removed = latched.shift();
        scene.remove(removed.mesh);
        score += 35;
        scene.remove(o);
        obstacles.splice(i, 1);
        playSmash();
      } else {
        endGame();
      }
    }

    if (o.position.z > 10) {
      scene.remove(o);
      obstacles.splice(i, 1);
    }
  }

  if (latched.length && bullets.length && Math.random() < 0.08) {
    const removed = latched.shift();
    scene.remove(removed.mesh);
    score += 20;
    playHit();
  }

  if (latched.length >= 4) endGame();

  updateUI();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// Resume audio on first interaction (required by browsers)
document.body.addEventListener('touchstart', () => { if (audioCtx.state === 'suspended') audioCtx.resume(); }, { once: true });
document.body.addEventListener('click', () => { if (audioCtx.state === 'suspended') audioCtx.resume(); }, { once: true });

animate();
