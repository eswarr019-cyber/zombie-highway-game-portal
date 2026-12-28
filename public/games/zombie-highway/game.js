import * as THREE from 'three';

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// Continuous engine sound
let engineOsc, engineGain;
function startEngine() {
  if (engineOsc) return;
  engineOsc = audioCtx.createOscillator();
  engineGain = audioCtx.createGain();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 80;
  engineGain.gain.value = 0.04;
  engineOsc.connect(engineGain);
  engineGain.connect(audioCtx.destination);
  engineOsc.start();
}
function updateEngine(speedFactor) {
  if (engineOsc) engineOsc.frequency.value = 70 + speedFactor * 40;
}

function playTone(freq, dur, type = 'square', vol = 0.07) {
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
  shoot: () => playTone(1100, 0.05, 'square', 0.06),
  hit: () => playTone(160, 0.1, 'sawtooth', 0.09),
  scrape: () => playTone(80, 0.25, 'triangle', 0.1),
  latch: () => playTone(120, 0.18, 'sine', 0.08),
  fuel: () => playTone(400, 0.15, 'sine', 0.08),
  over: () => playTone(90, 0.6, 'sine', 0.07)
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c0c14);
scene.fog = new THREE.Fog(0x0c0c14, 25, 85);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 180);
camera.position.set(0, 5.8, 11);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0x404050, 0.7));
const light = new THREE.DirectionalLight(0xfff0d0, 1.1);
light.position.set(6, 12, 4);
scene.add(light);

// Road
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

const barrierMat = new THREE.MeshStandardMaterial({ color: 0x44403c });
const barriers = [];
for (let i = 0; i < 20; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 3), barrierMat);
  b.position.set(side * 7.5, 0.6, -i * 12);
  scene.add(b);
  barriers.push(b);
}

// Better car
function createCar() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, metalness: 0.5, roughness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.5 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.55, 3.6), bodyMat);
  body.position.y = 0.5;
  group.add(body);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.15, 1.2), bodyMat);
  hood.position.set(0, 0.7, 1.0);
  group.add(hood);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 1.5), darkMat);
  cabin.position.set(0, 1.05, -0.2);
  group.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 0.05), glassMat);
  windshield.position.set(0, 1.1, 0.55);
  windshield.rotation.x = -0.3;
  group.add(windshield);

  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, 0.8), bodyMat);
  trunk.position.set(0, 0.65, -1.4);
  group.add(trunk);

  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 10);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111 });
  [[-1.05, 0.38, 1.2], [1.05, 0.38, 1.2], [-1.05, 0.38, -1.2], [1.05, 0.38, -1.2]].forEach(([x,y,z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    group.add(w);
  });

  return group;
}
const car = createCar();
scene.add(car);

// Better zombie
function createZombie(type) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: type.color });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14532d });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.35), mat);
  torso.position.y = 0.9;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), mat);
  head.position.y = 1.4;
  group.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04), eyeMat);
  eyeL.position.set(-0.08, 1.42, 0.18);
  group.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  group.add(eyeR);

  const armGeo = new THREE.BoxGeometry(0.15, 0.55, 0.15);
  const armL = new THREE.Mesh(armGeo, dark);
  armL.position.set(-0.4, 0.85, 0);
  group.add(armL);
  const armR = armL.clone();
  armR.position.x = 0.4;
  group.add(armR);

  const legGeo = new THREE.BoxGeometry(0.18, 0.6, 0.18);
  const legL = new THREE.Mesh(legGeo, dark);
  legL.position.set(-0.15, 0.3, 0);
  group.add(legL);
  const legR = legL.clone();
  legR.position.x = 0.15;
  group.add(legR);

  group.userData = { speed: type.speed, hp: type.hp, bob: Math.random() * Math.PI * 2 };
  return group;
}

const zombieTypes = [
  { color: 0x22c55e, hp: 1, speed: 0.11 },
  { color: 0x4ade80, hp: 1, speed: 0.16 },
  { color: 0x15803d, hp: 3, speed: 0.08 },
];

let playerX = 0;
let tilt = 0;
const baseSpeed = 0.2;
let distance = 0;
let score = 0;
let kills = 0;
let health = 100;
let fuel = 100;
let gameOver = false;
let playing = false;
let latched = [];
const particles = [];

const zombies = [];
const obstacles = [];
const fuels = [];
const bullets = [];

const oMat = new THREE.MeshStandardMaterial({ color: 0x57534e });
const fuelMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.4 });

function spawnParticle(pos, color) {
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.08), new THREE.MeshBasicMaterial({ color }));
    p.position.copy(pos);
    p.userData = {
      vx: (Math.random() - 0.5) * 0.4,
      vy: Math.random() * 0.3 + 0.1,
      vz: (Math.random() - 0.5) * 0.4,
      life: 1
    };
    scene.add(p);
    particles.push(p);
  }
}

function spawnZombie() {
  const type = zombieTypes[Math.floor(Math.random() * zombieTypes.length)];
  const side = Math.random() < 0.5 ? -1 : 1;
  const z = createZombie(type);
  z.position.set(side * (6 + Math.random() * 2), 0, -50 - Math.random() * 30);
  scene.add(z);
  zombies.push(z);
}
function spawnObstacle() {
  const o = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 1.6), oMat);
  o.position.set((Math.random() - 0.5) * 8, 0.5, -70 - Math.random() * 50);
  scene.add(o);
  obstacles.push(o);
}
function spawnFuel() {
  const f = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.6, 8), fuelMat);
  f.position.set((Math.random() - 0.5) * 7, 0.4, -60 - Math.random() * 40);
  scene.add(f);
  fuels.push(f);
}

let steerL = false, steerR = false, shootL = false, shootR = false;
let lastShot = 0;

function fire(side) {
  if (Date.now() - lastShot < 110) return;
  lastShot = Date.now();
  sfx.shoot();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.07), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  b.position.set(playerX + side * 0.8, 1.2, 2.5);
  b.userData = { vx: side * 0.25, vz: -0.7 };
  scene.add(b);
  bullets.push(b);
}

const startScreen = document.getElementById('start');
const gameover = document.getElementById('gameover');
const ui = document.getElementById('ui');
const controls = document.getElementById('controls');
const shootLeftBtn = document.getElementById('shootLeft');
const shootRightBtn = document.getElementById('shootRight');

function startGame() {
  playing = true;
  startScreen.style.display = 'none';
  ui.style.display = 'block';
  controls.style.display = 'flex';
  shootLeftBtn.style.display = 'block';
  shootRightBtn.style.display = 'block';
  if (audioCtx.state === 'suspended') audioCtx.resume();
  startEngine();
}

document.getElementById('playBtn').onclick = startGame;
document.getElementById('retryBtn').onclick = () => location.reload();

document.getElementById('leftBtn').addEventListener('touchstart', e => { e.preventDefault(); steerL = true; }, { passive: false });
document.getElementById('leftBtn').addEventListener('touchend', () => steerL = false);
document.getElementById('rightBtn').addEventListener('touchstart', e => { e.preventDefault(); steerR = true; }, { passive: false });
document.getElementById('rightBtn').addEventListener('touchend', () => steerR = false);
shootLeftBtn.addEventListener('touchstart', e => { e.preventDefault(); shootL = true; }, { passive: false });
shootLeftBtn.addEventListener('touchend', () => shootL = false);
shootRightBtn.addEventListener('touchstart', e => { e.preventDefault(); shootR = true; }, { passive: false });
shootRightBtn.addEventListener('touchend', () => shootR = false);

window.addEventListener('keydown', e => {
  if (!playing && (e.key === 'Enter' || e.key === ' ')) startGame();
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
  if (engineGain) engineGain.gain.value = 0;
  document.getElementById('finalscore').textContent =
    `Distance: ${Math.floor(distance)}m  |  Kills: ${kills}  |  Score: ${Math.floor(score)}`;
  gameover.style.display = 'flex';
}

function updateUI() {
  document.getElementById('miles').textContent = Math.floor(distance);
  document.getElementById('score').textContent = Math.floor(score);
  document.getElementById('kills').textContent = kills;
  document.getElementById('health').textContent = Math.floor(health);
  document.getElementById('fuel').textContent = Math.floor(fuel);
  document.getElementById('latched').textContent = latched.length;
  document.getElementById('healthBar').style.width = Math.max(0, health) + '%';
  document.getElementById('fuelBar').style.width = Math.max(0, fuel) + '%';
}

let spawnTimer = 0;
function animate() {
  requestAnimationFrame(animate);
  if (!playing || gameOver) { renderer.render(scene, camera); return; }

  spawnTimer++;
  if (spawnTimer % 40 === 0) spawnZombie();
  if (spawnTimer % 110 === 0) spawnObstacle();
  if (spawnTimer % 180 === 0) spawnFuel();

  roads.forEach(r => {
    r.position.z += baseSpeed * 2.2;
    if (r.position.z > 20) r.position.z -= 240;
  });
  dashes.forEach(d => {
    d.position.z += baseSpeed * 2.2;
    if (d.position.z > 10) d.position.z -= 240;
  });
  barriers.forEach(b => {
    b.position.z += baseSpeed * 2.2;
    if (b.position.z > 15) b.position.z -= 240;
  });

  distance += baseSpeed * 0.8;
  score += 0.05;
  health -= 0.006;
  fuel -= 0.018;
  if (health <= 0 || fuel <= 0) endGame();

  updateEngine(1);

  if (steerL) playerX -= 0.085;
  if (steerR) playerX += 0.085;
  playerX = THREE.MathUtils.clamp(playerX, -4.2, 4.2);

  const leftW = latched.filter(l => l.side < 0).length;
  const rightW = latched.filter(l => l.side > 0).length;
  tilt = THREE.MathUtils.lerp(tilt, (rightW - leftW) * 0.13, 0.12);
  car.position.x = playerX;
  car.rotation.z = tilt;

  // Camera follow
  camera.position.x = THREE.MathUtils.lerp(camera.position.x, playerX * 0.4, 0.08);
  camera.position.y = 5.8 + Math.abs(tilt) * 1.2;

  if (shootL) fire(-1);
  if (shootR) fire(1);

  // Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.position.x += p.userData.vx;
    p.position.y += p.userData.vy;
    p.position.z += p.userData.vz;
    p.userData.life -= 0.03;
    p.scale.setScalar(p.userData.life);
    if (p.userData.life <= 0) {
      scene.remove(p);
      particles.splice(i, 1);
    }
  }

  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.position.x += b.userData.vx;
    b.position.z += b.userData.vz;
    if (b.position.z < -80 || Math.abs(b.position.x) > 12) {
      scene.remove(b);
      bullets.splice(i, 1);
    }
  }

  for (let i = zombies.length - 1; i >= 0; i--) {
    const z = zombies[i];
    z.position.z += z.userData.speed * 4.5;
    z.position.y = Math.sin(Date.now() * 0.008 + z.userData.bob) * 0.15;

    if (Math.abs(z.position.z) < 2.2 && Math.abs(z.position.x - playerX) < 2.4 && latched.length < 5) {
      const side = z.position.x < playerX ? -1 : 1;
      const mesh = z.clone();
      mesh.position.set(playerX + side * 1.8, 0.3, 0);
      scene.add(mesh);
      latched.push({ mesh, side, hp: z.userData.hp });
      scene.remove(z);
      zombies.splice(i, 1);
      sfx.latch();
      continue;
    }

    for (let bi = bullets.length - 1; bi >= 0; bi--) {
      if (bullets[bi].position.distanceTo(z.position) < 1.3) {
        z.userData.hp--;
        scene.remove(bullets[bi]);
        bullets.splice(bi, 1);
        if (z.userData.hp <= 0) {
          spawnParticle(z.position, 0x22c55e);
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

  for (let li = latched.length - 1; li >= 0; li--) {
    const l = latched[li];
    l.mesh.position.x = playerX + l.side * 1.8;
    l.mesh.position.z = 0;

    for (let oi = obstacles.length - 1; oi >= 0; oi--) {
      const o = obstacles[oi];
      if (Math.abs(o.position.z) < 2.5 && Math.abs(o.position.x - (playerX + l.side * 1.8)) < 1.3) {
        l.hp--;
        sfx.scrape();
        if (l.hp <= 0) {
          spawnParticle(l.mesh.position, 0xef4444);
          scene.remove(l.mesh);
          latched.splice(li, 1);
          kills++;
          score += 45;
        }
        scene.remove(o);
        obstacles.splice(oi, 1);
        break;
      }
    }

    for (let bi = bullets.length - 1; bi >= 0; bi--) {
      if (bullets[bi].position.distanceTo(l.mesh.position) < 1.4) {
        l.hp--;
        scene.remove(bullets[bi]);
        bullets.splice(bi, 1);
        if (l.hp <= 0) {
          spawnParticle(l.mesh.position, 0xef4444);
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

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.position.z += baseSpeed * 2.2;
    if (Math.abs(o.position.z) < 1.8 && Math.abs(o.position.x - playerX) < 1.5 && latched.length === 0) {
      health -= 25;
      scene.remove(o);
      obstacles.splice(i, 1);
      if (health <= 0) endGame();
    }
    if (o.position.z > 12) { scene.remove(o); obstacles.splice(i, 1); }
  }

  for (let i = fuels.length - 1; i >= 0; i--) {
    const f = fuels[i];
    f.position.z += baseSpeed * 2.2;
    f.rotation.y += 0.05;
    if (Math.abs(f.position.z) < 1.8 && Math.abs(f.position.x - playerX) < 1.6) {
      fuel = Math.min(100, fuel + 30);
      sfx.fuel();
      scene.remove(f);
      fuels.splice(i, 1);
    }
    if (f.position.z > 12) { scene.remove(f); fuels.splice(i, 1); }
  }

  if (latched.length >= 5 || Math.abs(tilt) > 0.6) endGame();

  updateUI();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

animate();
